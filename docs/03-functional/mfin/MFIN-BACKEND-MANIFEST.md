# MFIN frontend → backend integration manifest

**Audience:** whoever wires MFIN to the database. **Purpose:** one place that
says, per page, what the frontend already does and what it is waiting for.

This document contains **no proposed SQL and no proposed schema.** It records what
the React side calls, what the live database actually has, and — critically —
what is still not safe to read.

---

## How to read the status columns

| Column | Meaning |
|---|---|
| **Frontend** | `Built` — the screen exists, renders, is permission-gated and tested. `Ported` — MFIN's own screen, adapted to Druthion's host; what was deliberately not carried over is listed in `docs/mfin/MFIN-PORT.md` and at the top of `MoneyWorkspace.tsx`. |
| **Table/view/RPC** | `LIVE VERIFIED` — the table exists in the database. `RLS: no policy` — no select policy was found for it. `read BLOCKED` — a browser read is therefore not safe and is not wired. |
| **Backend** | `Not connected` — the gateway method exists and returns "no data available yet". Nothing is wired, **by design** while RLS grants no access. |
| **Blocker** | The one specific thing that must exist before this page shows real rows. |

Every page below was recorded as **`Built` / `Not connected`** at the original audit
unless its row says otherwise — **but that is no longer the whole picture; read the
status note immediately below before trusting any per-row `Not connected` /
`read BLOCKED`.** The application layer is complete; what was absent, cleanly, at
one seam, was **access** to the business tables.

---

## Status note (2026-09-26) — what the code connects TODAY

**The code is the authority.** The per-page tables further down record the original
audit (`RLS: no policy · read BLOCKED`, `Not connected`). They were **not re-audited row
by row** in this pass, and for the pages named here they understate what is wired. What
was verified, from the source, on 2026-09-26:

- **`MfinDataGateway` — 40 of its 52 methods are live** (when the caller holds the
  matching read grant; otherwise that screen falls back to the honest "not connected"
  sentence). `useMfinData()` overlays `pendingDataGateway` with: customers and vendors
  (`mfin-party.gateway.ts`); eight master-data collections — legal entity, location,
  project, payment term, tax regime, tax jurisdiction, tax category, currency
  (`mfin-master-data.gateway.ts`, reads through the data API, gated by the RLS policies);
  and chart of accounts, fiscal calendars / years / periods, code lists, tax rates,
  books and sequences.
- **12 methods are still `pendingDataGateway`** — every read returns `notConnected: true`
  and every write throws `MfinNotConnectedError`: `getCollectionsSummary`, `listCollections`,
  `listReceipts`, `listExpenses`, `listJournalEntries`, `getJournalEntry`,
  `listPostingBatches`, `getPostingBatch`, `queryGeneralLedger`, `listDocumentFolders`,
  `listDocuments`, `runReport`.
- **Invoices and settlements are separate, RPC-backed gateways, outside both interfaces below:**
  `mfinInvoiceGateway` (AR / AP invoice creation through `fn_mfin_create_ar_invoice` /
  `fn_mfin_create_ap_invoice`, and the invoice ledger read from `ar_invoice` / `ap_invoice`)
  and `mfinSettlementGateway` (`fn_mfin_create_payment`, `fn_mfin_allocate_payment`,
  `fn_mfin_create_receipt`, `fn_mfin_allocate_receipt`; reads of `payment` / `receipt`).
  The Money In / Money Out invoice grids and the invoice and settlement forms use these,
  **not** the in-memory prototype; the ported Payments screen is the exception (last
  bullet). Their functions are defined in the repository's MFIN migrations
  (`20260914100000`, `20260915090000`, `20260916100000`, `20260919100000`, `20260923110000`);
  **whether each is applied to the live database was not re-verified in this pass.**
- **The in-memory `prototypeFinanceGateway` still exists** and is still called by
  `MfinDashboard` (`useMfinFinance()`) and by the ported `vendor/services/finance.ts`
  (the payments listing, unidentified receipts and the prototype create paths it wraps).
- **MFIN and Workforce are not integrated.** Workforce does not read MFIN projects or any
  other MFIN table; that integration is a proposal only (`docs/wfo/WFO-PROJECTS-MFIN-DESIGN-NOTE.md`).

⚠️ **The tables themselves are no longer the gap.** A live audit confirms all 33
business tables exist. What is missing is an RLS policy letting a signed-in
browser read them. See *"the one that stops everything"* below before wiring
anything.

✅ **Two of the 33 were the first to be unblocked** (the state at the original audit).
`20260911133000_register_mfin_parties.sql` (merged from `origin/havi`) puts real RLS
policies on `customer` and `vendor` and registers `CUSTOMERS` / `VENDORS` under MFIN
Administration. Those two screens read and write live data through `features/parties`.
**More has been connected since — see the status note above, which supersedes
"everything else on this page is unchanged".** See *"the first exception"* below for
the original reasoning.

