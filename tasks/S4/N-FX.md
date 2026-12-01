# N-FX — Multi-entity FX and consolidation

| Field | Value |
|---|---|
| Story key (= ServiceNow number = branch suffix = PR title prefix) | `N-FX` — CREATE in ServiceNow first, then record the number |
| Sprint · points | S4 · 8 (1 point = 6 hours) |
| Service · lane | ledger · Ledger |
| Branch → merge target | `feat/s4/ledger/n-fx` → `integration/pi1-s4` |
| Integration gates | G8 |
| Epic · theme | Multi-entity, FX & consolidation · Record to report & intelligence |
| Execution order · wave | 91 · S4.02 |

> ⚠️ 8 points is above the squad's 3-point story limit. Ask your lead which tasks to take first; do not start the whole story as one unit.

## Depends on

| Story | Title | Owner | Sprint | Handling |
|---|---|---|---|---|
| `STRY0010024` | Retrieve and persist authorized FX rates | DTS-DEV-Books | S2 | same squad |
| `N-GL` | Shared accounting engine and posting integrity | DTS-DEV-Books | S2 | same squad |
| `N-REPORT` | Financial statements and close workbench | DTS-DEV-Books | S4 | same squad |

## Description and scope

As a Group controller, I want multi-entity fx and consolidation, so the corresponding Druthion business workflow is reliable and secure.

IMPLEMENTATION: Store transaction and functional currency snapshots, settlement FX, period revaluation, group COA map, translation, intercompany paired events and elimination.

DEPENDENCIES: STRY0010024;N-GL;N-REPORT
THEME: Record to report & intelligence | EPIC: Multi-entity, FX & consolidation | FLOW: 2/4 | SPRINT: 4
TASKS: N-FX-T01 — Inventory exact existing implementation and approve design for Multi-entity FX and consolidation: Multi-entity FX and consolidation
N-FX-T02 — Store transaction and functional currency snapshots, settlement FX, period revaluation, group COA map, translation, intercompany paired events and elimi...
N-FX-T03 — Wire the authorized workflow, operator controls and exception handling for Multi-entity FX and consolidation: Multi-entity FX and consolidation
N-FX-T04 — Run the positive, boundary and denied scenarios for Multi-entity FX and consolidation: Multi-entity FX and consolidation
N-FX-T05 — Record evidence, operational handoff and reviewer sign-off for Multi-entity FX and consolidation: Multi-entity FX and consolidation

GUARDRAILS: Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes.

EXECUTION / HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
BRANCH: feat/s4/books/n-fx → integration/pi1-s4
READ: V4 Blueprint: Country Compliance; Target Columns; Function Contracts.

V4.1 MICROservices — V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger owns effective FX rate use and revaluation posting; Reporting owns group projection/translation and elimination reporting under approved policy.

## Acceptance criteria

USD entity INR bill and reverse scenario reconcile; realized/unrealized FX correct; consolidated USD report eliminates paired entries; unauthorized entity excluded.

V4.1 ACCEPTANCE — Group report reconciles to source entity ledgers; idempotent revaluation; rate version preserved; no cross-entity leakage.

## Handoff / completion boundary

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Ledger. Ledger owns effective FX rate use and revaluation posting; Reporting owns group projection/translation and elimination reporting under approved policy.

## Architecture reference

V4 Blueprint: Country Compliance; Target Columns; Function Contracts.

V4.1 Microservices Interface and Role Privilege Plan, section 7; service ownership, contracts and deployment.

## What to study

R11 — Foreign invoice settlement, FX differences and revaluation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.

## Learning references

https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://www.zoho.com/us/books/help/home/

## Claude implementation prompt

Implement N-FX — Multi-entity FX and consolidation only after dependencies pass. Store transaction and functional currency snapshots, settlement FX, period revaluation, group COA map, translation, intercompany paired events and elimination. Acceptance: USD entity INR bill and reverse scenario reconcile; realized/unrealized FX correct; consolidated USD report eliminates paired entries; unauthorized entity excluded. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return implementation plan, exact existing/new objects, UI states where relevant, seed changes, test evidence and blockers.
Use updated dependency gate: STRY0010024;N-GL;N-REPORT. Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Read V4 Blueprint: Country Compliance; Target Columns; Function Contracts. and https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://www.zoho.com/us/books/help/home/. Return source-based notes, exact contracts, negative cases and PR evidence.

