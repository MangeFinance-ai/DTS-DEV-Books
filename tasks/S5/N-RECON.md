# N-RECON — Automatic bank reconciliation and exceptions

| Field | Value |
|---|---|
| Story key (= ServiceNow number = branch suffix = PR title prefix) | `N-RECON` — CREATE in ServiceNow first, then record the number |
| Sprint · points | S5 · 8 (1 point = 6 hours) |
| Service · lane | banking · Banking |
| Branch → merge target | `feat/s5/banking/n-recon` → `integration/pi1-s5` |
| Integration gates | G9 |
| Epic · theme | Connected banking, payments & reconciliation · Connect banking & operate |
| Execution order · wave | 98 · S5.03 |

> ⚠️ 8 points is above the squad's 3-point story limit. Ask your lead which tasks to take first; do not start the whole story as one unit.

## Depends on

| Story | Title | Owner | Sprint | Handling |
|---|---|---|---|---|
| `N-AP` | Procure-to-pay and expense lifecycle | DTS-DEV-Books | S2 | same squad |
| `N-AR` | Order-to-cash and customer payment allocation | DTS-DEV-Books | S2 | same squad |
| `N-PAY` | Gross-to-net, payroll approval and ledger posting | DTS-DEV-Payroll | S3 | ↗ other squad: use its contract/mock |
| `N-FX` | Multi-entity FX and consolidation | DTS-DEV-Books | S4 | same squad |
| `N-BANK` | Connected banking adapter and authorized account linking | DTS-DEV-Books | S5 | same squad |
| `N-PAYMENT` | Payment execution and bank detail controls | DTS-DEV-Books | S5 | same squad |

## Description and scope

As a Accountant, I want automatic bank reconciliation and exceptions, so the corresponding Druthion business workflow is reliable and secure.

IMPLEMENTATION: Build exact match and review candidates by account/entity/currency/date/ref; split/partial/multi allocations, fees, transfers, FX, payroll batch, failed payment and unreconcile. Match existing records before creating draft.

DEPENDENCIES: N-AP;N-AR;N-PAY;N-FX;N-BANK;N-PAYMENT
THEME: Connect banking & operate | EPIC: Connected banking, payments & reconciliation | FLOW: 6 | SPRINT: 5
TASKS: N-RECON-T01 — Inventory exact existing implementation and approve design for Automatic bank reconciliation and exceptions: Automatic bank reconciliation and exceptions
N-RECON-T02 — Build exact match and review candidates by account/entity/currency/date/ref: Automatic bank reconciliation and exceptions
N-RECON-T03 — split/partial/multi allocations, fees, transfers, FX, payroll batch, failed payment and unreconcile. Match existing records before creating draft: Autom...
N-RECON-T04 — Run the positive, boundary and denied scenarios for Automatic bank reconciliation and exceptions: Automatic bank reconciliation and exceptions
N-RECON-T05 — Record evidence, operational handoff and reviewer sign-off for Automatic bank reconciliation and exceptions: Automatic bank reconciliation and exceptions

GUARDRAILS: Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes.

EXECUTION / HANDOFF: G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
BRANCH: feat/s5/books/n-recon → integration/pi1-s5
READ: V5 Flow 6; V4 Blueprint Function Contracts and Target Tables; bank reconciliation controls.

V4.1 MICROservices — V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking emits BankTransactionPosted.v1 and ReconciliationConfirmed.v1; Books updates allocation, Ledger posts only authorized adjustment.

## Acceptance criteria

Statement opening+movements=closing; no duplicate posting; wrong currency/entity rejected; ambiguous match requires review; approved undo audited.
Integration / scope acceptance: G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.

V4.1 ACCEPTANCE — Existing receipt matched without duplicate posting; replay/partial failure safe; currency/entity and statement balance reconciled.

## Handoff / completion boundary

G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
V4.1 owner: Banking. Banking emits BankTransactionPosted.v1 and ReconciliationConfirmed.v1; Books updates allocation, Ledger posts only authorized adjustment.

