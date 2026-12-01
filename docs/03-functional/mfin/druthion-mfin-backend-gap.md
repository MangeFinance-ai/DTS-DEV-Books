# Druthion One ← MFIN — backend database gap analysis

**What this is.** A read-only survey of what `druthion_test` holds today against what MFIN's live
database held, and the list of backend designs the database team has to produce before MFIN's
functionality can be replicated inside Druthion One.

**Sources.** Druthion One repo at `DruthionOne-havi` (3 migrations, 1 template, 1 Edge Function,
~10k lines of `src/`, read 2026-09-08) and the MFIN project docs — `database-design-current.md`
(read live from `pg_catalog` on 2026-09-02), `employment-record-schema-proposal.md`,
`employee-architecture-gate.md`, `global-search-server-side-proposal.md`.

**Headline.** Druthion One is the *platform spine* — identity, RBAC, geography, branding — and it is
in good shape. It contains **zero** of MFIN's business domain. Of MFIN's 92 tables, roughly **13 have
a Druthion equivalent**; ~65 have to be designed and built. More importantly, three *platform*
decisions have to be settled before any of them are designed, because every domain table depends on
them and changing them later means rewriting every RLS policy in the database.

---

## 1. What Druthion One has today

> ⚠️ **Read from the repo, not from the live database.** Only `impersonation_audit` and
> `password_admin_audit` have `create table` DDL in the repo; the other 13 tables were created
> outside the migration files, so their columns here are reconstructed from the TypeScript types in
> `src/features/*/types/` plus the `alter table` statements in the three migrations. MFIN's own audit
> found the migrations and the live database disagreeing — **someone with database access should
> re-run this section against `information_schema` before the team designs against it.**

**Schema:** `druthion_test`. **15 tables**, all reached directly from the browser via PostgREST
(`supabase.schema('druthion_test')`).

| Group | Tables |
|---|---|
| Identity | `app_user`, `organization` |
| Application registry | `application`, `application_module`, `application_interface` |
| RBAC | `role`, `privilege`, `role_interface_privilege`, `user_role` |
| Geography | `country`, `state`, `city` |
| Audit | `impersonation_audit`, `password_admin_audit` |

**Conventions in force (read off the migrations and the TypeScript types):**

| | Druthion One | MFIN |
|---|---|---|
| PK | `<table>_id bigint generated always as identity` | same ✅ |
| Tenant column | `organization_id bigint` — **only on `app_user`, `user_role`, `impersonation_audit`** | `organization_id bigint not null` on all 66 `mfin` tables |
| Status | `status **boolean**` | `status **smallint**` (1/0) ⚠️ divergent |
| Audit columns | `created_at` / `updated_at` only — **no `created_by` / `updated_by` anywhere** | `created_at/by` + `updated_at/by` ⚠️ divergent |
| Money | *no money column exists yet* | `numeric(14,2)` |
| Media | Storage object path + `*_updated_at` (`logo_path`, `watermark_path`, `flag_image_path`, `icon_path`, `profile_image_path`) — never a URL, never a blob | — (Druthion is ahead here) |
| Write path | **Browser writes directly**, gated by RLS `with check (fn_has_any_interface_privilege(...) and fn_is_confirmed_administrator())` | **Browser holds zero write grants.** Edge Function `requirePrivilege()` → `SECURITY DEFINER` RPC, `service_role` EXECUTE only |
| RPCs | 6, all `authenticated`-executable (`fn_assign_access`, `fn_save_role_grants`, `fn_create_role_and_assign`, `fn_sync_role_holders`, `fn_update_own_profile`, `fn_start`/`fn_end_impersonation_session`) | 49 functions, 42 `SECURITY DEFINER` with pinned `search_path`, 36 `service_role`-only |
| Migrations | 3 applied + 1 template; **the base 13 tables were never captured in a migration file** | 58 migrations, forward-only, every one with a paired rollback |

