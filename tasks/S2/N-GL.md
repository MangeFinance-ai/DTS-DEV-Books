# N-GL — Shared accounting engine and posting integrity

| Field | Value |
|---|---|
| Story key (= ServiceNow number = branch suffix = PR title prefix) | `N-GL` — CREATE in ServiceNow first, then record the number |
| Sprint · points | S2 · 8 (1 point = 6 hours) |
| Service · lane | ledger · Ledger |
| Branch → merge target | `feat/s2/ledger/n-gl` → `integration/pi1-s2` |
| Integration gates | G2;G6 |
| Epic · theme | Accounting engine, period close & financial reports · Record to report & intelligence |
| Execution order · wave | 62 · S2.06 |

> ⚠️ 8 points is above the squad's 3-point story limit. Ask your lead which tasks to take first; do not start the whole story as one unit.

## Depends on

| Story | Title | Owner | Sprint | Handling |
|---|---|---|---|---|
| `STRY0010022` | Accounting enablement: AR/AP to GL | DTS-DEV-Books | S1 | same squad |
| `N-SCOPE` | Assignment-bound entity scope and policy resolver | DTS-DEV-Platform | S1 | ↗ other squad: use its contract/mock |
| `STRY0020086-S2` | Registry-driven access management UI and ACLs — Sprint 2 integration & evidence | DTS-DEV-Platform | S2 | ↗ other squad: use its contract/mock |
| `N-SEED` | COA, accounting books, calendars and seed packs | DTS-DEV-Platform | S2 | ↗ other squad: use its contract/mock |
| `N-CICD` | Automated environment promotion pipeline | Core (master repo) | S2 | ↗ other squad: use its contract/mock |

## Description and scope

As a Controller, I want shared accounting engine and posting integrity, so the corresponding Druthion business workflow is reliable and secure.

IMPLEMENTATION: Inspect mfin journal_entry and current posting functions; resolve effective rules; decimal debit/credit, source event idempotency, entity/book/period checks, immutable posted records and reversals.

DEPENDENCIES: STRY0010022;N-SCOPE;STRY0020086-S2;N-SEED
THEME: Record to report & intelligence | EPIC: Accounting engine, period close & financial reports | FLOW: 2/4 | SPRINT: 2
TASKS: N-GL-T01 — Inventory exact existing implementation and approve design for Shared accounting engine and posting integrity: Shared accounting engine and posting inte...
N-GL-T02 — Inspect mfin journal_entry and current posting functions: Shared accounting engine and posting integrity
N-GL-T03 — resolve effective rules; decimal debit/credit, source event idempotency, entity/book/period checks, immutable posted records and reversals: Shared accou...
N-GL-T04 — Run the positive, boundary and denied scenarios for Shared accounting engine and posting integrity: Shared accounting engine and posting integrity
N-GL-T05 — Record evidence, operational handoff and reviewer sign-off for Shared accounting engine and posting integrity: Shared accounting engine and posting inte...

GUARDRAILS: Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes.

EXECUTION / HANDOFF: Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
BRANCH: feat/s2/books/n-gl → integration/pi1-s2
READ: V4 Functional Specification: Canonical financial behavior; V4 Blueprint Target Tables, Function Reuse Map.

V4.1 MICROservices — V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger is sole writer of posted journals, period state and balances. Books/Payroll/Industry send immutable source accounting events; atomic balanced posting with unique source/version; reversal rather than delete.

## Acceptance criteria

AR/AP/payroll example journals balance; duplicate event posts once; wrong entity and closed period denied; reversal trace links original.
Integration / scope acceptance: Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.

V4.1 ACCEPTANCE — Replay/concurrent submissions produce one balanced posting; closed period denied; rollback of failed post is atomic; no client or other service can write GL.

## Handoff / completion boundary

Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
V4.1 owner: Ledger. Ledger is sole writer of posted journals, period state and balances. Books/Payroll/Industry send immutable source accounting events; atomic balanced posting with unique source/version; reversal rather than delete.

## Architecture reference

V4 Functional Specification: Canonical financial behavior; V4 Blueprint Target Tables, Function Reuse Map.

V4.1 Microservices Interface and Role Privilege Plan, section 7; service ownership, contracts and deployment.

## What to study

R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.

R49 — Atomic outbox, duplicate delivery and idempotent consumers; test crashes and retries.

## Learning references

https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.postgresql.org/docs/current/transaction-iso.html

R49 — https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html

## Claude implementation prompt