## Architecture reference

V5 Flow 6; V4 Blueprint Function Contracts and Target Tables; bank reconciliation controls.

V4.1 Microservices Interface and Role Privilege Plan, section 7; service ownership, contracts and deployment.

## What to study

R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.

R49 — Atomic outbox, duplicate delivery and idempotent consumers; test crashes and retries.

## Learning references

https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks

R49 — https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html

## Claude implementation prompt

Implement N-RECON — Automatic bank reconciliation and exceptions only after dependencies pass. Build exact match and review candidates by account/entity/currency/date/ref; split/partial/multi allocations, fees, transfers, FX, payroll batch, failed payment and unreconcile. Match existing records before creating draft. Acceptance: Statement opening+movements=closing; no duplicate posting; wrong currency/entity rejected; ambiguous match requires review; approved undo audited. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return implementation plan, exact existing/new objects, UI states where relevant, seed changes, test evidence and blockers.
Use updated dependency gate: N-AP;N-AR;N-PAY;N-FX;N-BANK;N-PAYMENT. G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
Read V5 Flow 6; V4 Blueprint Function Contracts and Target Tables; bank reconciliation controls. and https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks. Return source-based notes, exact contracts, negative cases and PR evidence.

V4.1 OVERRIDES EARLIER ARCHITECTURE/BRANCH/ENVIRONMENT INSTRUCTIONS.
Branch: feat/s5/banking/n-recon → integration/pi1-s5
Prerequisites: N-AP;N-AR;N-PAY;N-FX;N-BANK;N-PAYMENT
V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking emits BankTransactionPosted.v1 and ReconciliationConfirmed.v1; Books updates allocation, Ledger posts only authorized adjustment.
Acceptance: Existing receipt matched without duplicate posting; replay/partial failure safe; currency/entity and statement balance reconciled.

## Tasks

| Task | Type | Title | Predecessors |
|---|---|---|---|
| `N-RECON-T01` | Spike | Inventory exact existing implementation and approve design for Automatic bank reconciliation and exceptions: Automatic bank reconciliation and exceptions | N-AP;N-AR;N-BANK;N-FX;N-PAY;N-PAYMENT |
| `N-RECON-T02` | Development | Build exact match and review candidates by account/entity/currency/date/ref: Automatic bank reconciliation and exceptions | N-RECON-T01 |
| `N-RECON-T03` | Development | split/partial/multi allocations, fees, transfers, FX, payroll batch, failed payment and unreconcile. Match existing records before creating draft: Autom... | N-RECON-T02 |
| `N-RECON-T04` | Test | Run the positive, boundary and denied scenarios for Automatic bank reconciliation and exceptions: Automatic bank reconciliation and exceptions | N-RECON-T03 |
| `N-RECON-T05` | Documentation | Record evidence, operational handoff and reviewer sign-off for Automatic bank reconciliation and exceptions: Automatic bank reconciliation and exceptions | N-RECON-T04 |

### N-RECON-T01 — Inventory exact existing implementation and approve design for Automatic bank reconciliation and exceptions: Automatic b

**Implementation instructions.** OUTCOME: Inventory exact existing implementation and approve design for Automatic bank reconciliation and exceptions: Automatic bank reconciliation and exceptions
STORY: Automatic bank reconciliation and exceptions
SCOPE: Build exact match and review candidates by account/entity/currency/date/ref; split/partial/multi allocations, fees, transfers, FX, payroll batch, failed payment and unreconcile. Match existing records before creating draft.
TASK INSTRUCTIONS: Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code.

DEPENDENCIES: N-BANK;N-AR;N-AP;N-PAY;N-FX
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Statement opening+movements=closing; no duplicate posting; wrong currency/entity rejected; ambiguous match requires review; approved undo audited.
PLANNED PREDECESSOR: N-BANK;N-AR;N-AP;N-PAY;N-FX