**What Druthion already does better than MFIN did:** the media/storage-path pattern, paired rollback
files, `effect ALLOW/DENY` on grants, `fn_is_confirmed_administrator()` as a second gate over global
config (a real defence MFIN never had), and an impersonation audit trail with scope intersection
recorded at session start.

---

## 2. What MFIN had

From `database-design-current.md`: 92 tables (66 `mfin` + 26 legacy `public`), 1,192 columns, 163 FKs,
88 RLS policies, 55 functions.

**Carrying real data — 37 tables**

| Domain | Tables |
|---|---|
| Money In | `customer`, `customer_invoice`, `customer_invoice_line`, `customer_payment`, `customer_payment_line`, `customer_receipt`, `unidentified_receipt` |
| Money Out | `vendor`, `vendor_invoice`, `vendor_invoice_line`, `vendor_payment`, `vendor_payment_line`, `expense`, `reimbursement` |
| Access control | `application_interface`, `application_interface_rule`, `role`, `privilege`, `role_interface_privilege`, `user_role`, `user_interface_role` |
| Audit | `activity_events`, `login_audit` |
| Import / ETL | `import_job`, `import_row`, `import_field_mapping`, `import_row_issue`, `import_row_result`, `import_row_commit_issue` |
| People | `employee`, `payslip`, `payslip_line`, `payroll_run` |
| Operations | `project` |
| Identity | `app_user`, `organization` |

**Built but empty — 29 tables**

| Subsystem | Tables |
|---|---|
| General ledger | `account`, `accounting_book`, `journal_entry`, `journal_entry_line`, `organization_account` |
| Time & projects | `timesheet`, `timesheet_line`, `invoice_timesheet`, `employee_project`, `customer_project`, `vendor_project`, `job` |
| HR depth | `department`, `employee_address`, `jurisdiction`, `tax_master`, `tax_rate`, `organization_location` |
| User & reconciliation | `user_preference`, `user_saved_filter`, `user_group`, `user_group_member`, `group_role`, `user_dashboard_preference`, `user_notification_preference`, `notifications`, `document`, `reconciliation`, `reconciliation_exception` |

---

## 3. The gap, in one table