Implement N-GL — Shared accounting engine and posting integrity only after dependencies pass. Inspect mfin journal_entry and current posting functions; resolve effective rules; decimal debit/credit, source event idempotency, entity/book/period checks, immutable posted records and reversals. Acceptance: AR/AP/payroll example journals balance; duplicate event posts once; wrong entity and closed period denied; reversal trace links original. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return implementation plan, exact existing/new objects, UI states where relevant, seed changes, test evidence and blockers.
Use updated dependency gate: STRY0010022;N-SCOPE;STRY0020086-S2;N-SEED. Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
Read V4 Functional Specification: Canonical financial behavior; V4 Blueprint Target Tables, Function Reuse Map. and https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.postgresql.org/docs/current/transaction-iso.html. Return source-based notes, exact contracts, negative cases and PR evidence.

V4.1 OVERRIDES EARLIER ARCHITECTURE/BRANCH/ENVIRONMENT INSTRUCTIONS.
Branch: feat/s2/ledger/n-gl → integration/pi1-s2
Prerequisites: STRY0010022;N-SCOPE;STRY0020086-S2;N-SEED;N-CICD
V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger is sole writer of posted journals, period state and balances. Books/Payroll/Industry send immutable source accounting events; atomic balanced posting with unique source/version; reversal rather than delete.
Acceptance: Replay/concurrent submissions produce one balanced posting; closed period denied; rollback of failed post is atomic; no client or other service can write GL.

## Tasks

| Task | Type | Title | Predecessors |
|---|---|---|---|
| `N-GL-T01` | Spike | Inventory exact existing implementation and approve design for Shared accounting engine and posting integrity: Shared accounting engine and posting inte... | N-SCOPE;N-SEED;STRY0010022;STRY0020086-S2 |
| `N-GL-T02` | Development | Inspect mfin journal_entry and current posting functions: Shared accounting engine and posting integrity | N-GL-T01 |
| `N-GL-T03` | Development | resolve effective rules; decimal debit/credit, source event idempotency, entity/book/period checks, immutable posted records and reversals: Shared accou... | N-GL-T02 |
| `N-GL-T04` | Test | Run the positive, boundary and denied scenarios for Shared accounting engine and posting integrity: Shared accounting engine and posting integrity | N-GL-T03 |
| `N-GL-T05` | Documentation | Record evidence, operational handoff and reviewer sign-off for Shared accounting engine and posting integrity: Shared accounting engine and posting inte... | N-GL-T04 |

### N-GL-T01 — Inventory exact existing implementation and approve design for Shared accounting engine and posting integrity: Shared ac

**Implementation instructions.** OUTCOME: Inventory exact existing implementation and approve design for Shared accounting engine and posting integrity: Shared accounting engine and posting integrity
STORY: Shared accounting engine and posting integrity
SCOPE: Inspect mfin journal_entry and current posting functions; resolve effective rules; decimal debit/credit, source event idempotency, entity/book/period checks, immutable posted records and reversals.
TASK INSTRUCTIONS: Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code.

DEPENDENCIES: N-SEED;N-SCOPE
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: AR/AP/payroll example journals balance; duplicate event posts once; wrong entity and closed period denied; reversal trace links original.
PLANNED PREDECESSOR: N-SEED;N-SCOPE

REVISED STORY GATES: STRY0010022;N-SCOPE;STRY0020086-S2;N-SEED
HANDOFF: Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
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
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger is sole writer of posted journals, period state and balances. Books/Payroll/Industry send immutable source accounting events; atomic balanced posting with unique source/version; reversal rather than delete.

**Done when.** Evidence for Inventory exact existing implementation and approve design for Shared accounting engine and posting integrity: Shared accounting engine and posting integrity; applicable cases: AR/AP/payroll example journals balance; duplicate event posts once; wrong entity and closed period denied; reversal trace links original.
Apply story integration scope: Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Replay/concurrent submissions produce one balanced posting; closed period denied; rollback of failed post is atomic; no client or other service can write GL.

**Reading and expected knowledge.** Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.

R49 — Atomic outbox, duplicate delivery and idempotent consumers; test crashes and retries.

**Cross-module handoff.** Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.

Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
V4.1 owner: Ledger. Ledger is sole writer of posted journals, period state and balances. Books/Payroll/Industry send immutable source accounting events; atomic balanced posting with unique source/version; reversal rather than delete.