V4.1 OVERRIDES EARLIER ARCHITECTURE/BRANCH/ENVIRONMENT INSTRUCTIONS.
Branch: feat/s4/ledger/n-fx → integration/pi1-s4
Prerequisites: STRY0010024;N-GL;N-REPORT
V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger owns effective FX rate use and revaluation posting; Reporting owns group projection/translation and elimination reporting under approved policy.
Acceptance: Group report reconciles to source entity ledgers; idempotent revaluation; rate version preserved; no cross-entity leakage.

## Tasks

| Task | Type | Title | Predecessors |
|---|---|---|---|
| `N-FX-T01` | Spike | Inventory exact existing implementation and approve design for Multi-entity FX and consolidation: Multi-entity FX and consolidation | N-GL;N-REPORT;STRY0010024 |
| `N-FX-T02` | Development | Store transaction and functional currency snapshots, settlement FX, period revaluation, group COA map, translation, intercompany paired events and elimi... | N-FX-T01 |
| `N-FX-T03` | Development | Wire the authorized workflow, operator controls and exception handling for Multi-entity FX and consolidation: Multi-entity FX and consolidation | N-FX-T02 |
| `N-FX-T04` | Test | Run the positive, boundary and denied scenarios for Multi-entity FX and consolidation: Multi-entity FX and consolidation | N-FX-T03 |
| `N-FX-T05` | Documentation | Record evidence, operational handoff and reviewer sign-off for Multi-entity FX and consolidation: Multi-entity FX and consolidation | N-FX-T04 |

### N-FX-T01 — Inventory exact existing implementation and approve design for Multi-entity FX and consolidation: Multi-entity FX and co

**Implementation instructions.** OUTCOME: Inventory exact existing implementation and approve design for Multi-entity FX and consolidation: Multi-entity FX and consolidation
STORY: Multi-entity FX and consolidation
SCOPE: Store transaction and functional currency snapshots, settlement FX, period revaluation, group COA map, translation, intercompany paired events and elimination.
TASK INSTRUCTIONS: Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code.

DEPENDENCIES: STRY0010024;N-GL;N-REPORT
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: USD entity INR bill and reverse scenario reconcile; realized/unrealized FX correct; consolidated USD report eliminates paired entries; unauthorized entity excluded.
PLANNED PREDECESSOR: STRY0010024;N-GL;N-REPORT

REVISED STORY GATES: STRY0010024;N-GL;N-REPORT
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R11 — Foreign invoice settlement, FX differences and revaluation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
REFERENCE URLS:
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://www.zoho.com/us/books/help/home/

V4.1 TASK UPDATE — Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger owns effective FX rate use and revaluation posting; Reporting owns group projection/translation and elimination reporting under approved policy.

**Done when.** Evidence for Inventory exact existing implementation and approve design for Multi-entity FX and consolidation: Multi-entity FX and consolidation; applicable cases: USD entity INR bill and reverse scenario reconcile; realized/unrealized FX correct; consolidated USD report eliminates paired entries; unauthorized entity excluded.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Group report reconciles to source entity ledgers; idempotent revaluation; rate version preserved; no cross-entity leakage.

**Reading and expected knowledge.** Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R11 — Foreign invoice settlement, FX differences and revaluation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Ledger. Ledger owns effective FX rate use and revaluation posting; Reporting owns group projection/translation and elimination reporting under approved policy.