| MFIN area | Druthion One today | Verdict |
|---|---|---|
| Identity (`app_user`, `organization`) | ✅ present, richer (parent org, tax id, currency, geo FKs) | **carry forward** |
| Application registry | ✅ present, richer (module icons, parent module/interface, watermark) | **carry forward** |
| RBAC | ✅ present, plus `effect`, plus confirmed-admin gate | **carry forward**, one piece missing (`user_interface_role` equivalent — Druthion folds it into `user_role`'s interface_id) |
| Geography | ✅ `country`/`state`/`city` — MFIN had no such thing | **Druthion ahead** |
| Audit | ⚠️ impersonation + password only | **missing** `activity_events`, `login_audit` |
| Money In | ❌ nothing | **design from scratch — 7 tables** |
| Money Out | ❌ nothing | **design from scratch — 7 tables** |
| People / HR | ❌ nothing | **design from scratch — ~8 tables** |
| Payroll | ❌ nothing | **design from scratch — 3 tables** |
| Projects & time | ❌ nothing | **design from scratch — 7 tables** |
| General ledger | ❌ nothing | **design from scratch — 5 tables** |
| Import / ETL | ❌ nothing | **design from scratch — 6 tables** |
| Documents, notifications, preferences, reconciliation | ❌ nothing | **design from scratch — ~11 tables** |
| Reference data (currency, department, tax, locations, jobs) | ❌ nothing | **design from scratch — ~7 tables** |
| MFIN screen registration | ⚠️ `application` + modules exist; **zero `application_interface` rows under MFIN** (see `TEMPLATE_mfin_interfaces_DO_NOT_APPLY.sql`) | **data task, blocks all RBAC on MFIN screens** |

---

## 4. Wave 0 — settle these before designing a single domain table

These are not domain work. Each one, if decided late, forces a rewrite of every table designed
before it.

### 0.1 There is no tenant-set function

Every MFIN domain table's RLS reads
`organization_id in (select mfin.current_user_organization_ids())`. Druthion has
`fn_caller_user_id()`, `fn_is_active_app_user()`, `fn_has_interface_privilege_in_org()` — but
**nothing that returns the caller's organization set**. Until it exists there is no predicate to
write on `customer`, `expense`, `employee` or anything else.

**Needed:** `druthion_test.fn_current_user_organization_ids() returns setof bigint`, `stable`,
`security definer`, `set search_path`, derived from `user_role` ∪ `app_user.organization_id`.
Design it once; every domain policy references it and nothing else.

### 0.2 The write path for money is undecided

Druthion's current pattern — browser INSERT/UPDATE/DELETE gated by an RLS `with check` — is fine for
administrator-only config tables. It is **not** the pattern MFIN used for money, and MFIN's reason
still holds: an RLS `with check` cannot stamp `created_by` from a verified identity, cannot return a
business error, and cannot enforce a multi-row invariant (an invoice and its lines, a payment and its
allocations) atomically.

MFIN's answer was a closed operation registry:

```
browser (no write grant)
  → Edge Function: resolveCaller() → requirePrivilege(interface, privilege)   [before parsing args]
  → SECURITY DEFINER RPC, service_role EXECUTE only
       actor_is_active() + actor_may_act_in(organization)
  → table, created_by stamped from the resolved actor
Envelope: { ok, error_code, error }.  CROSS_TENANT → HTTP 404, never 403.
```

**Decision required:** does Druthion adopt this for the financial domain, or extend the RLS-direct
pattern? Recommendation: **adopt it, for money/HR/payroll only.** Keep RLS-direct for the admin
registry that already uses it. Mixing is fine; deciding after 20 tables are built is not.

### 0.3 Functional read entitlement is enforced nowhere — in either system

MFIN's own finding 3: RLS answers *whose data is this*, nothing answers *may this person read
Expenses at all*. A user without `MO_EXPENSE` READ could query `mfin.expense` directly; only the
sidebar hid it. Druthion inherits the same shape — `fn_has_any_interface_privilege` is called in
**write** policies only; every `*_select` policy is `fn_is_active_app_user()` or broader.

**Needed:** `fn_actor_may_read(p_interface_code text) returns boolean` — the Shape B primitive from
`global-search-server-side-proposal.md` — referenced by every domain table's SELECT policy.
**Direct grants only; READ must not inherit down a module.** Designing this now costs one function.
Retrofitting it costs 60 policies.

### 0.4 Convention divergences to resolve now

| Item | Druthion | MFIN | Action |
|---|---|---|---|
| `status` | `boolean` | `smallint` 1/0 | Pick one. Recommendation: keep Druthion's `boolean` and convert on import — but **write it down**, because every MFIN migration you copy will say `smallint`. |
| `created_by` / `updated_by` | absent | present, stamped from resolved actor | **Add to the domain tables from day one** (`bigint references app_user(user_id)`). Retro-adding to a table with rows means a nullable column that can never be made `not null`. |
| Money | none yet | `numeric(14,2)` | Adopt `numeric(14,2)`. Do **not** use `amount_cents bigint` — MFIN's legacy schema did, and the two shapes coexisting is listed as a known wart. |
| Calendar dates | n/a | `date`, never `timestamptz` | Adopt. MFIN shipped a whole test file (`calendar-date.test.ts`) because `new Date('2026-01-01')` in JS reads as UTC and moves the day. |
| Party codes | none | `party_code_stem(prefix, name, len)` + non-transactional `party_code_seq` on collision — `CUST-`, `VEND-`, `PROJ-` | Port this. Non-transactional is deliberate: two concurrent creates cannot pick the same code. |
| Base tables in migrations | 13 tables exist with no migration file | every table has one | **Capture the current 13 as a baseline migration.** Right now the schema cannot be rebuilt from the repo. |

### 0.5 Two existing RLS policies will leak the moment there is a second organization

Same class as MFIN's finding 1 (13 tables readable across every tenant, dormant only because one org
existed).

- `organization_select` → `using (fn_is_active_app_user())` — **any signed-in user sees every
  organization row**, including ones they hold no role in.
