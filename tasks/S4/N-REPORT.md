# N-REPORT — Financial statements and close workbench

| Field | Value |
|---|---|
| Story key (= ServiceNow number = branch suffix = PR title prefix) | `N-REPORT` — CREATE in ServiceNow first, then record the number |
| Sprint · points | S4 · 8 (1 point = 6 hours) |
| Service · lane | reporting · Reporting |
| Branch → merge target | `feat/s4/reporting/n-report` → `integration/pi1-s4` |
| Integration gates | G8 |
| Epic · theme | Accounting engine, period close & financial reports · Record to report & intelligence |
| Execution order · wave | 87 · S4.01 |

> ⚠️ 8 points is above the squad's 3-point story limit. Ask your lead which tasks to take first; do not start the whole story as one unit.

## Depends on

| Story | Title | Owner | Sprint | Handling |
|---|---|---|---|---|
| `N-GL` | Shared accounting engine and posting integrity | DTS-DEV-Books | S2 | same squad |
| `N-OPEN` | Opening balances and migration imports | DTS-DEV-Platform | S2 | ↗ other squad: use its contract/mock |
| `STRY0020047` | Reconciliation, close and report UI | DTS-DEV-Books | S2 | same squad |
| `N-AP` | Procure-to-pay and expense lifecycle | DTS-DEV-Books | S2 | same squad |
| `N-AR` | Order-to-cash and customer payment allocation | DTS-DEV-Books | S2 | same squad |
| `N-INVENTORY` | Inventory, stock movement and COGS foundation | DTS-DEV-AI | S2 | ↗ other squad: use its contract/mock |
| `N-PAY` | Gross-to-net, payroll approval and ledger posting | DTS-DEV-Payroll | S3 | ↗ other squad: use its contract/mock |
| `N-OUTBOX` | Durable event outbox and n8n runtime | Core (master repo) | S3 | ↗ other squad: use its contract/mock |

## Description and scope

As a Controller, I want financial statements and close workbench, so the corresponding Druthion business workflow is reliable and secure.

IMPLEMENTATION: Generate trial balance, GL, P&L, balance sheet and cash flow from posted ledger; reconcile AR/AP, payroll, bank and fixed assets; accruals, depreciation, close/reopen with approvals.

DEPENDENCIES: N-GL;N-OPEN;STRY0020047;N-AP;N-AR;N-INVENTORY;N-PAY
THEME: Record to report & intelligence | EPIC: Accounting engine, period close & financial reports | FLOW: 2/4 | SPRINT: 4
TASKS: N-REPORT-T01 — Inventory exact existing implementation and approve design for Financial statements and close workbench: Financial statements and close workbench
N-REPORT-T02 — Generate trial balance, GL, P&L, balance sheet and cash flow from posted ledger: Financial statements and close workbench
N-REPORT-T03 — reconcile AR/AP, payroll, bank and fixed assets; accruals, depreciation, close/reopen with approvals: Financial statements and close workbench
N-REPORT-T04 — Run the positive, boundary and denied scenarios for Financial statements and close workbench: Financial statements and close workbench
N-REPORT-T05 — Record evidence, operational handoff and reviewer sign-off for Financial statements and close workbench: Financial statements and close workbench

GUARDRAILS: Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes.

EXECUTION / HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
BRANCH: feat/s4/books/n-report → integration/pi1-s4
READ: V4 Functional Specification: Canonical financial behavior; V4 Blueprint Target Tables, Function Reuse Map.

V4.1 MICROservices — V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Reporting consumes Ledger posting events into authorized projections with freshness watermarks; no financial write authority; reconcile to ledger snapshot.

## Acceptance criteria

Debit=credit; P&L agrees with ledger; balance sheet balances; cash flow reconciles; closed period rejects backdated post; authorized export.

V4.1 ACCEPTANCE — Projection replay produces same balances, lag visible, reports reconcile and respect tenant/entity/field controls.

## Handoff / completion boundary

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Reporting. Reporting consumes Ledger posting events into authorized projections with freshness watermarks; no financial write authority; reconcile to ledger snapshot.

## Architecture reference

V4 Functional Specification: Canonical financial behavior; V4 Blueprint Target Tables, Function Reuse Map.

V4.1 Microservices Interface and Role Privilege Plan, section 7; service ownership, contracts and deployment.

## What to study

R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.