---

## The seam

Two gateway interfaces, not one. They are different ages, not different designs.

| Interface | File | Who uses it | State |
|---|---|---|---|
| `MfinDataGateway` | `src/features/mfin/services/mfin-contracts.ts` | The 30 pages built in Phases B–I, from **10** screen components | `useMfinData()` returns `pendingDataGateway` **overlaid with live implementations for 40 of its 52 methods** (customers, vendors, eight master-data collections, chart of accounts, fiscal calendars/years/periods, code lists, tax rates, books, sequences — each gated by the caller's read grant; see the status note above). The other **12** remain `pendingDataGateway`: every paged list read returns `notConnected: true`, every write throws `MfinNotConnectedError`. |
| `MfinFinanceGateway` | `src/features/mfin/vendor/finance-contract.ts` | The Dashboard and the ported `vendor/services/finance.ts` | Implemented by `prototypeFinanceGateway` — in-memory, **starts empty**, rules enforced, nothing persisted. Reports `notConnected: true` on every snapshot. **The Money In / Money Out invoice grids and the invoice and settlement forms no longer read it** (the ported Payments screen still does — status note above): they use the separate RPC-backed `mfinInvoiceGateway` and `mfinSettlementGateway`, which implement neither interface. |

### The connection state, on both gateways

`FinanceSnapshot` now carries `notConnected`, and
`services/finance-status.ts` derives **one** value from it:

```
financeStatus: 'loading' | 'ready' | 'not-connected' | 'error'
```

⚠️ Precedence is decided once, there: **error beats everything**, no snapshot is
`loading`, a snapshot that says `notConnected` is `not-connected` **even when it
carries rows**, and everything else is `ready`. A zero-row `ready` is an honest
empty tenant and still renders as one.

Before this, the finance gateway could tell loading from loaded from failed but
**not a successful empty read from no backend at all** — so the workspace told
unconnected tenants "Nothing has been recorded for your organization in this
period", and the payment tab told them "Every credit received has been matched to
a customer". Both are claims that a database was read.

**A real implementation omits `notConnected` and every screen switches to honest
empty states with no component change.**

Replacing either one is a second implementation of the interface plus one changed
line in its hook (`useMfinData()` / `useMfinFinance()`). No screen changes. That
is the whole reason both exist.

### ⚠️ `notConnected` is not `empty`

`MfinPage<T>` carries a `notConnected` flag alongside `rows`. A screen renders
two different empty states from it:

- `rows: []` → *"No customers yet."* — we looked, there are none.
- `rows: [], notConnected: true` → *"Customers is not connected to a data source
  yet, so nothing can be listed."* — we cannot know.

When a real implementation lands, it must **not** set `notConnected`. Leaving it
set on a connected source tells every user their books are unreadable; clearing
it while still unconnected tells them their books are empty. Both are wrong in
ways a finance product cannot afford.

⚠️ **Three reads have no way to say it.** The single-record reads (`getCustomer`,
`getVendor`, `getJournalEntry`, `getPostingBatch`, `getMasterDataRecord`) return
`null`, `listDocumentFolders()` returns a bare `[]`, and `getCollectionsSummary`
returns zeroes — none of which can distinguish "not connected" from "not there".
No screen currently depends on the difference, but `listDocumentFolders` is the
one to watch: an empty folder list looks exactly like a vault with no folders.

---

## Money In

| Page | Interface code | Route | Component key | Service operation | Table/view/RPC | Blocker |
|---|---|---|---|---|---|---|
| Dashboard | `MFIN_DASHBOARD` | `/mfin` | `mfin.dashboard` | `MfinFinanceGateway.loadSnapshot()` | **LIVE VERIFIED** · RLS: no policy · read BLOCKED | **No `application_interface` row exists for `MFIN_DASHBOARD`.** The page cannot be reached by anyone until it is registered — see *Registration blockers* below. |
| Customers | `MFIN_MI_CUSTOMER` | `/mfin/money-in/customers` | `mfin.money_in.customers` | `listCustomers(query)`, `createCustomer(input)`, `updateCustomer(id, input)` | **LIVE VERIFIED** · RLS: no policy · read BLOCKED | Customer table + a list view honouring `search`/`status`/`page`. Write needs the code-generation rule (blank code ⇒ server assigns). |
| Invoices | `MI_INVOICE` (legacy) → `MFIN_MI_INVOICE` | `/mfin/money-in/invoice` → `/mfin/money-in/invoices` | `mfin.money_in.invoice` → `mfin.money_in.invoices` | `MfinFinanceGateway.createInvoice`, `loadSnapshot` | **LIVE VERIFIED** · RLS: no policy · read BLOCKED | Ported screen. Needs the invoice + line tables and the duplicate-invoice-number rule the prototype already enforces client-side. |
| Payments | `MI_PAYMENT` (legacy) → `MFIN_MI_PAYMENT` | `/mfin/money-in/payment` → `/mfin/money-in/payments` | `mfin.money_in.payment` → `mfin.money_in.payments` | `MfinFinanceGateway.recordPayment`, `allocatePayment`, `identifyReceipt` | **LIVE VERIFIED** · RLS: no policy · read BLOCKED | Ported screen. Needs payment + allocation tables and the over-allocation rule. |
| Receipts | `MFIN_MI_RECEIPT` | `/mfin/money-in/receipts` | `mfin.money_in.receipts` | `listReceipts('in', query)` | **LIVE VERIFIED** · RLS: no policy · read BLOCKED | Receipt table. ⚠️ `ReceiptRecord.status` is an untyped `string` — see *Contract gaps*. |
| Collections | `MFIN_MI_COLLECTIONS` | `/mfin/money-in/collections` | `mfin.money_in.collections` | `listCollections(query)`, `getCollectionsSummary({})` — the screen passes no filters today | **LIVE VERIFIED** · RLS: no policy · read BLOCKED | A **derived** view over open AR, not a table. ⚠️ **The bucket keys are the SERVER'S to name.** `agingBucket` is a plain string and `CollectionsSummary.buckets` carries the `{ key, label }` pairs the screen renders from — the frontend asserts no ageing vocabulary and no banding. (This cell previously demanded five specific keys. They were invented: MFIN's own ported banding has four, spelled differently, and its `current` includes 1–30 days overdue.) |