- `app_user_select` → own row, or `fn_can_view_app_user(...)`; worth re-reading against the
  multi-org case before employee/payroll data attaches to `app_user`.

Fix while there is one organization and the fix is free.

---

## 5. Required backend designs, in dependency order

Each wave assumes the previous one. Table names follow MFIN so migration SQL and domain knowledge
port directly.

### Wave 1 — Reference & tenant foundation *(blocks everything)*

| Table | Notes |
|---|---|
| `currency` | Druthion's `organization.currency_code`/`currency_symbol` are free text today. Make them FKs. |
| `organization_location` | Tenant sites; FK to `city`/`state`/`country` (Druthion already has these — MFIN did not). |
| `department` | ⚠️ MFIN shipped this with **two identical unique constraints** (`uq_department_code` / `uq_department_org_code`). Do not copy that. |
| `job` | ⚠️ MFIN's `job` is **structurally unusable**: no `organization_id`, and no table links to it. Design it with `organization_id` and an explicit link column, or the same blocker recurs (`employment-record-schema-proposal.md` §4). |
| `jurisdiction`, `tax_master`, `tax_rate` | `tax_rate` is effective-dated in MFIN — keep that. |
| `document` | `entity_type` / `entity_id` + Storage object path. ⚠️ MFIN's `entity_type` had **no CHECK constraint** — add one, or it accepts any string. |
| `sequence` / party-code helper | Per 0.4. |
| `fiscal_period` *(new)* | MFIN had none and month-end snapshots were blocked on it. Add it now. |

### Wave 2 — Parties & people

| Table | Notes |
|---|---|
| `customer`, `vendor` | ⚠️ MFIN's `create_customer`/`create_vendor` raise `string_data_right_truncation` on an over-length name instead of returning a business error. Fix in the RPC, not the client. |
| `employee` | Canonical worker identity. Keep `employment_type` (`EMPLOYEE`/`CONTRACTOR`) as the **population discriminator only** — it is *not* a classification axis (`employee-architecture-gate.md` §C). **Add the CHECK constraint MFIN never added.** |
| `employment_record` | **Effective-dated child of `employee`** — the design is already written and reviewed in `employment-record-schema-proposal.md` §1; port it verbatim. Carries `employment_schedule`, `tax_classification`, `engagement_duration`, `classification_review_needed`, `effective_from`/`effective_to`, `employment_status`. Partial unique index `where effective_to is null` gives "at most one current". |
| `employee_address` | |
| `employee_compensation` *(split out)* | ⚠️ MFIN kept compensation in legacy `public.employees` and masked it with a `can_read_compensation()` function. In Druthion, design it as its own table from the start with its own read predicate — do not put salary columns on `employee`. |
| `app_user.employee_id` | The link column. Nullable; not every app user is an employee. |

**Enum decision to make here:** MFIN's three classification enums are Title-Case (`Full-Time`,
`W-2`, `1099 Independent Contractor`, `C2C`, `Permanent`, `Fixed-Term`). They are Title-Case
*deliberately* — `'c2c'` tested against `'C2C'` does not match, does not error, and quietly pays a
contractor through payroll. Whatever casing Druthion picks, pick it **once**, define it in **one**
place, and assert the TypeScript union against it in a test.

### Wave 3 — Money In

`customer_invoice`, `customer_invoice_line`, `customer_payment`, `customer_payment_line`,
`customer_receipt`, `unidentified_receipt`

Notes:
- Status vocabularies must be defined **once**. MFIN's legacy `public` schema ended up with both
  title-case and lowercase variants of the same `invoice_status` / `bill_status` values.
- Paid-vs-settled arithmetic lives in the payment/allocation lines, not on the invoice header.
- ⚠️ Do not repeat `money_in_entries`: MFIN grew a table with no tenant column, a `using(true)`
  policy readable by `anon`, and two features writing incompatible shapes into one `payload jsonb`.
  If OCR/import needs a landing table, it belongs in the Import wave with a real tenant column.

### Wave 4 — Money Out