## Learning references

https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.postgresql.org/docs/current/transaction-iso.html

## Claude implementation prompt

Implement N-REPORT — Financial statements and close workbench only after dependencies pass. Generate trial balance, GL, P&L, balance sheet and cash flow from posted ledger; reconcile AR/AP, payroll, bank and fixed assets; accruals, depreciation, close/reopen with approvals. Acceptance: Debit=credit; P&L agrees with ledger; balance sheet balances; cash flow reconciles; closed period rejects backdated post; authorized export. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return implementation plan, exact existing/new objects, UI states where relevant, seed changes, test evidence and blockers.
Use updated dependency gate: N-GL;N-OPEN;STRY0020047;N-AP;N-AR;N-INVENTORY;N-PAY. Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Read V4 Functional Specification: Canonical financial behavior; V4 Blueprint Target Tables, Function Reuse Map. and https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.postgresql.org/docs/current/transaction-iso.html. Return source-based notes, exact contracts, negative cases and PR evidence.

V4.1 OVERRIDES EARLIER ARCHITECTURE/BRANCH/ENVIRONMENT INSTRUCTIONS.
Branch: feat/s4/reporting/n-report → integration/pi1-s4
Prerequisites: N-GL;N-OPEN;STRY0020047;N-AP;N-AR;N-INVENTORY;N-PAY;N-OUTBOX
V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Reporting consumes Ledger posting events into authorized projections with freshness watermarks; no financial write authority; reconcile to ledger snapshot.
Acceptance: Projection replay produces same balances, lag visible, reports reconcile and respect tenant/entity/field controls.

## Tasks

| Task | Type | Title | Predecessors |
|---|---|---|---|
| `N-REPORT-T01` | Spike | Inventory exact existing implementation and approve design for Financial statements and close workbench: Financial statements and close workbench | N-AP;N-AR;N-GL;N-INVENTORY;N-OPEN;N-PAY;STRY0020047 |
| `N-REPORT-T02` | Development | Generate trial balance, GL, P&L, balance sheet and cash flow from posted ledger: Financial statements and close workbench | N-REPORT-T01 |
| `N-REPORT-T03` | Development | reconcile AR/AP, payroll, bank and fixed assets; accruals, depreciation, close/reopen with approvals: Financial statements and close workbench | N-REPORT-T02 |
| `N-REPORT-T04` | Test | Run the positive, boundary and denied scenarios for Financial statements and close workbench: Financial statements and close workbench | N-REPORT-T03 |
| `N-REPORT-T05` | Documentation | Record evidence, operational handoff and reviewer sign-off for Financial statements and close workbench: Financial statements and close workbench | N-REPORT-T04 |

### N-REPORT-T01 — Inventory exact existing implementation and approve design for Financial statements and close workbench: Financial state

**Implementation instructions.** OUTCOME: Inventory exact existing implementation and approve design for Financial statements and close workbench: Financial statements and close workbench
STORY: Financial statements and close workbench
SCOPE: Generate trial balance, GL, P&L, balance sheet and cash flow from posted ledger; reconcile AR/AP, payroll, bank and fixed assets; accruals, depreciation, close/reopen with approvals.
TASK INSTRUCTIONS: Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code.

DEPENDENCIES: N-GL;N-AR;N-AP;N-PAY
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Debit=credit; P&L agrees with ledger; balance sheet balances; cash flow reconciles; closed period rejects backdated post; authorized export.
PLANNED PREDECESSOR: N-GL;N-AR;N-AP;N-PAY

REVISED STORY GATES: N-GL;N-OPEN;STRY0020047;N-AP;N-AR;N-INVENTORY;N-PAY
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.postgresql.org/docs/current/transaction-iso.html

V4.1 TASK UPDATE — Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Reporting consumes Ledger posting events into authorized projections with freshness watermarks; no financial write authority; reconcile to ledger snapshot.

**Done when.** Evidence for Inventory exact existing implementation and approve design for Financial statements and close workbench: Financial statements and close workbench; applicable cases: Debit=credit; P&L agrees with ledger; balance sheet balances; cash flow reconciles; closed period rejects backdated post; authorized export.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Projection replay produces same balances, lag visible, reports reconcile and respect tenant/entity/field controls.

**Reading and expected knowledge.** Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Reporting. Reporting consumes Ledger posting events into authorized projections with freshness watermarks; no financial write authority; reconcile to ledger snapshot.