## Money Out

| Page | Interface code | Route | Component key | Service operation | Table/view/RPC | Blocker |
|---|---|---|---|---|---|---|
| Vendors | `MFIN_MO_VENDOR` | `/mfin/money-out/vendors` | `mfin.money_out.vendors` | `listVendors(query)`, `createVendor(input)`, `updateVendor(id, input)` | **LIVE VERIFIED** · RLS: no policy · read BLOCKED | Vendor table. Same shape as Customers plus one org-level email field. |
| Invoices | `MO_INVOICE` (legacy) → `MFIN_MO_INVOICE` | `/mfin/money-out/invoice` → `/mfin/money-out/invoices` | `mfin.money_out.invoice` → `mfin.money_out.invoices` | `MfinFinanceGateway.createVendorInvoice` | **LIVE VERIFIED** · RLS: no policy · read BLOCKED | Ported screen. Money Out carries a per-line **Account** and a third status (`APPROVED`) that Money In does not. |
| Payments | `MO_PAYMENT` (legacy) → `MFIN_MO_PAYMENT` | `/mfin/money-out/payment` → `/mfin/money-out/payments` | `mfin.money_out.payment` → `mfin.money_out.payments` | `MfinFinanceGateway.recordVendorPayment`, `allocateVendorPayment` | **LIVE VERIFIED** · RLS: no policy · read BLOCKED | Ported screen. |
| Remittances (route says `receipts`) | `MFIN_MO_RECEIPT` | `/mfin/money-out/receipts` | `mfin.money_out.receipts` | `listReceipts('out', query)` | **LIVE VERIFIED** · RLS: no policy · read BLOCKED | ⚠️ Money Out receipts are **read-only by construction** — the screen has no create path at all, because a receipt we issue to ourselves is not a thing. Do not add one when wiring. |
| Expenses | `MFIN_MO_EXPENSE` | `/mfin/money-out/expenses` | `mfin.money_out.expenses` | `listExpenses(query)` | **LIVE VERIFIED** · RLS: no policy · read BLOCKED | ⚠️ **NOT an expense table.** `ExpenseScreen` states it explicitly: there is no expense table in the target model and this contract does not ask for one. What it needs is a **view over AP invoice lines posted to expense accounts**. Creating a separate expense table would give the product two places that record the same cost, which is the thing the screen was designed to avoid. `ExpenseRecord` carries no employee field — employee attribution exists only on the ported ledger path, which this screen does not touch. |

## Accounting

⚠️ **Every Accounting screen is READ-ONLY, deliberately.** No posting, no journal
creation, no batch posting. This is not an unfinished feature: posting semantics
are accounting logic and accounting logic is Havi's, and a frontend that invents
them would be inventing the books.

⚠️ Note the two different treatments, and keep them. **Posting Batches** carries
one *disabled* Post control, because a batch visibly has a posting step and
hiding it would misrepresent the workflow. **Journal Entries** and **General
Ledger** carry no write control at all — not even a disabled one — because, as
`JournalEntriesScreen.tsx` puts it, a disabled control still asserts that the
operation exists, and here we do not yet know that it does.