REVISED STORY GATES: N-AP;N-AR;N-PAY;N-FX;N-BANK;N-PAYMENT
HANDOFF: G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
LEARNING: Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.
REFERENCE URLS:
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks

V4.1 TASK UPDATE — Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking emits BankTransactionPosted.v1 and ReconciliationConfirmed.v1; Books updates allocation, Ledger posts only authorized adjustment.

**Done when.** Evidence for Inventory exact existing implementation and approve design for Automatic bank reconciliation and exceptions: Automatic bank reconciliation and exceptions; applicable cases: Statement opening+movements=closing; no duplicate posting; wrong currency/entity rejected; ambiguous match requires review; approved undo audited.
Apply story integration scope: G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Existing receipt matched without duplicate posting; replay/partial failure safe; currency/entity and statement balance reconciled.

**Reading and expected knowledge.** Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.

R49 — Atomic outbox, duplicate delivery and idempotent consumers; test crashes and retries.

**Cross-module handoff.** G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.

G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
V4.1 owner: Banking. Banking emits BankTransactionPosted.v1 and ReconciliationConfirmed.v1; Books updates allocation, Ledger posts only authorized adjustment.

**Claude prompt.** Claude Code — N-RECON-T01 / Inventory exact existing implementation and approve design for Automatic bank reconciliation and exceptions: Automatic bank reconciliation and exceptions. Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code. Use this scope: Build exact match and review candidates by account/entity/currency/date/ref; split/partial/multi allocations, fees, transfers, FX, payroll batch, failed payment and unreconcile. Match existing records before creating draft. For this task, demonstrate: Statement opening+movements=closing; no duplicate posting; wrong currency/entity rejected; ambiguous match requires review; approved undo audited.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 6; V4 Blueprint Function Contracts and Target Tables; bank reconciliation controls.; Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks
Respect updated story dependencies and handoff: G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
Branch feat/s5/books/n-recon; merge via PR into integration/pi1-s5.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s5/banking/n-recon → integration/pi1-s5. Story prerequisites: N-AP;N-AR;N-PAY;N-FX;N-BANK;N-PAYMENT.
Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking emits BankTransactionPosted.v1 and ReconciliationConfirmed.v1; Books updates allocation, Ledger posts only authorized adjustment.
Task-specific evidence for the following parent acceptance (where applicable): Existing receipt matched without duplicate posting; replay/partial failure safe; currency/entity and statement balance reconciled.

### N-RECON-T02 — Build exact match and review candidates by account/entity/currency/date/ref: Automatic bank reconciliation and exception

**Implementation instructions.** OUTCOME: Build exact match and review candidates by account/entity/currency/date/ref: Automatic bank reconciliation and exceptions
STORY: Automatic bank reconciliation and exceptions
SCOPE: Build exact match and review candidates by account/entity/currency/date/ref; split/partial/multi allocations, fees, transfers, FX, payroll batch, failed payment and unreconcile. Match existing records before creating draft.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: N-BANK;N-AR;N-AP;N-PAY;N-FX
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Statement opening+movements=closing; no duplicate posting; wrong currency/entity rejected; ambiguous match requires review; approved undo audited.
PLANNED PREDECESSOR: N-RECON-T01

REVISED STORY GATES: N-AP;N-AR;N-PAY;N-FX;N-BANK;N-PAYMENT
HANDOFF: G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
LEARNING: Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.
REFERENCE URLS:
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks

V4.1 TASK UPDATE — Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking emits BankTransactionPosted.v1 and ReconciliationConfirmed.v1; Books updates allocation, Ledger posts only authorized adjustment.

**Done when.** Evidence for Build exact match and review candidates by account/entity/currency/date/ref: Automatic bank reconciliation and exceptions; applicable cases: Statement opening+movements=closing; no duplicate posting; wrong currency/entity rejected; ambiguous match requires review; approved undo audited.
Apply story integration scope: G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Existing receipt matched without duplicate posting; replay/partial failure safe; currency/entity and statement balance reconciled.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.