**Claude prompt.** Claude Code — N-REPORT-T01 / Inventory exact existing implementation and approve design for Financial statements and close workbench: Financial statements and close workbench. Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code. Use this scope: Generate trial balance, GL, P&L, balance sheet and cash flow from posted ledger; reconcile AR/AP, payroll, bank and fixed assets; accruals, depreciation, close/reopen with approvals. For this task, demonstrate: Debit=credit; P&L agrees with ledger; balance sheet balances; cash flow reconciles; closed period rejects backdated post; authorized export.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Canonical financial behavior; V4 Blueprint Target Tables, Function Reuse Map.; Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.postgresql.org/docs/current/transaction-iso.html
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/books/n-report; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/reporting/n-report → integration/pi1-s4. Story prerequisites: N-GL;N-OPEN;STRY0020047;N-AP;N-AR;N-INVENTORY;N-PAY;N-OUTBOX.
Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Reporting consumes Ledger posting events into authorized projections with freshness watermarks; no financial write authority; reconcile to ledger snapshot.
Task-specific evidence for the following parent acceptance (where applicable): Projection replay produces same balances, lag visible, reports reconcile and respect tenant/entity/field controls.

### N-REPORT-T02 — Generate trial balance, GL, P&L, balance sheet and cash flow from posted ledger: Financial statements and close workbenc

**Implementation instructions.** OUTCOME: Generate trial balance, GL, P&L, balance sheet and cash flow from posted ledger: Financial statements and close workbench
STORY: Financial statements and close workbench
SCOPE: Generate trial balance, GL, P&L, balance sheet and cash flow from posted ledger; reconcile AR/AP, payroll, bank and fixed assets; accruals, depreciation, close/reopen with approvals.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: N-GL;N-AR;N-AP;N-PAY
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Debit=credit; P&L agrees with ledger; balance sheet balances; cash flow reconciles; closed period rejects backdated post; authorized export.
PLANNED PREDECESSOR: N-REPORT-T01

REVISED STORY GATES: N-GL;N-OPEN;STRY0020047;N-AP;N-AR;N-INVENTORY;N-PAY
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.postgresql.org/docs/current/transaction-iso.html

V4.1 TASK UPDATE — Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Reporting consumes Ledger posting events into authorized projections with freshness watermarks; no financial write authority; reconcile to ledger snapshot.

**Done when.** Evidence for Generate trial balance, GL, P&L, balance sheet and cash flow from posted ledger: Financial statements and close workbench; applicable cases: Debit=credit; P&L agrees with ledger; balance sheet balances; cash flow reconciles; closed period rejects backdated post; authorized export.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Projection replay produces same balances, lag visible, reports reconcile and respect tenant/entity/field controls.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Reporting. Reporting consumes Ledger posting events into authorized projections with freshness watermarks; no financial write authority; reconcile to ledger snapshot.

**Claude prompt.** Claude Code — N-REPORT-T02 / Generate trial balance, GL, P&L, balance sheet and cash flow from posted ledger: Financial statements and close workbench. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Generate trial balance, GL, P&L, balance sheet and cash flow from posted ledger; reconcile AR/AP, payroll, bank and fixed assets; accruals, depreciation, close/reopen with approvals. For this task, demonstrate: Debit=credit; P&L agrees with ledger; balance sheet balances; cash flow reconciles; closed period rejects backdated post; authorized export.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Canonical financial behavior; V4 Blueprint Target Tables, Function Reuse Map.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.postgresql.org/docs/current/transaction-iso.html
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/books/n-report; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/reporting/n-report → integration/pi1-s4. Story prerequisites: N-GL;N-OPEN;STRY0020047;N-AP;N-AR;N-INVENTORY;N-PAY;N-OUTBOX.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Reporting consumes Ledger posting events into authorized projections with freshness watermarks; no financial write authority; reconcile to ledger snapshot.
Task-specific evidence for the following parent acceptance (where applicable): Projection replay produces same balances, lag visible, reports reconcile and respect tenant/entity/field controls.

### N-REPORT-T03 — reconcile AR/AP, payroll, bank and fixed assets; accruals, depreciation, close/reopen with approvals: Financial statemen