| Page | Interface code | Route | Component key | Service operation | Table/view/RPC | Blocker |
|---|---|---|---|---|---|---|
| Journal Entries | `MFIN_ACC_JOURNAL` | `/mfin/accounting/journal-entries` | `mfin.accounting.journal_entries` | `listJournalEntries(query)` | **LIVE VERIFIED** · RLS: no policy · read BLOCKED | Journal header + line tables. The balanced/unbalanced indicator is presentation only and **enforces nothing**. |
| Posting Batches | `MFIN_ACC_BATCH` | `/mfin/accounting/posting-batches` | `mfin.accounting.posting_batches` | `listPostingBatches(query)` | **LIVE VERIFIED** · RLS: no policy · read BLOCKED | Batch table **and the posting operation itself**, which has no frontend contract yet because its semantics are unknown. The Post control is a disabled slot. |
| General Ledger | `MFIN_ACC_LEDGER` | `/mfin/accounting/general-ledger` | `mfin.accounting.general_ledger` | `queryGeneralLedger(query)` | **LIVE VERIFIED** · RLS: no policy · read BLOCKED | A ledger query, almost certainly an RPC rather than a table read. A null running balance renders `—`, never `0.00`. |

## Reporting

All six run through **one** `ReportScreen` and six descriptors. There are no
report formulas in the frontend and there must not be: a report is whatever the
server computes, and the screen renders `ReportResult` columns and rows as given.

⚠️ The **Filters** column below names `ReportFilterKind` values — what the
screen *offers*. The wire fields `ReportQuery` actually sends are different:
`asOf` → `asOf`; `dateRange` → `dateFrom` + `dateTo`; `book` → `bookCode`;
`period` → `periodCode`. Implement against the wire names.

| Page | Interface code | Route | Component key | Service operation | Filters offered | Blocker |
|---|---|---|---|---|---|---|
| Trial Balance | `MFIN_RPT_TB` | `/mfin/reporting/trial-balance` | `mfin.reporting.trial_balance` | `runReport('trial-balance', query)` | `asOf`, `book`, `period` | Report RPC. |
| Balance Sheet | `MFIN_RPT_BS` | `/mfin/reporting/balance-sheet` | `mfin.reporting.balance_sheet` | `runReport('balance-sheet', query)` | `asOf`, `book` | Report RPC. |
| Income Statement | `MFIN_RPT_IS` | `/mfin/reporting/income-statement` | `mfin.reporting.income_statement` | `runReport('income-statement', query)` | `dateRange`, `book`, `period` | Report RPC. |
| AR Aging | `MFIN_RPT_AR` | `/mfin/reporting/ar-aging` | `mfin.reporting.ar_aging` | `runReport('ar-aging', query)` | `asOf` | Report RPC. |
| AP Aging | `MFIN_RPT_AP` | `/mfin/reporting/ap-aging` | `mfin.reporting.ap_aging` | `runReport('ap-aging', query)` | `asOf` | Report RPC. |
| Project Margin | `MFIN_RPT_MARGIN` | `/mfin/reporting/project-margin` | `mfin.reporting.project_margin` | `runReport('project-margin', query)` | `dateRange` | Report RPC + the project dimension on transactions. |

⚠️ The **book** and **period** filters are free-text inputs today, because there
is no connected source to populate them from. When accounting books and fiscal
periods are readable, they become pickers. Nothing else about the screen changes.

## Documents

| Page | Interface code | Route | Component key | Service operation | Table/view/RPC | Blocker |
|---|---|---|---|---|---|---|
| Document Vault | `MFIN_DOC_VAULT` | `/mfin/documents/vault` | `mfin.documents.vault` | `listDocumentFolders()`, `listDocuments(folderId, query)` | **LIVE VERIFIED** · RLS: no policy · read BLOCKED | Folder + document tables **and a storage decision** — where bytes live is not a frontend question. Upload and Download exist as **visible, permanently disabled slots**: unlike Money Out receipts (where the operation should not exist), these operations will exist, so the screen shows where they go. Neither moves a byte today. |

## Administration

Fourteen interface codes, fourteen routes, fourteen component keys — and, since
the live audit, **five screens** rather than one.

Ten still go through `MasterDataScreen`, configured by a descriptor, because
`code / name / description / active` plus declared columns genuinely fits them.
**Four do not, and the live schema is what proved it:** Fiscal & Periods is a
three-level hierarchy, Code Lists is a parent with a child collection, Tax Rates
is effective-dated and carries no code or name at all, and Accounting Books has
its own record type. Each has a dedicated screen; registration is unchanged.