R49 — Atomic outbox, duplicate delivery and idempotent consumers; test crashes and retries.

**Cross-module handoff.** G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.

G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
V4.1 owner: Banking. Banking emits BankTransactionPosted.v1 and ReconciliationConfirmed.v1; Books updates allocation, Ledger posts only authorized adjustment.

**Claude prompt.** Claude Code — N-RECON-T02 / Build exact match and review candidates by account/entity/currency/date/ref: Automatic bank reconciliation and exceptions. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Build exact match and review candidates by account/entity/currency/date/ref; split/partial/multi allocations, fees, transfers, FX, payroll batch, failed payment and unreconcile. Match existing records before creating draft. For this task, demonstrate: Statement opening+movements=closing; no duplicate posting; wrong currency/entity rejected; ambiguous match requires review; approved undo audited.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 6; V4 Blueprint Function Contracts and Target Tables; bank reconciliation controls.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks
Respect updated story dependencies and handoff: G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
Branch feat/s5/books/n-recon; merge via PR into integration/pi1-s5.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s5/banking/n-recon → integration/pi1-s5. Story prerequisites: N-AP;N-AR;N-PAY;N-FX;N-BANK;N-PAYMENT.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking emits BankTransactionPosted.v1 and ReconciliationConfirmed.v1; Books updates allocation, Ledger posts only authorized adjustment.
Task-specific evidence for the following parent acceptance (where applicable): Existing receipt matched without duplicate posting; replay/partial failure safe; currency/entity and statement balance reconciled.

### N-RECON-T03 — split/partial/multi allocations, fees, transfers, FX, payroll batch, failed payment and unreconcile. Match existing reco

**Implementation instructions.** OUTCOME: split/partial/multi allocations, fees, transfers, FX, payroll batch, failed payment and unreconcile. Match existing records before creating draft: Automatic bank reconciliation and exceptions
STORY: Automatic bank reconciliation and exceptions
SCOPE: Build exact match and review candidates by account/entity/currency/date/ref; split/partial/multi allocations, fees, transfers, FX, payroll batch, failed payment and unreconcile. Match existing records before creating draft.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: N-BANK;N-AR;N-AP;N-PAY;N-FX
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Statement opening+movements=closing; no duplicate posting; wrong currency/entity rejected; ambiguous match requires review; approved undo audited.
PLANNED PREDECESSOR: N-RECON-T02

REVISED STORY GATES: N-AP;N-AR;N-PAY;N-FX;N-BANK;N-PAYMENT
HANDOFF: G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
LEARNING: Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.
REFERENCE URLS:
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks

V4.1 TASK UPDATE — Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking emits BankTransactionPosted.v1 and ReconciliationConfirmed.v1; Books updates allocation, Ledger posts only authorized adjustment.

**Done when.** Evidence for split/partial/multi allocations, fees, transfers, FX, payroll batch, failed payment and unreconcile. Match existing records before creating draft: Automatic bank reconciliation and exceptions; applicable cases: Statement opening+movements=closing; no duplicate posting; wrong currency/entity rejected; ambiguous match requires review; approved undo audited.
Apply story integration scope: G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Existing receipt matched without duplicate posting; replay/partial failure safe; currency/entity and statement balance reconciled.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.

R49 — Atomic outbox, duplicate delivery and idempotent consumers; test crashes and retries.

**Cross-module handoff.** G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.

G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
V4.1 owner: Banking. Banking emits BankTransactionPosted.v1 and ReconciliationConfirmed.v1; Books updates allocation, Ledger posts only authorized adjustment.