**Claude prompt.** Claude Code — N-GL-T01 / Inventory exact existing implementation and approve design for Shared accounting engine and posting integrity: Shared accounting engine and posting integrity. Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code. Use this scope: Inspect mfin journal_entry and current posting functions; resolve effective rules; decimal debit/credit, source event idempotency, entity/book/period checks, immutable posted records and reversals. For this task, demonstrate: AR/AP/payroll example journals balance; duplicate event posts once; wrong entity and closed period denied; reversal trace links original.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Canonical financial behavior; V4 Blueprint Target Tables, Function Reuse Map.; Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.postgresql.org/docs/current/transaction-iso.html
Respect updated story dependencies and handoff: Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
Branch feat/s2/books/n-gl; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/ledger/n-gl → integration/pi1-s2. Story prerequisites: STRY0010022;N-SCOPE;STRY0020086-S2;N-SEED;N-CICD.
Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger is sole writer of posted journals, period state and balances. Books/Payroll/Industry send immutable source accounting events; atomic balanced posting with unique source/version; reversal rather than delete.
Task-specific evidence for the following parent acceptance (where applicable): Replay/concurrent submissions produce one balanced posting; closed period denied; rollback of failed post is atomic; no client or other service can write GL.

### N-GL-T02 — Inspect mfin journal_entry and current posting functions: Shared accounting engine and posting integrity

**Implementation instructions.** OUTCOME: Inspect mfin journal_entry and current posting functions: Shared accounting engine and posting integrity
STORY: Shared accounting engine and posting integrity
SCOPE: Inspect mfin journal_entry and current posting functions; resolve effective rules; decimal debit/credit, source event idempotency, entity/book/period checks, immutable posted records and reversals.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: N-SEED;N-SCOPE
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: AR/AP/payroll example journals balance; duplicate event posts once; wrong entity and closed period denied; reversal trace links original.
PLANNED PREDECESSOR: N-GL-T01

REVISED STORY GATES: STRY0010022;N-SCOPE;STRY0020086-S2;N-SEED
HANDOFF: Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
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
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger is sole writer of posted journals, period state and balances. Books/Payroll/Industry send immutable source accounting events; atomic balanced posting with unique source/version; reversal rather than delete.

**Done when.** Evidence for Inspect mfin journal_entry and current posting functions: Shared accounting engine and posting integrity; applicable cases: AR/AP/payroll example journals balance; duplicate event posts once; wrong entity and closed period denied; reversal trace links original.
Apply story integration scope: Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Replay/concurrent submissions produce one balanced posting; closed period denied; rollback of failed post is atomic; no client or other service can write GL.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.

R49 — Atomic outbox, duplicate delivery and idempotent consumers; test crashes and retries.

**Cross-module handoff.** Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.

Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
V4.1 owner: Ledger. Ledger is sole writer of posted journals, period state and balances. Books/Payroll/Industry send immutable source accounting events; atomic balanced posting with unique source/version; reversal rather than delete.

**Claude prompt.** Claude Code — N-GL-T02 / Inspect mfin journal_entry and current posting functions: Shared accounting engine and posting integrity. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Inspect mfin journal_entry and current posting functions; resolve effective rules; decimal debit/credit, source event idempotency, entity/book/period checks, immutable posted records and reversals. For this task, demonstrate: AR/AP/payroll example journals balance; duplicate event posts once; wrong entity and closed period denied; reversal trace links original.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Canonical financial behavior; V4 Blueprint Target Tables, Function Reuse Map.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.postgresql.org/docs/current/transaction-iso.html
Respect updated story dependencies and handoff: Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
Branch feat/s2/books/n-gl; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/ledger/n-gl → integration/pi1-s2. Story prerequisites: STRY0010022;N-SCOPE;STRY0020086-S2;N-SEED;N-CICD.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger is sole writer of posted journals, period state and balances. Books/Payroll/Industry send immutable source accounting events; atomic balanced posting with unique source/version; reversal rather than delete.
Task-specific evidence for the following parent acceptance (where applicable): Replay/concurrent submissions produce one balanced posting; closed period denied; rollback of failed post is atomic; no client or other service can write GL.

### N-GL-T03 — resolve effective rules; decimal debit/credit, source event idempotency, entity/book/period checks, immutable posted rec

**Implementation instructions.** OUTCOME: resolve effective rules; decimal debit/credit, source event idempotency, entity/book/period checks, immutable posted records and reversals: Shared accounting engine and posting integrity
STORY: Shared accounting engine and posting integrity
SCOPE: Inspect mfin journal_entry and current posting functions; resolve effective rules; decimal debit/credit, source event idempotency, entity/book/period checks, immutable posted records and reversals.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: N-SEED;N-SCOPE
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: AR/AP/payroll example journals balance; duplicate event posts once; wrong entity and closed period denied; reversal trace links original.
PLANNED PREDECESSOR: N-GL-T02