All fourteen use: `listMasterData(kind, query)`,
`createMasterDataRecord(kind, input)`, `updateMasterDataRecord(kind, id, input)`.

| Page | Interface code | Route | Component key | `kind` argument | Extra fields beyond code/name/description/active |
|---|---|---|---|---|---|
| Projects | `MFIN_ADM_PROJECT` | `/mfin/administration/projects` | `mfin.administration.projects` | `'project'` | — |
| Legal Entities | `MFIN_ADM_ENTITY` | `/mfin/administration/legal-entities` | `mfin.administration.legal_entities` | `'legal-entity'` | — |
| Locations | `MFIN_ADM_LOCATION` | `/mfin/administration/locations` | `mfin.administration.locations` | `'location'` | — |
| Accounting Books | `MFIN_ADM_BOOK` | `/mfin/administration/accounting-books` | `mfin.administration.accounting_books` | `'accounting-book'` | — |
| Chart of Accounts | `MFIN_ADM_COA` | `/mfin/administration/chart-of-accounts` | `mfin.administration.chart_of_accounts` | `'chart-of-accounts'` | — |
| Fiscal & Periods | `MFIN_ADM_PERIOD` | `/mfin/administration/fiscal-periods` | `mfin.administration.fiscal_periods` | `'fiscal-period'` | ⚠️ **none yet — and it needs two.** See *Contract gaps*. |
| Tax Regimes | `MFIN_ADM_TAX_REGIME` | `/mfin/administration/tax-regimes` | `mfin.administration.tax_regimes` | `'tax-regime'` | — |
| Tax Jurisdictions | `MFIN_ADM_TAX_JURIS` | `/mfin/administration/tax-jurisdictions` | `mfin.administration.tax_jurisdictions` | `'tax-jurisdiction'` | — |
| Tax Categories | `MFIN_ADM_TAX_CAT` | `/mfin/administration/tax-categories` | `mfin.administration.tax_categories` | `'tax-category'` | — |
| Tax Rates | `MFIN_ADM_TAX_RATE` | `/mfin/administration/tax-rates` | `mfin.administration.tax_rates` | `'tax-rate'` | `rate` (number, required) |
| Currencies | `MFIN_ADM_CURRENCY` | `/mfin/administration/currencies` | `mfin.administration.currencies` | `'currency'` | — |
| Payment Terms | `MFIN_ADM_PAYTERM` | `/mfin/administration/payment-terms` | `mfin.administration.payment_terms` | `'payment-term'` | **`due_days`** (required), `discount_days`, `discount_percent` — and **no description**. See below. |
| Code Lists | `MFIN_ADM_CODELIST` | `/mfin/administration/code-lists` | `mfin.administration.code_lists` | `'code-list'` | — |
| Document Numbering | `MFIN_ADM_SEQUENCE` | `/mfin/administration/document-numbering` | `mfin.administration.document_numbering` | `'document-sequence'` | — |

⚠️ Only **two** descriptors declare an extra column. That is a decision, not an
omission: a field invented before its table exists is a field that will be wrong.
Twelve of the fourteen are code / name / description / active because that is all
we can currently justify.

---

## Registration blockers

These are not "the data is missing" — these are "the row that makes the page
reachable does not exist". No frontend change can work around them, and none
should be attempted: a page that renders without a grant is a page that renders
without authorization.

1. **31 of the 35 pages have no `application_interface` row.** Only four are
   registered today: `MI_INVOICE`, `MI_PAYMENT`, `MO_INVOICE`, `MO_PAYMENT`.
   Every other page in this document — including the Dashboard — is built,
   tested, and unreachable.
2. **`MFIN_DASHBOARD` specifically.** `/mfin` is meant to be the Dashboard. It
   cannot be, until that row exists. Special-casing the Dashboard past
   `MfinRequireInterface` was considered and rejected: it would have created a
   second, weaker authorization path for exactly one screen.
3. **`application_interface.display_order` does not exist**, on interfaces or
   on modules. ⚠️ Neither is in the `SELECT`: `INTERFACE_COLUMNS` and
   `MODULE_COLUMNS` in `grants.service.ts` are plain string literals that simply
   omit them, with a prose comment saying why. **PostgREST rejects the entire
   query on one unknown column, and that query runs during sign-in** — so adding
   either name to a literal before the column exists does not degrade ordering,
   it makes the product unusable for every user. Wiring it means editing **both**
   literals, since `buildMfinNavigation` sorts modules by `module.display_order`.

   Until then, order comes from two transitional constants in
   `mfin-navigation.service.ts`: `MODULE_ORDER` and `INTERFACE_ORDER`. ⚠️
   `INTERFACE_ORDER` covers only the ten Money In/Out codes. Accounting,
   Reporting, Documents and all fourteen Administration interfaces fall through
   to `Number.MAX_SAFE_INTEGER` and **sort alphabetically** — so the sidebar is
   in the wrong order for 23 of the 35 pages until `display_order` lands.