**Implementation instructions.** OUTCOME: reconcile AR/AP, payroll, bank and fixed assets; accruals, depreciation, close/reopen with approvals: Financial statements and close workbench
STORY: Financial statements and close workbench
SCOPE: Generate trial balance, GL, P&L, balance sheet and cash flow from posted ledger; reconcile AR/AP, payroll, bank and fixed assets; accruals, depreciation, close/reopen with approvals.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: N-GL;N-AR;N-AP;N-PAY
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Debit=credit; P&L agrees with ledger; balance sheet balances; cash flow reconciles; closed period rejects backdated post; authorized export.
PLANNED PREDECESSOR: N-REPORT-T02

REVISED STORY GATES: N-GL;N-OPEN;STRY0020047;N-AP;N-AR;N-INVENTORY;N-PAY
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.postgresql.org/docs/current/transaction-iso.html

V4.1 TASK UPDATE — Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Reporting consumes Ledger posting events into authorized projections with freshness watermarks; no financial write authority; reconcile to ledger snapshot.

**Done when.** Evidence for reconcile AR/AP, payroll, bank and fixed assets; accruals, depreciation, close/reopen with approvals: Financial statements and close workbench; applicable cases: Debit=credit; P&L agrees with ledger; balance sheet balances; cash flow reconciles; closed period rejects backdated post; authorized export.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Projection replay produces same balances, lag visible, reports reconcile and respect tenant/entity/field controls.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Reporting. Reporting consumes Ledger posting events into authorized projections with freshness watermarks; no financial write authority; reconcile to ledger snapshot.

**Claude prompt.** Claude Code — N-REPORT-T03 / reconcile AR/AP, payroll, bank and fixed assets; accruals, depreciation, close/reopen with approvals: Financial statements and close workbench. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Generate trial balance, GL, P&L, balance sheet and cash flow from posted ledger; reconcile AR/AP, payroll, bank and fixed assets; accruals, depreciation, close/reopen with approvals. For this task, demonstrate: Debit=credit; P&L agrees with ledger; balance sheet balances; cash flow reconciles; closed period rejects backdated post; authorized export.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Canonical financial behavior; V4 Blueprint Target Tables, Function Reuse Map.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.postgresql.org/docs/current/transaction-iso.html
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/books/n-report; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/reporting/n-report → integration/pi1-s4. Story prerequisites: N-GL;N-OPEN;STRY0020047;N-AP;N-AR;N-INVENTORY;N-PAY;N-OUTBOX.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Reporting consumes Ledger posting events into authorized projections with freshness watermarks; no financial write authority; reconcile to ledger snapshot.
Task-specific evidence for the following parent acceptance (where applicable): Projection replay produces same balances, lag visible, reports reconcile and respect tenant/entity/field controls.

### N-REPORT-T04 — Run the positive, boundary and denied scenarios for Financial statements and close workbench: Financial statements and c

**Implementation instructions.** OUTCOME: Run the positive, boundary and denied scenarios for Financial statements and close workbench: Financial statements and close workbench
STORY: Financial statements and close workbench
SCOPE: Generate trial balance, GL, P&L, balance sheet and cash flow from posted ledger; reconcile AR/AP, payroll, bank and fixed assets; accruals, depreciation, close/reopen with approvals.
TASK INSTRUCTIONS: Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run.

DEPENDENCIES: N-GL;N-AR;N-AP;N-PAY
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Debit=credit; P&L agrees with ledger; balance sheet balances; cash flow reconciles; closed period rejects backdated post; authorized export.
PLANNED PREDECESSOR: N-REPORT-T03

REVISED STORY GATES: N-GL;N-OPEN;STRY0020047;N-AP;N-AR;N-INVENTORY;N-PAY
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.postgresql.org/docs/current/transaction-iso.html
https://supabase.com/docs/guides/database/postgres/testing-row-level-security
https://playwright.dev/docs/intro

V4.1 TASK UPDATE — Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Reporting consumes Ledger posting events into authorized projections with freshness watermarks; no financial write authority; reconcile to ledger snapshot.

**Done when.** Evidence for Run the positive, boundary and denied scenarios for Financial statements and close workbench: Financial statements and close workbench; applicable cases: Debit=credit; P&L agrees with ledger; balance sheet balances; cash flow reconciles; closed period rejects backdated post; authorized export.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Projection replay produces same balances, lag visible, reports reconcile and respect tenant/entity/field controls.