REVISED STORY GATES: STRY0010022;N-SCOPE;STRY0020086-S2;N-SEED
HANDOFF: Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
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
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger is sole writer of posted journals, period state and balances. Books/Payroll/Industry send immutable source accounting events; atomic balanced posting with unique source/version; reversal rather than delete.

**Done when.** Evidence for resolve effective rules; decimal debit/credit, source event idempotency, entity/book/period checks, immutable posted records and reversals: Shared accounting engine and posting integrity; applicable cases: AR/AP/payroll example journals balance; duplicate event posts once; wrong entity and closed period denied; reversal trace links original.
Apply story integration scope: Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Replay/concurrent submissions produce one balanced posting; closed period denied; rollback of failed post is atomic; no client or other service can write GL.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.

R49 — Atomic outbox, duplicate delivery and idempotent consumers; test crashes and retries.

**Cross-module handoff.** Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.

Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
V4.1 owner: Ledger. Ledger is sole writer of posted journals, period state and balances. Books/Payroll/Industry send immutable source accounting events; atomic balanced posting with unique source/version; reversal rather than delete.

**Claude prompt.** Claude Code — N-GL-T03 / resolve effective rules; decimal debit/credit, source event idempotency, entity/book/period checks, immutable posted records and reversals: Shared accounting engine and posting integrity. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Inspect mfin journal_entry and current posting functions; resolve effective rules; decimal debit/credit, source event idempotency, entity/book/period checks, immutable posted records and reversals. For this task, demonstrate: AR/AP/payroll example journals balance; duplicate event posts once; wrong entity and closed period denied; reversal trace links original.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Canonical financial behavior; V4 Blueprint Target Tables, Function Reuse Map.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.postgresql.org/docs/current/transaction-iso.html
Respect updated story dependencies and handoff: Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
Branch feat/s2/books/n-gl; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/ledger/n-gl → integration/pi1-s2. Story prerequisites: STRY0010022;N-SCOPE;STRY0020086-S2;N-SEED;N-CICD.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger is sole writer of posted journals, period state and balances. Books/Payroll/Industry send immutable source accounting events; atomic balanced posting with unique source/version; reversal rather than delete.
Task-specific evidence for the following parent acceptance (where applicable): Replay/concurrent submissions produce one balanced posting; closed period denied; rollback of failed post is atomic; no client or other service can write GL.

### N-GL-T04 — Run the positive, boundary and denied scenarios for Shared accounting engine and posting integrity: Shared accounting en

**Implementation instructions.** OUTCOME: Run the positive, boundary and denied scenarios for Shared accounting engine and posting integrity: Shared accounting engine and posting integrity
STORY: Shared accounting engine and posting integrity
SCOPE: Inspect mfin journal_entry and current posting functions; resolve effective rules; decimal debit/credit, source event idempotency, entity/book/period checks, immutable posted records and reversals.
TASK INSTRUCTIONS: Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run.

DEPENDENCIES: N-SEED;N-SCOPE
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: AR/AP/payroll example journals balance; duplicate event posts once; wrong entity and closed period denied; reversal trace links original.
PLANNED PREDECESSOR: N-GL-T03

REVISED STORY GATES: STRY0010022;N-SCOPE;STRY0020086-S2;N-SEED
HANDOFF: Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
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
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger is sole writer of posted journals, period state and balances. Books/Payroll/Industry send immutable source accounting events; atomic balanced posting with unique source/version; reversal rather than delete.

**Done when.** Evidence for Run the positive, boundary and denied scenarios for Shared accounting engine and posting integrity: Shared accounting engine and posting integrity; applicable cases: AR/AP/payroll example journals balance; duplicate event posts once; wrong entity and closed period denied; reversal trace links original.
Apply story integration scope: Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Replay/concurrent submissions produce one balanced posting; closed period denied; rollback of failed post is atomic; no client or other service can write GL.

**Reading and expected knowledge.** Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.

R49 — Atomic outbox, duplicate delivery and idempotent consumers; test crashes and retries.

**Cross-module handoff.** Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.

Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
V4.1 owner: Ledger. Ledger is sole writer of posted journals, period state and balances. Books/Payroll/Industry send immutable source accounting events; atomic balanced posting with unique source/version; reversal rather than delete.