4. **`application_interface.icon`** — same situation, same fix, same hazard.
5. **GROUP-type interface rows.** The sidebar hierarchy has group headers
   (Money In ▸ *Receivables* ▸ Customers). The frontend builds them from rows
   whose `interface_type` is a group; it does **not** hardcode the hierarchy,
   and must not be made to.

## Identifier convergence

**Settled. Not an open question.**

| | |
|---|---|
| **Canonical target** | Havi's `MFIN_*` identifiers, routes and component keys |
| **Current live compatibility** | `MI_*` / `MO_*` — four prototype rows, and only those four |
| **Removal condition** | Havi updates the DB registrations to the canonical scheme |

An isolated alias layer translates until then — `src/features/mfin/mfin-identifiers.ts`.
The four live rows disagree with the target in all four fields (interface code,
module code, component key, route); the alias layer is why that costs nothing and
why the rename will be a deletion rather than a migration.

| Legacy (database serves this today) | Canonical (target) |
|---|---|
| `MI_INVOICE`, `MI_PAYMENT`, `MO_INVOICE`, `MO_PAYMENT` | `MFIN_MI_INVOICE`, `MFIN_MI_PAYMENT`, `MFIN_MO_INVOICE`, `MFIN_MO_PAYMENT` |
| `MIN00001`, `MOUT00001` | `MFIN_MONEY_IN`, `MFIN_MONEY_OUT` |
| `mfin.money_in.invoice` (and the other three, singular) | `mfin.money_in.invoices` (plural) |
| `/mfin/money-in/invoice` (and the other three, singular) | `/mfin/money-in/invoices` (plural) |

⚠️ **When the rename lands, delete the four maps in `mfin-identifiers.ts`, the
`LEGACY_ALIASES` block in `mfin-component-registry.ts`, the two transitional
ordering maps, and the dual-spelling check in `MfinRequireInterface`.** That is
the whole cleanup, and it is the reason every transitional construct was put in
one file instead of being sprinkled through the screens. The alias layer is
closed — do not add a fifth.

---

## Status vocabulary — and the one that stops everything

A live Supabase audit has been run. **Table existence is settled for the tables
listed below.** Read every row against all five columns, because they answer
different questions and the last one currently overrides the rest.

| Column | Question |
|---|---|
| **Target** | Did Havi's specification name this? |
| **Live** | Does it exist in the database now? |
| **Frontend** | Is the screen built, shaped correctly, and tested? |
| **RLS** | Is there a policy letting a signed-in browser read it? |
| **Read / Write** | Can we wire it? |

### ⚠️ THE BLOCKER THAT OVERRIDES EVERY OTHER STATUS

**RLS is ENABLED on the MFIN business tables, and the live `pg_policies` audit
shows NO select, insert, update or delete policy for any of them.** Policies
exist only for platform, admin, location and access-control tables.

So for every finance, accounting, tax, party and document table below:

| | |
|---|---|
| **RLS** | enabled |
| **Applicable policy** | **none verified** |
| **Browser read** | **BLOCKED — pending backend access** |
| **Browser write** | **BLOCKED** |

**A table existing is not permission to read it.** Wiring a browser `SELECT`
against one of these returns zero rows — which renders as an empty grid
indistinguishable from an empty tenant, the exact failure this product has spent
three passes removing. So the gateway stays **not-connected** by design, not by
omission, and `pendingPage()` is the correct answer rather than a placeholder.

⚠️ **`service_role` is not a workaround.** It bypasses RLS, and putting it in
frontend code publishes a key that can read every tenant's books. Not done, not
to be done.

### ✅ THE FIRST EXCEPTION — `customer` and `vendor` now have policies

The `origin/havi` merge brings
`supabase/migrations/20260911133000_register_mfin_parties.sql`, which is the
first migration to actually unblock anything in this table. It does four things:

1. registers interfaces `CUSTOMERS` and `VENDORS` under the MFIN `ADMIN` module,
   at `/mfin/admin/customers` and `/mfin/admin/vendors`, with component keys
   `mfin.admin.customers` and `mfin.admin.vendors`;
2. grants `FULL_ACCESS` on both to role `FINADMIN` and fans that out to every
   existing `FINADMIN` user/organization pair;
3. `grant select, insert, update, delete on customer, vendor to authenticated`;
4. creates **real RLS policies** — SELECT / INSERT / UPDATE / DELETE on both
   tables, each keyed to
   `fn_has_interface_privilege_in_org(organization_id, array['CUSTOMERS'|'VENDORS'], <action>)`.

