# Architecture

How Druthion One is put together, and which layer owns which decision.

> **Reading order for a newcomer:** § 0 (the one-page map) → § 1 (platform vs
> product) → § 2 (routing) → § 7 (data flow) → § 10 (size). Everything else is
> reference.
>
> Diagrams are [Mermaid](https://mermaid.js.org/) and render on GitHub and in
> most IDE markdown previews. Facts in this document were re-verified against
> the source on 2026-11-06; the "Last verified" figures in § 10 will drift.

---

## 0. The one-page map

```mermaid
flowchart TD
    subgraph Browser["Browser (single-page app, Vite + React 19 + TypeScript)"]
        M["main.tsx<br/>CSS import order matters"] --> A["App.tsx"]
        A --> P["Providers<br/>Theme → Impersonation → Auth → OrgTheme"]
        P --> G["AuthGate<br/>decides on session STATUS"]
        G -->|authorized| R["ProductRoutes<br/>decides on PATHNAME"]
        R --> ADM["Administration<br/>/admin/*"]
        R --> MF["MFIN<br/>/mfin/*"]
        R --> WF["WFO<br/>/wfo/*"]
        R --> L["Launcher<br/>/"]
    end

    ADM & MF & WF --> S["Feature services / gateways<br/>(only code allowed to touch Supabase)"]
    S --> DB["src/lib/db.ts<br/>schema registry: admin · mfin · wfo"]
    DB --> SB[("Supabase<br/>Postgres + RLS + Auth + Storage")]
    S -->|privileged operations| EF["Edge Functions<br/>(service-role key, server side)"]
    EF --> SB
```

Three products, one shell, one database, no backend of our own beyond Supabase
and a handful of Edge Functions.

---

## 1. Platform and products

Druthion One is a **platform** that hosts **products**. The split is not
cosmetic — it decides where every piece of code belongs.

| Product | Code | Path prefix | Origin | Resolver |
|---|---|---|---|---|
| Administration | `ROOT` | `/admin/*` (plus `/my-profile`) | written here | `AdminRoutes` in `App.tsx` |
| MFIN (finance, incl. payroll runs) | `MFIN` | `/mfin/*` | **ported** — see `docs/mfin/MFIN-PORT.md` | `MfinRoutes` |
| WFO (workforce / HR / timesheets / payslips) | `WFO` | `/wfo/*` | written here | `WfoRoutes` |

```mermaid
flowchart LR
    subgraph PLATFORM["PLATFORM — Druthion One"]
        direction TB
        AUTH["Authentication — who are you"]
        RBAC["Authorization / RBAC — what may you reach"]
        NAV["Navigation — what appears in the menu"]
        ROUTE["Routing — which component a URL renders"]
        SHELL["Shell — header, sidebar, theme, user menu"]
        DBP["Database — schema, migrations, grants"]
    end
    PLATFORM --> A1["Administration<br/>owns its content area"]
    PLATFORM --> A2["MFIN<br/>owns its content area"]
    PLATFORM --> A3["WFO<br/>owns its content area"]
```

A product never decides who may see it. It renders a content area; the platform
decides whether that content area is reachable at all.

This is why, for example, MFIN's own router, its own Supabase client, its own
authentication and its own application shell were **not** brought across during
the port — those are platform concerns, and the platform already has them.

---

## 2. Routing

There is no router library. Routing is `pushState` plus a `popstate` listener,
spread across a few places.

### The primitives — `src/lib/navigation.ts`

```ts
navigateTo(path)    // pushState  + dispatch popstate   → normal navigation
replaceWith(path)   // replaceState + dispatch popstate → no history entry
```

Both dispatch a synthetic `PopStateEvent` so that components listening for
`popstate` re-render. Components hold the current path in state:

```tsx
const [path, setPath] = useState(window.location.pathname)
useEffect(() => {
  const onPopState = () => setPath(window.location.pathname)
  window.addEventListener('popstate', onPopState)
  return () => window.removeEventListener('popstate', onPopState)
}, [])
```

That pattern recurs in `AuthGate`, `AdminRoutes` and `MfinLayout`. It is
repeated rather than abstracted because each subscribes at a different point in
the tree.

`replaceWith` exists for navigations the user must not be able to walk *back*
into — sign-out is the case it was written for. See `AUTH-AND-RBAC.md` § 5.

### The decision chain — `src/App.tsx`

Two separate decisions, in order: **status first, then path**.

```mermaid
flowchart TD
    APP["App"] --> TP["ThemeProvider"] --> IP["ImpersonationProvider"] --> AP["AuthProvider"] --> OTP["OrganizationThemeProvider"] --> AG["AuthGate"]

    AG --> S{"auth status"}
    S -->|checking| SR["SessionRestoringScreen"]
    S -->|recovery| RP["ResetPasswordPage"]
    S -->|password-change| CP["ChangePasswordPage"]
    S -->|"path = /activate"| ACT["ActivationPage<br/>(token, no session)"]
    S -->|no-grants| NG["NoGrantsScreen"]
    S -->|no-organization-membership| NM["NoOrganizationMembershipScreen"]
    S -->|organization-inactive| OI["OrganizationInactiveScreen"]
    S -->|signed-out| SI["SignInPage"]
    S -->|authorized| IG["InactivityGate"]

    IG --> PR["ProductRoutes(path)"]
    PR --> Q{"org has an active application?"}
    Q -->|no| ARS["ApplicationRequiredScreen"]
    Q -->|yes| PP{"pathname"}
    PP -->|"/mfin…"| MR["MfinRoutes"]
    PP -->|"/wfo…"| WR["WfoRoutes"]
    PP -->|"/"| PL["ProductLauncher"]
    PP -->|else| AR["AdminRoutes"]
```

Status is never inferred from the path, and the path is never consulted while
status is undecided — which is what stops a reload of an `/mfin/...` URL from
flashing MFIN chrome before the session resolves.

Ordering notes that are easy to get wrong:

- **`recovery` and `password-change` preempt every route**, including
  `/activate`. A signed-in session in either state must not reach a screen that
  expects its own, separate activation token.
- **`/activate` sits outside the signed-in state machine.** Its token grants
  validate / set-password / activate and never an application session.
- **`ApplicationRequiredScreen`** exists because after an organization switch
  the server context has no active application until one is chosen (or
  auto-selected when exactly one qualifies). Rendering the previous page there
  would show another organization's screen state. The check is `=== null`, not
  falsy, so an unresolved or still-loading context never flashes it.
- The old bootstrap wizard (`/welcometodruthion`) and self-service `/signup` are
  **retired**; their URLs simply show Sign In.

#### `SessionRestoringScreen` is not cosmetic

While `status === 'checking'`, the gate renders a restoring state. Without that
branch, `checking` falls through to `SignInPage`, so every reload of a
signed-in session paints the sign-in form for as long as session restore takes
(get session → caller-bound identity + access read → organizations, grants and
the privilege map). That reads as *"Druthion signed me out again"* when nothing
of the sort happened. Asserted in `src/features/auth/pages/auth-gate.test.tsx`.

### Product resolvers

**`AdminRoutes`** (in `App.tsx`) resolves in this order: legacy `/admin/app-users`
redirect → fixed paths (`/admin/employees`, `/admin/themes`, …) → regex routes
(employee access, organization-application edit, theme edit, location forms) →
the `ENTITY_ROUTES` table → fall back to the applications list.

Each entity in `ENTITY_ROUTES` follows one shape:

```mermaid
flowchart LR
    L["/admin/&lt;thing&gt;<br/>List page"] -->|Add| N["/admin/&lt;thing&gt;/new<br/>Form page"]
    L -->|Row → Edit| E["/admin/&lt;thing&gt;/:id/edit<br/>Form page"]
    N -->|Save| L
    E -->|Save / Delete| L
```

Eleven entities use it: applications, organizations, application-modules,
application-interfaces, roles, privileges, role-interfaces, user-roles,
countries, states, cities.

> **Version-skew shim.** `LEGACY_APP_USERS_PATTERN` sends every
> `/admin/app-users*` URL to the Employees directory, because
> `application_interface.route` still said `/admin/app-users` until migration
> `20261007214000` is applied. It is compatibility, not a restored screen.

**`MfinRoutes`** (`src/features/mfin/MfinRoutes.tsx`) resolves MFIN paths:

| Path | Resolves to |
|---|---|
| `/mfin` | first module the user is authorized for |
| `/mfin/<module>` | **module container** — a workspace, no interface row of its own |
| `/mfin/<module>/<leaf>` | a registered `application_interface`, resolved through `resolveMfinComponent(component_key)` |

Module containers have **no** `application_interface` row and none is planned.
They are reachable exactly when the user holds READ on at least one interface
inside that module. See `AUTH-AND-RBAC.md` § 4.

`MFIN_ROUTE_SHAPE` (sections: `money-in`, `money-out`, `accounting`, `reporting`,
`payroll`, `admin`, `administration`, `documents`) is used **only** to choose
between "you can't see this" and "no such page" wording. It never decides what
renders; rendering always requires an authorized database row.

**`WfoRoutes`** (`src/features/wfo/WfoRoutes.tsx`) follows the same pattern with
`wfo-component-registry.ts` and `wfo-navigation.service.ts`.

---

## 3. Page flows

### 3.1 Session and sign-in lifecycle

```mermaid
stateDiagram-v2
    [*] --> checking
    checking --> signed_out: no session
    checking --> authorized: session + grants + membership + active org
    checking --> no_grants: session, no application grant
    checking --> no_organization_membership: grant but no membership row
    checking --> organization_inactive: org or an ancestor inactive
    signed_out --> authorized: signIn()
    signed_out --> recovery: password-reset link
    signed_out --> password_change: signIn with temporary password
    recovery --> signed_out: password set
    password_change --> authorized: password replaced
    authorized --> signed_out: signOut() — clears pathname
    no_grants --> signed_out: signOut()
    no_organization_membership --> signed_out: signOut()
    organization_inactive --> signed_out: signOut()
```

(`signed_out` is `signed-out` etc. in code; underscores are a Mermaid
limitation.)

### 3.2 From sign-in to a product screen

```mermaid
sequenceDiagram
    actor U as User
    participant SI as SignInPage
    participant AC as AuthContext
    participant SB as Supabase Auth + DB
    participant L as ProductLauncher
    participant PS as Product shell
    U->>SI: email + password
    SI->>AC: signIn()
    AC->>SB: auth.signInWithPassword
    AC->>SB: identity + access read, grants, privilege map
    AC->>SB: organization memberships, effective-status check
    AC-->>AC: status = authorized
    AC->>L: navigate "/"
    L->>L: authorizedProducts() — one product? redirect, else show cards
    U->>L: choose product
    L->>PS: navigateTo("/mfin" | "/wfo" | "/admin/applications")
    PS->>PS: build navigation from granted interfaces, resolve component_key
    Note over U,PS: "Switch application" = navigateTo("/"); no sign-out, no re-auth
```

### 3.3 Administration entity flow (typical CRUD)

`ListPage` mounts → service `get…()` → `DataTable` renders → **Add** pushes
`/new` → `FormPage` → service `create…()` → `navigateTo(list)`. Delete is a
confirm → service `delete…()` → optimistic local filter. Every action is gated
by `hasPrivilege(...)`; a failed read renders a retryable error, never an empty
table.

### 3.4 MFIN workspace flow

```mermaid
flowchart TD
    N["/mfin/&lt;module&gt;"] --> MH["MoneyModuleHost / workspace tabs<br/>(tabs = granted interfaces in that module)"]
    MH --> T["/mfin/&lt;module&gt;/&lt;leaf&gt;"]
    T --> REG["resolveMfinComponent(component_key)<br/>frozen allowlist"]
    REG -->|known| PG["Page → Screen (list / form / report)"]
    REG -->|unknown| NUL["null → fail closed"]
    PG --> GW["useMfinData() → MfinDataGateway"]
    GW --> DBL["db.ts → mfin schema"]
    PG --> REP["ReportScreen: descriptor → filters → runReport → table / CSV export"]
```

### 3.5 WFO flow

Home → role-based landing (employee, manager, HR) → pages for employees,
departments, jobs, skills, leave, timesheets (own, manager review), resourcing,
compensation, lifecycle, workflows, and payslips (PDF rendered on demand).
New-employee creation goes through one canonical, atomic provisioning flow
(`provision-employee` Edge Function) — see `docs/wfo/WFO-PERSON-CREATION-PATHS.md`.

---

## 4. Feature folders

```
src/features/<feature>/
  pages/        route-level components
  components/   feature-local UI
  services/     ALL Supabase access for this feature
  types/        the feature's TypeScript types
  *.test.tsx    tests, beside what they test
```

Twenty-seven folders exist under `src/features/`. Most are Administration
entities with the same shape (list page, form page, service, types). `auth`,
`mfin` and `wfo` carry real architecture.

| Feature | Role |
|---|---|
| `auth` | session, grants, organization context, activation, password flows, `InactivityGate`, `RequireInterface` |
| `launcher` | `product-catalog.ts` → `authorizedProducts()`, the single "which products may enter" answer |
| `mfin` | the finance product; `vendor/` is the byte-faithful port (read `docs/mfin/MFIN-PORT.md`) |
| `wfo` | the workforce product; `services/`, `pages/`, `payslip/`, `contracts/` |
| `theme`, `organization-theme`, `themes` | theme engine (Administration + WFO only; MFIN excluded) |
| `impersonation` | admin-acting-as-user, contained inside `AuthProvider` |
| `employee-access`, `access-control`, `user-roles`, `roles`, `privileges`, `role-interfaces` | RBAC administration |
| `applications`, `application-modules`, `application-interfaces`, `organization-applications` | the navigation registry that drives every menu |
| `organizations`, `locations`, `countries`, `states`, `cities` | tenancy and reference data |
| `user-creation-requests`, `profile`, `parties`, `chart-preview` | assorted Administration screens |

**Services own data access.** A component never calls Supabase directly. This is
what makes the test suite possible: mocking one service module replaces a
screen's entire backend.

**Services throw, screens render errors.** A failed read is never collapsed into
an empty result. `getGrantedApplications` throwing and returning `[]` mean
completely different things — one is a network failure, the other is a user with
no access — and conflating them would show "you have no access" to someone
whose connection dropped.

---

## 5. Shared UI and component libraries

### 5.1 `src/components/` (Druthion's own)

| Folder | Contents |
|---|---|
| `layout/` | `AdminLayout`, `AdminHeaderBar`, `BrandMark`, `UserMenu`, context-switcher lists, `usePopover` |
| `data-table/` | `DataTable` — the one list table for Administration |
| `form/` | `Field`, `FormPage`, `FormSection`, `Switch`, `controls`, `useUnsavedChangesGuard` |
| `lookup/` | `LookupField`, the shared foreign-key picker |
| `charts/` | ApexCharts wrappers plus d3 SVG charts (`MfinAreaChart`, `MfinLineChart`, `MfinRadialChart`), `ChartFrame`, legend, toolbar, data-table fallback |
| `media/` | `Avatar`, `MediaUploadField` (Supabase Storage uploads) |
| `password/` | password entry / strength UI |

MFIN uses almost none of these — it borrows `BrandMark` and `UserMenu` for its
shell (`MfinLayout`). `MfinLayout` is deliberately a *sibling* of `AdminLayout`
rather than a variant of it: finance screens are a different product, not an
Administration settings page. WFO has its own `WfoLayout` and `wfo-ui.tsx`.

### 5.2 Third-party libraries **actually imported** in `src/`

| Library | Used for | Where |
|---|---|---|
| `react` 19 / `react-dom` | UI | everywhere |
| `@supabase/supabase-js` | the only backend client | `src/lib/supabase.ts` |
| `lucide-react` | icons | ~165 files |
| `xlsx` | spreadsheet import / export | ~11 files (MFIN import centre, reports, WFO) |
| `@react-pdf/renderer` | invoice and payslip PDFs | **lazy `import()` of fixed paths** in `render-pdf.ts` / `render-payslip-pdf.ts` |
| `apexcharts` | Administration charts | ~5 files |
| `d3` | MFIN hand-rolled SVG charts | ~2 files |
| `tailwindcss` v4 (`@tailwindcss/vite`) | utilities for **MFIN only**, no preflight | `mfin.css` |

Two chart stacks coexist (ApexCharts for Administration, d3 for MFIN). Neither
is being migrated to the other — they belong to different products.

### 5.3 Declared in `package.json` but **not imported anywhere in `src/`**

All 27 `@radix-ui/*` packages, `react-hook-form`, `zod`, `@hookform/resolvers`,
`recharts`, `sonner`, `cmdk`, `date-fns`, `react-day-picker`, `vaul`,
`embla-carousel-react`, `class-variance-authority`, `react-resizable-panels`,
`input-otp`, `@tanstack/react-query`, `@tanstack/react-router`,
`@tanstack/react-start`, `@tanstack/router-plugin`, `@lovable.dev/mcp-js`, plus
the `src/integrations/supabase/*` folder (which nothing imports).

These appear to be leftovers from the `wfo-lovable` reference
(`docs/wfo/WFO-REFERENCE-ADAPTATION.md`). They do not reach the bundle, but they add
install and audit noise and mislead readers into assuming those libraries are
in use. **Do not build on them without deciding to adopt them deliberately.**
Removal is a candidate clean-up (verify with a build first).

---

## 6. State management

There is **no** Redux, Zustand, MobX or React Query in use. The layers are:

```mermaid
flowchart TD
    URL["URL pathname<br/>= selected product + page (session state)"]
    CTX["React Context — 4 global providers<br/>Theme · Impersonation · Auth · OrganizationTheme"]
    LOC["Local useState/useEffect per page<br/>server data, loading, error"]
    GUARD["use-latest-request<br/>drops stale responses"]
    STORE["Browser storage<br/>theme → localStorage · impersonation → sessionStorage"]
    URL --- CTX --- LOC
    LOC --- GUARD
    CTX --- STORE
```

| Layer | Holds | Notes |
|---|---|---|
| **URL** | which product, which page | Cleared on session end (`reset()` in `AuthContext`). No "last product" is persisted. |
| **`ThemeProvider`** | light / dark | `localStorage`; always writes explicit `data-theme` on `<html>` |
| **`ImpersonationProvider`** | active impersonation session | `sessionStorage`; wraps `AuthProvider` because it reads it |
| **`AuthProvider`** | status, identity, organizations, granted applications / interfaces, privilege map, active organization and application | the only genuinely global domain state; consumed via `useAuth()` |
| **`OrganizationThemeProvider`** | per-organization theme engine | inert for MFIN |
| **Page-local state** | lists, forms, filters, loading, error | no cache: every page refetches on mount |
| **MFIN `FilterProvider`** | ported workspace filters | mounted per route, not global |

Impersonation is contained entirely inside `AuthProvider`: while a session is
active, `useAuth()` returns the *target's* identity filtered down to the
admin ∩ target scope the database computed at session start. No other file needs
to know impersonation exists.

Trade-off to know about: with no query cache, navigating back to a list
refetches it. That is simple and always fresh; it is also the first thing to
revisit if perceived latency becomes a complaint.

---

## 7. Data flow and API surface

### 7.1 Read / write path

```mermaid
flowchart LR
    C["Page / Screen"] -->|calls| SV["feature service<br/>or MFIN gateway"]
    SV -->|"db(domain).from(table) / rpc(fn)"| DB["src/lib/db.ts"]
    DB --> CL["supabase-js client<br/>(anon key, user JWT)"]
    CL --> PG[("Postgres<br/>RLS decides")]
    SV -->|"functions.invoke(name)"| EF["Edge Function"]
    EF -->|service-role key| PG
    CL --> ST[("Storage buckets")]
    SV -.->|throws on failure| C
    C -.->|renders retryable error state| C
```

### 7.2 `src/lib/db.ts` — the schema seam

The only file in `src/` that spells a Postgres schema name. It maps a *domain*
to a *schema* and lists the tables each domain may touch:

| Domain key | Schema | Tables listed |
|---|---|---|
| `admin` | `admin` | 32 (RBAC, organizations, themes, reference data, audit/session tables, views) |
| `mfin` | `mfin` | 42 |
| `wforce` | `wfo` | 49 |

Note `wforce` (domain) vs `wfo` (schema). `app_audit` is **deliberately not a
domain**: audit tables are written server-side by Edge Functions so a browser
cannot edit the trail it is being audited by.

### 7.3 Auth and storage calls

`signInWithPassword`, `getSession`, `getUser`, `getClaims`, `refreshSession`,
`onAuthStateChange`, `updateUser`, `resetPasswordForEmail`, `signOut`; and
`supabase.storage` for logos, employee photos and imports.

### 7.4 Edge Functions (`supabase/functions/`)

| Invoked from the UI | Purpose |
|---|---|
| `onboard-organization` | create a tenant organization |
| `delete-organization` | remove an organization |
| `provision-employee` | the canonical atomic New Employee flow (Auth user + membership + employee + roles) |
| `change-own-password` | self-service password change |
| `set-user-password` | administrator sets a temporary password |

Present on the backend but not invoked from `src/`: `provision-app-user`,
`create-app-user`, `signup-user`, `bootstrap-administrator`,
`provision-from-request`, `set-temporary-password` (several belong to the
retiring `app_user` model — see `docs/identity-access/APP-USER-DECOMMISSION-PLAN.md`). `_shared/` and
`_test-support/` hold common code.

### 7.5 What is *not* an API call

There is no REST layer of our own, no GraphQL, no WebSocket subscription in the
UI, and no `fetch()` to third parties.

---

## 8. Authorization in the UI (summary)

Every tab, menu entry and route exists **because a database row grants it**.

```mermaid
flowchart LR
    ROW["application_interface row<br/>(route, component_key)"] --> GRANT["role_interface_privilege<br/>role → interface → privilege"]
    GRANT --> ACCESS["effective access fn + RLS<br/>(the security boundary)"]
    ACCESS --> MAP["AuthContext privilege map<br/>hasInterface() / hasPrivilege()"]
    MAP --> NAVB["navigation builders<br/>(buildMfinNavigation, buildWfoNavigation, admin sidebar)"]
    MAP --> GUARDS["route guards / RequireInterface"]
    NAVB & GUARDS --> UIR["what the user sees"]
```

The frontend only decides what is *offered*; RLS decides what is *permitted*.
Full model: `AUTH-AND-RBAC.md`. `authorizedProducts()` in
`src/features/launcher/product-catalog.ts` is the single answer to "which
products may this user enter" — the launcher and both shells' "Switch
application" read it, so they cannot disagree.

---

## 9. What is deliberately absent

Do not add these without a reason that this document does not already answer:

| Absent | Why |
|---|---|
| A router library | The routing surface is small and the two-stage status/path decision is easier to read explicitly than as nested route configs. (`@tanstack/react-router` in `package.json` is unused — § 5.3.) |
| A global CSS reset | It would restyle every Administration screen. MFIN gets a *scoped* reset instead — `STYLING.md` § 3. |
| A state management / data-fetching library | `AuthProvider` holds the only genuinely global state; everything else is page-local. (`@tanstack/react-query` is declared but unused.) |
| A persisted "last product" preference | Deliberate. The launcher decision is recomputed from grants on every sign-in — `AUTH-AND-RBAC.md` § 5. |
| Dynamic `import()` keyed on database values | A security boundary. See `CLAUDE.md` rule 5. The only `import()` calls load two fixed PDF modules. |
| Route-level code splitting | Not yet done — see § 10. A candidate improvement, not a rule. |

---

## 10. Expected size

Measured 2026-11-06 on branch `payroll-prototype`.

### Source

| Area | LOC (TS/TSX) |
|---|---|
| `src/` total | ~144,000 (773 files, 220 test files) |
| `src/features/mfin/` | ~93,000 (366 files) — of which `vendor/` ≈ 12,500 |
| `src/features/wfo/` | ~18,000 (136 files) |
| `src/features/organizations/` | ~6,300 |
| `src/features/organization-theme/` | ~3,300 |
| `src/features/auth/` | ~3,000 |
| `src/components/` | ~2,800 |
| `src/lib/` | ~1,400 |
| Hand-written CSS | ~2,600 lines (`styles.css` 1.7k, `mfin.css` 0.9k) plus `wfo.css`, `form.css`, `theme-engine.css` |

MFIN is roughly two thirds of the code.

### Production build (`npm run build` → `dist/`)

| Asset | Raw | gzip |
|---|---|---|
| Main JS chunk (all three products) | 2.95 MB | **~776 KB** |
| `react-pdf` chunk (lazy) | 1.24 MB | ~453 KB |
| NotoSans Regular + Bold (for PDFs, lazy) | ~0.83 MB each | ~0.4 MB each |
| CSS | 279 KB | ~48 KB |
| **`dist/` total** | **~5.9 MB** | |

First load is ≈ 825 KB over the wire. PDF code and fonts load only when a user
renders a payslip or invoice. Because there is no route-level `lazy()`, a user
who only ever opens Administration still downloads MFIN and WFO. Splitting by
product (`/mfin`, `/wfo` resolvers) is the obvious, low-risk first step if load
time matters; the fixed-path-registry rule (`CLAUDE.md` rule 5) still holds
because the split would be per product, not per database value.

### Backend footprint

256 migrations (each with a rollback), 12 Edge Functions, 3 domain schemas.

---

## 11. Where to read next

| Question | Document |
|---|---|
| Who can see what; the product lifecycle | `AUTH-AND-RBAC.md` |
| Schema and migration discipline | `DATABASE.md` |
| What may be edited in the MFIN vendor tree | `docs/mfin/MFIN-PORT.md` |
| Two stylesheets, cascade rule, tokens | `STYLING.md` |
| Theme engine | `design-system/DRUTHION_THEME_BOOK.md` |
| Deferred work | `../ROADMAP.md` |