**Claude prompt.** Claude Code — N-RECON-T03 / split/partial/multi allocations, fees, transfers, FX, payroll batch, failed payment and unreconcile. Match existing records before creating draft: Automatic bank reconciliation and exceptions. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Build exact match and review candidates by account/entity/currency/date/ref; split/partial/multi allocations, fees, transfers, FX, payroll batch, failed payment and unreconcile. Match existing records before creating draft. For this task, demonstrate: Statement opening+movements=closing; no duplicate posting; wrong currency/entity rejected; ambiguous match requires review; approved undo audited.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 6; V4 Blueprint Function Contracts and Target Tables; bank reconciliation controls.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks
Respect updated story dependencies and handoff: G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
Branch feat/s5/books/n-recon; merge via PR into integration/pi1-s5.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s5/banking/n-recon → integration/pi1-s5. Story prerequisites: N-AP;N-AR;N-PAY;N-FX;N-BANK;N-PAYMENT.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking emits BankTransactionPosted.v1 and ReconciliationConfirmed.v1; Books updates allocation, Ledger posts only authorized adjustment.
Task-specific evidence for the following parent acceptance (where applicable): Existing receipt matched without duplicate posting; replay/partial failure safe; currency/entity and statement balance reconciled.

### N-RECON-T04 — Run the positive, boundary and denied scenarios for Automatic bank reconciliation and exceptions: Automatic bank reconci

**Implementation instructions.** OUTCOME: Run the positive, boundary and denied scenarios for Automatic bank reconciliation and exceptions: Automatic bank reconciliation and exceptions
STORY: Automatic bank reconciliation and exceptions
SCOPE: Build exact match and review candidates by account/entity/currency/date/ref; split/partial/multi allocations, fees, transfers, FX, payroll batch, failed payment and unreconcile. Match existing records before creating draft.
TASK INSTRUCTIONS: Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run.

DEPENDENCIES: N-BANK;N-AR;N-AP;N-PAY;N-FX
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Statement opening+movements=closing; no duplicate posting; wrong currency/entity rejected; ambiguous match requires review; approved undo audited.
PLANNED PREDECESSOR: N-RECON-T03

REVISED STORY GATES: N-AP;N-AR;N-PAY;N-FX;N-BANK;N-PAYMENT
HANDOFF: G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
LEARNING: Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.
REFERENCE URLS:
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks
https://supabase.com/docs/guides/database/postgres/testing-row-level-security
https://playwright.dev/docs/intro

V4.1 TASK UPDATE — Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking emits BankTransactionPosted.v1 and ReconciliationConfirmed.v1; Books updates allocation, Ledger posts only authorized adjustment.

**Done when.** Evidence for Run the positive, boundary and denied scenarios for Automatic bank reconciliation and exceptions: Automatic bank reconciliation and exceptions; applicable cases: Statement opening+movements=closing; no duplicate posting; wrong currency/entity rejected; ambiguous match requires review; approved undo audited.
Apply story integration scope: G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Existing receipt matched without duplicate posting; replay/partial failure safe; currency/entity and statement balance reconciled.

**Reading and expected knowledge.** Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.

R49 — Atomic outbox, duplicate delivery and idempotent consumers; test crashes and retries.

**Cross-module handoff.** G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.

G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
V4.1 owner: Banking. Banking emits BankTransactionPosted.v1 and ReconciliationConfirmed.v1; Books updates allocation, Ledger posts only authorized adjustment.

**Claude prompt.** Claude Code — N-RECON-T04 / Run the positive, boundary and denied scenarios for Automatic bank reconciliation and exceptions: Automatic bank reconciliation and exceptions. Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run. Use this scope: Build exact match and review candidates by account/entity/currency/date/ref; split/partial/multi allocations, fees, transfers, FX, payroll batch, failed payment and unreconcile. Match existing records before creating draft. For this task, demonstrate: Statement opening+movements=closing; no duplicate posting; wrong currency/entity rejected; ambiguous match requires review; approved undo audited.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 6; V4 Blueprint Function Contracts and Target Tables; bank reconciliation controls.; Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks
https://supabase.com/docs/guides/database/postgres/testing-row-level-security
https://playwright.dev/docs/intro
Respect updated story dependencies and handoff: G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
Branch feat/s5/books/n-recon; merge via PR into integration/pi1-s5.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s5/banking/n-recon → integration/pi1-s5. Story prerequisites: N-AP;N-AR;N-PAY;N-FX;N-BANK;N-PAYMENT.
Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking emits BankTransactionPosted.v1 and ReconciliationConfirmed.v1; Books updates allocation, Ledger posts only authorized adjustment.
Task-specific evidence for the following parent acceptance (where applicable): Existing receipt matched without duplicate posting; replay/partial failure safe; currency/entity and statement balance reconciled.