So the row-level check is the *same* privilege model the frontend's
`hasPrivilege(code, action)` asks about, evaluated server-side per organization.
That is the shape every other table below still needs.

| | |
|---|---|
| **Tables** | `druthion_test.customer`, `druthion_test.vendor` |
| **RLS** | enabled, **with four policies each** |
| **Browser read** | **ALLOWED** for a user holding READ on `CUSTOMERS` / `VENDORS` in that org |
| **Browser write** | **ALLOWED**, per-action, same predicate |
| **Wired by** | `src/features/parties/services/party.service.ts` — direct Supabase, not the MFIN gateway |

⚠️ **This does not unblock the Money In Customers / Money Out Vendors panels.**
Those are different interfaces (`MFIN_MI_CUSTOMER`, `MFIN_MO_VENDOR`), they are
not registered, and the policies above name `CUSTOMERS`/`VENDORS` specifically —
so a read from those screens still returns nothing. They stay on the gateway and
stay not-connected. See `docs/mfin/MFIN-PORT.md` § 7a for why there are two.

### Live-verified tables

All **LIVE VERIFIED**. All **frontend complete**. All **read/write blocked by RLS**.

| Group | Tables |
|---|---|
| Parties | `customer`, `vendor` |
| Money In | `ar_invoice`, `ar_invoice_line`, `receipt`, `receipt_allocation` |
| Money Out | `ap_invoice`, `ap_invoice_line`, `payment`, `payment_allocation` |
| General ledger | `accounting_book`, `chart_of_accounts`, `account`, `journal_entry`, `journal_entry_line`, `posting_batch`, `account_period_balance` |
| Organization | `legal_entity`, `organization_location`, `project` |
| Fiscal | `fiscal_calendar`, `fiscal_year`, `accounting_period` |
| Tax | `tax_regime`, `tax_jurisdiction`, `tax_category`, `tax_rate` |
| Reference | `currency`, `payment_term`, `code_list`, `code_value`, `document_sequence` |
| Documents | `document`, `document_folder`, `document_link` |

### Navigation columns — LIVE VERIFIED and now SELECTED

The one group where the audit unblocked work rather than confirming a block:
`application_interface`, `application_module` and `application` are platform
tables and **are** readable.

| Table | Columns now read |
|---|---|
| `application` | `route`, `display_order`, `is_navigable` |
| `application_module` | `parent_module_id`, `route`, `display_order`, `is_navigable`, `icon_path` |
| `application_interface` | `parent_interface_id`, `interface_type`, `route`, `component_key`, `is_navigable`, `display_order`, `icon_path` |

⚠️ **`display_order` is authoritative and the frontend's ordering maps are
deleted.** They stood in for a column believed absent. Rows with a null order sort
last, alphabetically — the one remaining fallback, and the correct result for the
four registered rows, whose names already sort into their intended order.

⚠️ `parent_module_id`, `route` and `icon_path` are **read but not consumed**.
Nesting modules is a navigation design decision, not a column change; the data is
carried so that design can be made without another round trip.

### Payment Terms — LIVE VERIFIED, column by column

| | |
|---|---|
| **Target** | `payment_term` |
| **Live** | **LIVE VERIFIED** — `id`, `organization_id`, `term_code`, `term_name`, `due_days`, `discount_days`, `discount_percent`, `status`, `created_at`, `created_by`, `updated_at`, `updated_by` |
| **Frontend** | **Aligned.** Term code, term name, due days (required), discount days, discount percent, status |
| **RLS** | enabled; no applicable policy verified |
| **Read** | **pending RLS / backend access** |
| **Write** | **pending RLS / backend access** |

⚠️ **This descriptor was wrong in three ways, and the third is the interesting one.**

1. It declared one column named `days`. The live column is `due_days`.
2. It declared nothing for `discount_days` / `discount_percent`, so early-payment
   discount had no representation at all — *"2/10 net 30"* was unexpressible.
3. **It inherited a Description field, and `payment_term` has no description
   column.** The shared master-data screen assumed every collection had one and
   put `description` in the payload regardless. That is the same class of error as
   an invented extra column, in the one place nobody thought to check: the fields
   every collection was *assumed* to share. `MasterDataDescriptor.hasDescription`
   now exists, and it is set `false` here **on evidence only** — the other nine
   descriptors leave it unset, because no audit of their tables has been read and
   removing a field on a guess is the mistake pointing the other way.

⚠️ `discount_days` and `discount_percent` are optional **independently**, which is
weaker than the domain: a percentage with no window, or a window with no
percentage, is half a rule. No CHECK constraint is recorded, so the screen does
not invent one. Worth confirming — flagged, not enforced.