**Claude prompt.** Claude Code — N-GL-T04 / Run the positive, boundary and denied scenarios for Shared accounting engine and posting integrity: Shared accounting engine and posting integrity. Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run. Use this scope: Inspect mfin journal_entry and current posting functions; resolve effective rules; decimal debit/credit, source event idempotency, entity/book/period checks, immutable posted records and reversals. For this task, demonstrate: AR/AP/payroll example journals balance; duplicate event posts once; wrong entity and closed period denied; reversal trace links original.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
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
Respect updated story dependencies and handoff: Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
Branch feat/s2/books/n-gl; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/ledger/n-gl → integration/pi1-s2. Story prerequisites: STRY0010022;N-SCOPE;STRY0020086-S2;N-SEED;N-CICD.
Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger is sole writer of posted journals, period state and balances. Books/Payroll/Industry send immutable source accounting events; atomic balanced posting with unique source/version; reversal rather than delete.
Task-specific evidence for the following parent acceptance (where applicable): Replay/concurrent submissions produce one balanced posting; closed period denied; rollback of failed post is atomic; no client or other service can write GL.

### N-GL-T05 — Record evidence, operational handoff and reviewer sign-off for Shared accounting engine and posting integrity: Shared ac

**Implementation instructions.** OUTCOME: Record evidence, operational handoff and reviewer sign-off for Shared accounting engine and posting integrity: Shared accounting engine and posting integrity
STORY: Shared accounting engine and posting integrity
SCOPE: Inspect mfin journal_entry and current posting functions; resolve effective rules; decimal debit/credit, source event idempotency, entity/book/period checks, immutable posted records and reversals.
TASK INSTRUCTIONS: Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers.

DEPENDENCIES: N-SEED;N-SCOPE
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: AR/AP/payroll example journals balance; duplicate event posts once; wrong entity and closed period denied; reversal trace links original.
PLANNED PREDECESSOR: N-GL-T04

REVISED STORY GATES: STRY0010022;N-SCOPE;STRY0020086-S2;N-SEED
HANDOFF: Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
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
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger is sole writer of posted journals, period state and balances. Books/Payroll/Industry send immutable source accounting events; atomic balanced posting with unique source/version; reversal rather than delete.

**Done when.** Evidence for Record evidence, operational handoff and reviewer sign-off for Shared accounting engine and posting integrity: Shared accounting engine and posting integrity; applicable cases: AR/AP/payroll example journals balance; duplicate event posts once; wrong entity and closed period denied; reversal trace links original.
Apply story integration scope: Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Replay/concurrent submissions produce one balanced posting; closed period denied; rollback of failed post is atomic; no client or other service can write GL.

**Reading and expected knowledge.** Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.

R49 — Atomic outbox, duplicate delivery and idempotent consumers; test crashes and retries.

**Cross-module handoff.** Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.

Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
V4.1 owner: Ledger. Ledger is sole writer of posted journals, period state and balances. Books/Payroll/Industry send immutable source accounting events; atomic balanced posting with unique source/version; reversal rather than delete.

**Claude prompt.** Claude Code — N-GL-T05 / Record evidence, operational handoff and reviewer sign-off for Shared accounting engine and posting integrity: Shared accounting engine and posting integrity. Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers. Use this scope: Inspect mfin journal_entry and current posting functions; resolve effective rules; decimal debit/credit, source event idempotency, entity/book/period checks, immutable posted records and reversals. For this task, demonstrate: AR/AP/payroll example journals balance; duplicate event posts once; wrong entity and closed period denied; reversal trace links original.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Canonical financial behavior; V4 Blueprint Target Tables, Function Reuse Map.; Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R42 — Concurrency, transaction boundary and retry behavior for ledger/idempotency.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.postgresql.org/docs/current/transaction-iso.html
Respect updated story dependencies and handoff: Canonical ledger service: entity/book/period, source_event_id/idempotency, decimal entries, posting-rule version, balanced journal; AR/AP/payroll/inventory use this contract. No direct mutation of posted journal.
Branch feat/s2/books/n-gl; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/ledger/n-gl → integration/pi1-s2. Story prerequisites: STRY0010022;N-SCOPE;STRY0020086-S2;N-SEED;N-CICD.
Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Ledger. Data boundary: mfin COA, books, periods, journals, FX and balances. Candidate API: /v1/postings; /v1/reversals; /v1/periods.
Specific work: Ledger is sole writer of posted journals, period state and balances. Books/Payroll/Industry send immutable source accounting events; atomic balanced posting with unique source/version; reversal rather than delete.
Task-specific evidence for the following parent acceptance (where applicable): Replay/concurrent submissions produce one balanced posting; closed period denied; rollback of failed post is atomic; no client or other service can write GL.