**Claude prompt.** Claude Code — N-FX-T01 / Inventory exact existing implementation and approve design for Multi-entity FX and consolidation: Multi-entity FX and consolidation. Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code. Use this scope: Store transaction and functional currency snapshots, settlement FX, period revaluation, group COA map, translation, intercompany paired events and elimination. For this task, demonstrate: USD entity INR bill and reverse scenario reconcile; realized/unrealized FX correct; consolidated USD report eliminates paired entries; unauthorized entity excluded.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Blueprint: Country Compliance; Target Columns; Function Contracts.; Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R11 — Foreign invoice settlement, FX differences and revaluation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://www.zoho.com/us/books/help/home/
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/books/n-fx; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/ledger/n-fx → integration/pi1-s4. Story prerequisites: STRY0010024;N-GL;N-REPORT.
Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger owns effective FX rate use and revaluation posting; Reporting owns group projection/translation and elimination reporting under approved policy.
Task-specific evidence for the following parent acceptance (where applicable): Group report reconciles to source entity ledgers; idempotent revaluation; rate version preserved; no cross-entity leakage.

### N-FX-T02 — Store transaction and functional currency snapshots, settlement FX, period revaluation, group COA map, translation, inte

**Implementation instructions.** OUTCOME: Store transaction and functional currency snapshots, settlement FX, period revaluation, group COA map, translation, intercompany paired events and elimination: Multi-entity FX and consolidation
STORY: Multi-entity FX and consolidation
SCOPE: Store transaction and functional currency snapshots, settlement FX, period revaluation, group COA map, translation, intercompany paired events and elimination.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: STRY0010024;N-GL;N-REPORT
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: USD entity INR bill and reverse scenario reconcile; realized/unrealized FX correct; consolidated USD report eliminates paired entries; unauthorized entity excluded.
PLANNED PREDECESSOR: N-FX-T01

REVISED STORY GATES: STRY0010024;N-GL;N-REPORT
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R11 — Foreign invoice settlement, FX differences and revaluation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
REFERENCE URLS:
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://www.zoho.com/us/books/help/home/

V4.1 TASK UPDATE — Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger owns effective FX rate use and revaluation posting; Reporting owns group projection/translation and elimination reporting under approved policy.

**Done when.** Evidence for Store transaction and functional currency snapshots, settlement FX, period revaluation, group COA map, translation, intercompany paired events and elimination: Multi-entity FX and consolidation; applicable cases: USD entity INR bill and reverse scenario reconcile; realized/unrealized FX correct; consolidated USD report eliminates paired entries; unauthorized entity excluded.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Group report reconciles to source entity ledgers; idempotent revaluation; rate version preserved; no cross-entity leakage.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R11 — Foreign invoice settlement, FX differences and revaluation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Ledger. Ledger owns effective FX rate use and revaluation posting; Reporting owns group projection/translation and elimination reporting under approved policy.

**Claude prompt.** Claude Code — N-FX-T02 / Store transaction and functional currency snapshots, settlement FX, period revaluation, group COA map, translation, intercompany paired events and elimination: Multi-entity FX and consolidation. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Store transaction and functional currency snapshots, settlement FX, period revaluation, group COA map, translation, intercompany paired events and elimination. For this task, demonstrate: USD entity INR bill and reverse scenario reconcile; realized/unrealized FX correct; consolidated USD report eliminates paired entries; unauthorized entity excluded.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Blueprint: Country Compliance; Target Columns; Function Contracts.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R11 — Foreign invoice settlement, FX differences and revaluation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://www.zoho.com/us/books/help/home/
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/books/n-fx; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/ledger/n-fx → integration/pi1-s4. Story prerequisites: STRY0010024;N-GL;N-REPORT.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger owns effective FX rate use and revaluation posting; Reporting owns group projection/translation and elimination reporting under approved policy.
Task-specific evidence for the following parent acceptance (where applicable): Group report reconciles to source entity ledgers; idempotent revaluation; rate version preserved; no cross-entity leakage.

### N-FX-T03 — Wire the authorized workflow, operator controls and exception handling for Multi-entity FX and consolidation: Multi-enti

**Implementation instructions.** OUTCOME: Wire the authorized workflow, operator controls and exception handling for Multi-entity FX and consolidation: Multi-entity FX and consolidation
STORY: Multi-entity FX and consolidation
SCOPE: Store transaction and functional currency snapshots, settlement FX, period revaluation, group COA map, translation, intercompany paired events and elimination.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: STRY0010024;N-GL;N-REPORT
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: USD entity INR bill and reverse scenario reconcile; realized/unrealized FX correct; consolidated USD report eliminates paired entries; unauthorized entity excluded.
PLANNED PREDECESSOR: N-FX-T02