**Reading and expected knowledge.** Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Reporting. Reporting consumes Ledger posting events into authorized projections with freshness watermarks; no financial write authority; reconcile to ledger snapshot.

**Claude prompt.** Claude Code — N-REPORT-T04 / Run the positive, boundary and denied scenarios for Financial statements and close workbench: Financial statements and close workbench. Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run. Use this scope: Generate trial balance, GL, P&L, balance sheet and cash flow from posted ledger; reconcile AR/AP, payroll, bank and fixed assets; accruals, depreciation, close/reopen with approvals. For this task, demonstrate: Debit=credit; P&L agrees with ledger; balance sheet balances; cash flow reconciles; closed period rejects backdated post; authorized export.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Canonical financial behavior; V4 Blueprint Target Tables, Function Reuse Map.; Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.postgresql.org/docs/current/transaction-iso.html
https://supabase.com/docs/guides/database/postgres/testing-row-level-security
https://playwright.dev/docs/intro
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/books/n-report; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/reporting/n-report → integration/pi1-s4. Story prerequisites: N-GL;N-OPEN;STRY0020047;N-AP;N-AR;N-INVENTORY;N-PAY;N-OUTBOX.
Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Reporting consumes Ledger posting events into authorized projections with freshness watermarks; no financial write authority; reconcile to ledger snapshot.
Task-specific evidence for the following parent acceptance (where applicable): Projection replay produces same balances, lag visible, reports reconcile and respect tenant/entity/field controls.

### N-REPORT-T05 — Record evidence, operational handoff and reviewer sign-off for Financial statements and close workbench: Financial state

**Implementation instructions.** OUTCOME: Record evidence, operational handoff and reviewer sign-off for Financial statements and close workbench: Financial statements and close workbench
STORY: Financial statements and close workbench
SCOPE: Generate trial balance, GL, P&L, balance sheet and cash flow from posted ledger; reconcile AR/AP, payroll, bank and fixed assets; accruals, depreciation, close/reopen with approvals.
TASK INSTRUCTIONS: Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers.

DEPENDENCIES: N-GL;N-AR;N-AP;N-PAY
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Debit=credit; P&L agrees with ledger; balance sheet balances; cash flow reconciles; closed period rejects backdated post; authorized export.
PLANNED PREDECESSOR: N-REPORT-T04

REVISED STORY GATES: N-GL;N-OPEN;STRY0020047;N-AP;N-AR;N-INVENTORY;N-PAY
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.postgresql.org/docs/current/transaction-iso.html

V4.1 TASK UPDATE — Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Reporting consumes Ledger posting events into authorized projections with freshness watermarks; no financial write authority; reconcile to ledger snapshot.

**Done when.** Evidence for Record evidence, operational handoff and reviewer sign-off for Financial statements and close workbench: Financial statements and close workbench; applicable cases: Debit=credit; P&L agrees with ledger; balance sheet balances; cash flow reconciles; closed period rejects backdated post; authorized export.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Projection replay produces same balances, lag visible, reports reconcile and respect tenant/entity/field controls.

**Reading and expected knowledge.** Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Reporting. Reporting consumes Ledger posting events into authorized projections with freshness watermarks; no financial write authority; reconcile to ledger snapshot.

**Claude prompt.** Claude Code — N-REPORT-T05 / Record evidence, operational handoff and reviewer sign-off for Financial statements and close workbench: Financial statements and close workbench. Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers. Use this scope: Generate trial balance, GL, P&L, balance sheet and cash flow from posted ledger; reconcile AR/AP, payroll, bank and fixed assets; accruals, depreciation, close/reopen with approvals. For this task, demonstrate: Debit=credit; P&L agrees with ledger; balance sheet balances; cash flow reconciles; closed period rejects backdated post; authorized export.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Canonical financial behavior; V4 Blueprint Target Tables, Function Reuse Map.; Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.postgresql.org/docs/current/transaction-iso.html
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/books/n-report; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/reporting/n-report → integration/pi1-s4. Story prerequisites: N-GL;N-OPEN;STRY0020047;N-AP;N-AR;N-INVENTORY;N-PAY;N-OUTBOX.
Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Reporting consumes Ledger posting events into authorized projections with freshness watermarks; no financial write authority; reconcile to ledger snapshot.
Task-specific evidence for the following parent acceptance (where applicable): Projection replay produces same balances, lag visible, reports reconcile and respect tenant/entity/field controls.