### N-RECON-T05 — Record evidence, operational handoff and reviewer sign-off for Automatic bank reconciliation and exceptions: Automatic b

**Implementation instructions.** OUTCOME: Record evidence, operational handoff and reviewer sign-off for Automatic bank reconciliation and exceptions: Automatic bank reconciliation and exceptions
STORY: Automatic bank reconciliation and exceptions
SCOPE: Build exact match and review candidates by account/entity/currency/date/ref; split/partial/multi allocations, fees, transfers, FX, payroll batch, failed payment and unreconcile. Match existing records before creating draft.
TASK INSTRUCTIONS: Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers.

DEPENDENCIES: N-BANK;N-AR;N-AP;N-PAY;N-FX
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Statement opening+movements=closing; no duplicate posting; wrong currency/entity rejected; ambiguous match requires review; approved undo audited.
PLANNED PREDECESSOR: N-RECON-T04

REVISED STORY GATES: N-AP;N-AR;N-PAY;N-FX;N-BANK;N-PAYMENT
HANDOFF: G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
LEARNING: Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.
REFERENCE URLS:
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks

V4.1 TASK UPDATE — Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking emits BankTransactionPosted.v1 and ReconciliationConfirmed.v1; Books updates allocation, Ledger posts only authorized adjustment.

**Done when.** Evidence for Record evidence, operational handoff and reviewer sign-off for Automatic bank reconciliation and exceptions: Automatic bank reconciliation and exceptions; applicable cases: Statement opening+movements=closing; no duplicate posting; wrong currency/entity rejected; ambiguous match requires review; approved undo audited.
Apply story integration scope: G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Existing receipt matched without duplicate posting; replay/partial failure safe; currency/entity and statement balance reconciled.

**Reading and expected knowledge.** Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.

R49 — Atomic outbox, duplicate delivery and idempotent consumers; test crashes and retries.

**Cross-module handoff.** G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.

G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
V4.1 owner: Banking. Banking emits BankTransactionPosted.v1 and ReconciliationConfirmed.v1; Books updates allocation, Ledger posts only authorized adjustment.

**Claude prompt.** Claude Code — N-RECON-T05 / Record evidence, operational handoff and reviewer sign-off for Automatic bank reconciliation and exceptions: Automatic bank reconciliation and exceptions. Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers. Use this scope: Build exact match and review candidates by account/entity/currency/date/ref; split/partial/multi allocations, fees, transfers, FX, payroll batch, failed payment and unreconcile. Match existing records before creating draft. For this task, demonstrate: Statement opening+movements=closing; no duplicate posting; wrong currency/entity rejected; ambiguous match requires review; approved undo audited.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 6; V4 Blueprint Function Contracts and Target Tables; bank reconciliation controls.; Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks
Respect updated story dependencies and handoff: G9: link existing recorded payment, receipt or payroll batch; do not recognize income or expense twice; handle pending→posted, partial allocations, multiple matches, reversal and FX.
Branch feat/s5/books/n-recon; merge via PR into integration/pi1-s5.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s5/banking/n-recon → integration/pi1-s5. Story prerequisites: N-AP;N-AR;N-PAY;N-FX;N-BANK;N-PAYMENT.
Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking emits BankTransactionPosted.v1 and ReconciliationConfirmed.v1; Books updates allocation, Ledger posts only authorized adjustment.
Task-specific evidence for the following parent acceptance (where applicable): Existing receipt matched without duplicate posting; replay/partial failure safe; currency/entity and statement balance reconciled.