REVISED STORY GATES: STRY0010024;N-GL;N-REPORT
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R11 — Foreign invoice settlement, FX differences and revaluation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
REFERENCE URLS:
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://www.zoho.com/us/books/help/home/

V4.1 TASK UPDATE — Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger owns effective FX rate use and revaluation posting; Reporting owns group projection/translation and elimination reporting under approved policy.

**Done when.** Evidence for Wire the authorized workflow, operator controls and exception handling for Multi-entity FX and consolidation: Multi-entity FX and consolidation; applicable cases: USD entity INR bill and reverse scenario reconcile; realized/unrealized FX correct; consolidated USD report eliminates paired entries; unauthorized entity excluded.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Group report reconciles to source entity ledgers; idempotent revaluation; rate version preserved; no cross-entity leakage.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R11 — Foreign invoice settlement, FX differences and revaluation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Ledger. Ledger owns effective FX rate use and revaluation posting; Reporting owns group projection/translation and elimination reporting under approved policy.

**Claude prompt.** Claude Code — N-FX-T03 / Wire the authorized workflow, operator controls and exception handling for Multi-entity FX and consolidation: Multi-entity FX and consolidation. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Store transaction and functional currency snapshots, settlement FX, period revaluation, group COA map, translation, intercompany paired events and elimination. For this task, demonstrate: USD entity INR bill and reverse scenario reconcile; realized/unrealized FX correct; consolidated USD report eliminates paired entries; unauthorized entity excluded.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Blueprint: Country Compliance; Target Columns; Function Contracts.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R11 — Foreign invoice settlement, FX differences and revaluation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://www.zoho.com/us/books/help/home/
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/books/n-fx; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/ledger/n-fx → integration/pi1-s4. Story prerequisites: STRY0010024;N-GL;N-REPORT.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger owns effective FX rate use and revaluation posting; Reporting owns group projection/translation and elimination reporting under approved policy.
Task-specific evidence for the following parent acceptance (where applicable): Group report reconciles to source entity ledgers; idempotent revaluation; rate version preserved; no cross-entity leakage.

### N-FX-T04 — Run the positive, boundary and denied scenarios for Multi-entity FX and consolidation: Multi-entity FX and consolidation

**Implementation instructions.** OUTCOME: Run the positive, boundary and denied scenarios for Multi-entity FX and consolidation: Multi-entity FX and consolidation
STORY: Multi-entity FX and consolidation
SCOPE: Store transaction and functional currency snapshots, settlement FX, period revaluation, group COA map, translation, intercompany paired events and elimination.
TASK INSTRUCTIONS: Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run.

DEPENDENCIES: STRY0010024;N-GL;N-REPORT
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: USD entity INR bill and reverse scenario reconcile; realized/unrealized FX correct; consolidated USD report eliminates paired entries; unauthorized entity excluded.
PLANNED PREDECESSOR: N-FX-T03

REVISED STORY GATES: STRY0010024;N-GL;N-REPORT
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R11 — Foreign invoice settlement, FX differences and revaluation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.
REFERENCE URLS:
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://www.zoho.com/us/books/help/home/
https://supabase.com/docs/guides/database/postgres/testing-row-level-security
https://playwright.dev/docs/intro

V4.1 TASK UPDATE — Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger owns effective FX rate use and revaluation posting; Reporting owns group projection/translation and elimination reporting under approved policy.

**Done when.** Evidence for Run the positive, boundary and denied scenarios for Multi-entity FX and consolidation: Multi-entity FX and consolidation; applicable cases: USD entity INR bill and reverse scenario reconcile; realized/unrealized FX correct; consolidated USD report eliminates paired entries; unauthorized entity excluded.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Group report reconciles to source entity ledgers; idempotent revaluation; rate version preserved; no cross-entity leakage.

**Reading and expected knowledge.** Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R11 — Foreign invoice settlement, FX differences and revaluation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Ledger. Ledger owns effective FX rate use and revaluation posting; Reporting owns group projection/translation and elimination reporting under approved policy.