`vendor_invoice`, `vendor_invoice_line`, `vendor_payment`, `vendor_payment_line`, `expense`,
`reimbursement`

Notes: `reimbursement` needs an approval decision path (`MO_REIMBURSEMENT/APPROVE` in MFIN's
registry) — approver, decided_at, decision, reason. Design the approval columns now, not as a later
alter.

### Wave 5 — Projects & time

`project`, `customer_project`, `vendor_project`, `employee_project`, `timesheet`, `timesheet_line`,
`invoice_timesheet`

Notes: ⚠️ MFIN's `project` carries **two identical unique constraints** on
`(organization_id, project_code)`. Do not copy. `invoice_timesheet` is the billing bridge — it is
what makes project billing possible and MFIN never populated it.

### Wave 6 — Payroll

`payroll_run`, `payslip`, `payslip_line`

Notes: payslips attach to `employment_record`, not to `employee`, if you want a re-hire's history to
survive (`employee-architecture-gate.md` §B.1). Decide this before the first payslip row exists.

### Wave 7 — General ledger

`account`, `accounting_book`, `organization_account`, `journal_entry`, `journal_entry_line`

Notes: this is what unblocks Cash Position, month-end snapshots and margin — all of which MFIN
listed as blocked. `journal_entry_line` needs a balanced-entry constraint (sum of debits = sum of
credits per entry); MFIN's tables were empty so this was never exercised.

### Wave 8 — Platform services

| Group | Tables |
|---|---|
| Audit | `activity_events`, `login_audit` — ⚠️ MFIN's `login_audit` (387 rows, the entire sign-in history) sat behind `using(true)`. Tenant-scope it from the start. |
| Import / ETL | `import_job`, `import_field_mapping`, `import_row`, `import_row_issue`, `import_row_result`, `import_row_commit_issue` |
| User state | `user_preference`, `user_saved_filter`, `user_dashboard_preference`, `user_notification_preference`, `notifications` — owner-scoped (`user_id = caller`), not tenant-scoped |
| Groups | `user_group`, `user_group_member`, `group_role` |
| Reconciliation | `reconciliation`, `reconciliation_exception` |
| Search | `GLOBAL_SEARCH` interface row + `fn_search_records` per `global-search-server-side-proposal.md` §5 — keyset pagination, clamped limit, parameterised query, `service_role` EXECUTE only |

### Wave 9 — Data task, not schema: register the MFIN screens

`application_interface` has **zero rows** under `application_code = 'MFIN'`. The Money In / Money Out
/ Administration / Chart of Accounts modules exist; not one screen is registered under them. Until
they are, no role can be scoped to an MFIN screen and none of the read-entitlement work above has
anything to check against. `TEMPLATE_mfin_interfaces_DO_NOT_APPLY.sql` is the ready shape — it needs
the approved screen names filled in.

Suggested code scheme, matching MFIN's: `MI_CUSTOMER`, `MI_INVOICE`, `MO_VENDOR`, `MO_INVOICE`,
`MO_EXPENSE`, `MO_REIMBURSEMENT`, `OP_PROJECT`, `HR_EMPLOYEE`, `HR_PAYSLIP`, `GL_ACCOUNT`.

---

## 6. Open decisions the DB team needs answered before Wave 1

1. **Write path** — Edge Function + `SECURITY DEFINER` RPC for the financial domain, or extend
   RLS-direct writes? (§4.2)