⚠️ The party-level `paymentTermsDays` is **not** coming back. It was invented; the
live parties carry `payment_term_id`, a foreign key to this table. A term's day
count lives here once, and a party references it.

### Where the live schema proved the frontend shape WRONG

These are corrections, not gaps. Each screen was rebuilt.

| Screen | Was | Live shape | Now |
|---|---|---|---|
| **Fiscal & Periods** | one flat `code/name/description/active` list | `fiscal_calendar` → `fiscal_year` → `accounting_period` | a hierarchical screen: pick a calendar, see its years; pick a year, see its periods |
| **Code Lists** | one flat list | `code_list` → `code_value` | master/detail; a list's values are a child collection sorted by `display_order` |
| **Tax Rates** | `code / name / rate / active` | `tax_category_id`, `tax_jurisdiction_id`, `rate_percent`, `effective_from`, `effective_to` — **no code, no name** | its own effective-dated screen. ⚠️ `effective_to: null` means *still in force*, not *missing* |
| **Accounting Books** | a flat master-data kind | `book_type`, `functional_currency_code`, `fiscal_calendar_id`, `legal_entity_id` | its own record type and screen |
| **Document Vault** | one `linkedTo` display string | `document_link` — many per document, each with `related_record_type` | renders every link |
| **Customer / Vendor** | `paymentTermsDays: number` (defaulted to 30) | `payment_term_id` — a **foreign key**, not a day count | the invented 30-day default is gone; the term is a reference |
| **Payment Terms** | one column, `days`; plus an inherited Description field | `due_days`, `discount_days`, `discount_percent`; **no description column** | all three declared, description omitted from the form and the grid |
| **Tax Regime / Jurisdiction / Category** | no columns declared | `regime_type_code`, `country_id`, `parent_jurisdiction_id`, `jurisdiction_level_code`, `recoverable`, … | declared, with FKs as `reference` columns |

⚠️ **Foreign keys render as disabled fields showing the stored id, not as
pickers.** A `LookupField` against `legal_entity` / `payment_term` / `account` /
`currency` / `tax_regime` issues a read RLS refuses; the list comes back empty,
and an empty picker beside a populated field reads as *"this value is invalid"* and
invites the user to clear a good id. Each says on screen which table it awaits.

### The currency model

Not one global currency — the live schema gives three distinct sources, and they
are not interchangeable:

| Source | On | Use it for |
|---|---|---|
| `transaction_currency_code` | AR/AP invoices, receipts, payments, journal entries | the document's own figures — document and line screens |
| `functional_currency_code` | `accounting_book`, and beside every transaction code | accounting and ledger views |
| `default_currency_code` | `customer`, `vendor` | seeding a NEW document; never formatting an existing one |

`FALLBACK_CURRENCY` survives for figures whose record names no code — which is
every figure today, since none of those tables is readable.

⚠️ **The Dashboard's base currency is genuinely unresolved.** It aggregates across
books and legal entities, which can have different functional currencies, so "the
base currency" is not a column anywhere — it is a reporting decision.

## What is deliberately absent, and must stay absent

A reviewer looking for these will not find them. Each is a decision.

- **No fabricated business records anywhere in the runtime.** No customers, no
  vendors, no invoices, no payments, no journal entries, no balances. The
  in-memory finance gateway starts empty; the demo records live in
  `mfin-finance.demo-seed.test-helper.ts` and only test files import it, which
  `mfin-organization.test.tsx` asserts by walking the source tree.
- **No writes that resolve without storing anything.** Every unwired write
  throws `MfinNotConnectedError`, and the form modal stays **open** with the
  user's input intact and says why. A form that closed cleanly would be
  indistinguishable from a successful save of a record that exists nowhere.
- **No accounting logic.** No posting, no balance computation, no report
  formulas, no invented period semantics.
- **No hardcoded navigation — for sidebar leaves and groups.** Every one comes
  from a database row; there is no fallback menu.

  ⚠️ **The workspace tab strip is the documented exception, and it has a real
  integration gotcha.** The two Money workspace containers, their routes and
  their titles are hardcoded in `mfin-workspace.service.ts`; there is no
  `application_interface` row for either, by decision. More importantly, a tab
  renders only if its interface code appears in that file's frozen `TAB_LABEL`
  map. **A newly granted interface not in that map gets a sidebar leaf and no
  tab** — it will look like a partial grant when it is actually a missing map
  entry. Adding an eleventh Money In/Out interface means adding its label there.
- **No second table framework.** MFIN's screens use the same Druthion
  `DataTable` the twelve Administration screens use. It gained four optional
  props — a date-range filter, a party filter, column visibility and export —
  each inert when not passed. It was extended, not duplicated.
- **No dynamic `import()` on `component_key`.** It is data, resolved through a
  frozen allowlist, failing closed on an unknown key.