**Claude prompt.** Claude Code — N-FX-T04 / Run the positive, boundary and denied scenarios for Multi-entity FX and consolidation: Multi-entity FX and consolidation. Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run. Use this scope: Store transaction and functional currency snapshots, settlement FX, period revaluation, group COA map, translation, intercompany paired events and elimination. For this task, demonstrate: USD entity INR bill and reverse scenario reconcile; realized/unrealized FX correct; consolidated USD report eliminates paired entries; unauthorized entity excluded.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Blueprint: Country Compliance; Target Columns; Function Contracts.; Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R11 — Foreign invoice settlement, FX differences and revaluation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://www.zoho.com/us/books/help/home/
https://supabase.com/docs/guides/database/postgres/testing-row-level-security
https://playwright.dev/docs/intro
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/books/n-fx; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/ledger/n-fx → integration/pi1-s4. Story prerequisites: STRY0010024;N-GL;N-REPORT.
Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger owns effective FX rate use and revaluation posting; Reporting owns group projection/translation and elimination reporting under approved policy.
Task-specific evidence for the following parent acceptance (where applicable): Group report reconciles to source entity ledgers; idempotent revaluation; rate version preserved; no cross-entity leakage.

### N-FX-T05 — Record evidence, operational handoff and reviewer sign-off for Multi-entity FX and consolidation: Multi-entity FX and co

**Implementation instructions.** OUTCOME: Record evidence, operational handoff and reviewer sign-off for Multi-entity FX and consolidation: Multi-entity FX and consolidation
STORY: Multi-entity FX and consolidation
SCOPE: Store transaction and functional currency snapshots, settlement FX, period revaluation, group COA map, translation, intercompany paired events and elimination.
TASK INSTRUCTIONS: Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers.

DEPENDENCIES: STRY0010024;N-GL;N-REPORT
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: USD entity INR bill and reverse scenario reconcile; realized/unrealized FX correct; consolidated USD report eliminates paired entries; unauthorized entity excluded.
PLANNED PREDECESSOR: N-FX-T04

REVISED STORY GATES: STRY0010024;N-GL;N-REPORT
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R11 — Foreign invoice settlement, FX differences and revaluation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
REFERENCE URLS:
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://www.zoho.com/us/books/help/home/

V4.1 TASK UPDATE — Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger owns effective FX rate use and revaluation posting; Reporting owns group projection/translation and elimination reporting under approved policy.

**Done when.** Evidence for Record evidence, operational handoff and reviewer sign-off for Multi-entity FX and consolidation: Multi-entity FX and consolidation; applicable cases: USD entity INR bill and reverse scenario reconcile; realized/unrealized FX correct; consolidated USD report eliminates paired entries; unauthorized entity excluded.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Group report reconciles to source entity ledgers; idempotent revaluation; rate version preserved; no cross-entity leakage.

**Reading and expected knowledge.** Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R11 — Foreign invoice settlement, FX differences and revaluation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Ledger. Ledger owns effective FX rate use and revaluation posting; Reporting owns group projection/translation and elimination reporting under approved policy.

**Claude prompt.** Claude Code — N-FX-T05 / Record evidence, operational handoff and reviewer sign-off for Multi-entity FX and consolidation: Multi-entity FX and consolidation. Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers. Use this scope: Store transaction and functional currency snapshots, settlement FX, period revaluation, group COA map, translation, intercompany paired events and elimination. For this task, demonstrate: USD entity INR bill and reverse scenario reconcile; realized/unrealized FX correct; consolidated USD report eliminates paired entries; unauthorized entity excluded.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Blueprint: Country Compliance; Target Columns; Function Contracts.; Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R11 — Foreign invoice settlement, FX differences and revaluation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://www.zoho.com/us/books/help/home/
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/books/n-fx; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/ledger/n-fx → integration/pi1-s4. Story prerequisites: STRY0010024;N-GL;N-REPORT.
Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger owns effective FX rate use and revaluation posting; Reporting owns group projection/translation and elimination reporting under approved policy.
Task-specific evidence for the following parent acceptance (where applicable): Group report reconciles to source entity ledgers; idempotent revaluation; rate version preserved; no cross-entity leakage.