2. **`status`** — `boolean` (Druthion) or `smallint` (MFIN)? Affects every ported migration. (§4.4)
3. **Enum casing** — Title-Case verbatim from MFIN, or re-case to `UPPER_SNAKE`? Pick once. (§5, Wave 2)
4. **Compensation** — its own table with its own read predicate (recommended), or columns on
   `employee` with column-level grants (MFIN's shape)?
5. **Payroll attachment** — `payslip.employment_record_id` or `payslip.employee_id`? (§5, Wave 6)
6. **Legacy data** — is any MFIN data being migrated into Druthion, or is this a clean start with
   fresh data entry? Everything above assumes clean start. If data comes across, add a Wave 0.6 for
   the `org_id uuid` → `organization_id bigint` mapping, which is the exact shape MFIN could never
   merge.
7. **Multi-org** — will Druthion run more than one organization? Every "dormant" leak in §4.5
   becomes live the day the answer is yes.

---

## 7. Mistakes from MFIN worth not repeating

Each of these is documented in the MFIN audits and cost real time there.

| | |
|---|---|
| **Default privileges on the schema** | MFIN's `public` schema had a `pg_default_acl` entry granting `anon` SELECT and `authenticated` TRUNCATE on every new table — for a year, silently. RLS does not gate TRUNCATE. `druthion_test` should get `alter default privileges … revoke all on tables, sequences from anon, authenticated` **before** the first domain table is created. Two statements; removes a whole class of regression. |
| **A table with no tenant column** | `money_in_entries` — 10 rows, `id/kind/payload/created_at`, `using(true)`, readable by `anon`. Every table gets `organization_id bigint not null` at creation. |
| **Two definitions of the same vocabulary** | Title-case and lowercase `invoice_status` coexisting; a name declared in one file and matched in another with nothing connecting them. Define once, assert in a test. |
| **Duplicate unique constraints** | `project`, `employee`, `department` each carry two identical uniques in MFIN. Doubled index maintenance, and dropping one later is a live schema change. |
| **`jsonb`/`as` casts across a boundary** | Named in the MFIN notes as a recurring crash class — data crossing a boundary with a TypeScript `as` cast that nothing verifies. Parse and validate at the seam. |
| **Migrations with no rollback and no applied-state tracking** | Druthion already writes paired rollbacks. Keep it, and add a migration-ledger table so "which migrations are applied" is answerable from SQL. |
| **Docs that outlive the code** | MFIN cited `PUSH2_DECISIONS_20260824.md` ten times across five files; the file never existed in git history. If a decision is load-bearing, it lives in a migration comment or a test, not only in prose. |

---

## 8. Rough scale

| Wave | Tables | Dependency |
|---|---|---|
| 0 — platform decisions | 0 tables, 2 functions, 1 baseline migration | blocks everything |
| 1 — reference & tenant | ~8 | blocks 2–7 |
| 2 — parties & people | ~7 | blocks 3, 4, 6 |
| 3 — Money In | 6 | |
| 4 — Money Out | 6 | |
| 5 — projects & time | 7 | needs 2 |
| 6 — payroll | 3 | needs 2 |
| 7 — general ledger | 5 | needs 1, 3, 4 |
| 8 — platform services | ~18 | mostly independent |
| 9 — interface registration | 0 tables, ~30 rows | needs approved screen names |
| **Total** | **~60 new tables** | |

Waves 3 and 4 are symmetric and can run in parallel by two people. Wave 8 is independent of the
domain and can start any time. Wave 0 cannot be parallelised with anything — it is one person, a few
days, and it is the difference between porting MFIN's design and porting MFIN's defects.

---

## Addendum — 2026-09-09: this was written against a stale copy

Section 1 was surveyed from `…\DruthionOne\DruthionOne-havi`, which turns out to be a **snapshot
without git history**, three migrations behind. The live working copy is
`…\DruthionOne\DruthionOne` (has `.git`, `.env`, and **11 migrations**). Re-checked against it:

**What changed — a first-run installation flow, built 8–9 Sep 2026**

| Added | What it does |
|---|---|
| `druthion_test.installation_state` | Singleton table (`singleton boolean primary key`, `setup_completed`, `completed_at`, `completed_by_user_id`). **16th table.** RLS on, no anon/authenticated policies — read only via `fn_platform_initialized()`, written only by the bootstrap RPC or an operator. |
| `fn_platform_initialized()` | `security definer`, anon-executable, returns one boolean and nothing else. Drives which screen the frontend shows. |
| `fn_bootstrap_register_administrator(...)` | Creates the first organization + `app_user` + ADMIN assignment. `service_role` EXECUTE only. Serialized with `pg_advisory_xact_lock`. Returns `jsonb`. |
| `bootstrap-administrator` Edge Function | Sole caller of the above. Gated by a `BOOTSTRAP_SETUP_TOKEN` project secret checked **before any DB access**; fails closed if unset. Explicitly does *not* treat "no admin exists yet" as authorization. Deletes a freshly-created Auth account if the DB step fails, so a failed attempt leaves no orphan. |
| `fn_auto_provision_admin_for_interface` | New `application_interface` rows automatically get FULL_ACCESS granted to the ADMIN role and assigned to existing admins. **Relevant to Wave 9** — registering the MFIN screens will self-provision. |
| `/welcometodruthion` + `BootstrapPage.tsx` | The wizard. Deliberately at its own URL — root always shows Sign In. |
| `ResetPasswordPage.tsx` | Password-recovery session handling (`status === 'recovery'`). |
| `supabase/RUNBOOK.md` | Operator-only SQL procedures (reopen bootstrap, single-user test reset) deliberately kept out of the app and out of any API. |

**Two Wave 0 items are now partly addressed**

- **§4.2 write path** — `20260908180000_grant_service_role_druthion_test.sql` grants `service_role`
  USAGE + ALL on the schema (it had none; the schema was set up outside migration history with
  only anon/authenticated). That was the missing precondition for an Edge-Function + RPC write
  path. `bootstrap-administrator` is now a **working reference implementation** of exactly the
  pattern §4.2 recommends: token/JWT checked in the function, `security definer` RPC, `service_role`
  EXECUTE only, structured result. Copy this shape for the financial domain.
- **§4.5 anon exposure** — `20260908210000_harden_app_user_anon_access.sql` revokes the blanket
  `anon` grant on `app_user` (a leftover from the original out-of-migration setup). Note the
  finding in its header: **anon held table-level INSERT/UPDATE/DELETE on `app_user`**, blocked only
  by RLS. Worth auditing the remaining 15 tables for the same leftover grant.

**⚠️ One "dormant" finding is now live — verified in the running app, 2026-09-09**

§4.5 said the `organization_select` policy (`using (fn_is_active_app_user())` — any signed-in user
reads **every** organization row) was "dormant only because there is one organization". That is no
longer true: the Organizations screen shows **two** live organizations —
`DTS00002 Druthion Technology Services LLC` (USD) and `DTS00001 Druthion Technology Services PVT LTD`
(INR). Three app users exist. So a signed-in user with a role in only one of them can already read
the other. This moves from "fix while it's free" to **fix now**.

Also observed in the running app, all consistent with this report:
- `application` holds exactly two rows — `ROOT` (Admin) and `MFIN` (Manage Finance AI).
- MFIN has four modules — Administration, Chart of Accounts, Money In (`MIN00001`), Money Out
  (`MOUT00001`) — and **all 19 `application_interface` rows belong to Admin**. Zero MFIN screens,
  exactly as `TEMPLATE_mfin_interfaces_DO_NOT_APPLY.sql` states. Wave 9 confirmed.
- Roles already anticipate the MFIN domain: `FINADMIN` (MFIN Admin), `ARADMIN`
  ("Account Receivable Admin, Money Out Admin"). They have nothing to be granted on yet.

**Still open, unchanged**

- No `fn_current_user_organization_ids()` (§4.1) — confirmed against all 11 migrations.
- No read-entitlement predicate (§4.3) — `fn_has_any_interface_privilege` is still write-policy only.
- No baseline migration for the original 13 tables (§4.4). `20260909030000` is a live demonstration
  of the cost: the `app_user_select` policy was removed **by a direct change outside migration
  history**, every sign-in silently returned zero rows (PostgREST returns 200 + `[]`, not an error),
  and it took a JWT-simulation session to diagnose. Untracked schema is how that happens.

**Recommendation:** treat `…\DruthionOne\DruthionOne` as the only source of truth and delete or
clearly mark `DruthionOne-havi`. Two copies of the same repo, three migrations apart, is the same
class of problem as untracked schema.
