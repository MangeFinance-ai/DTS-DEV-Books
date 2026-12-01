# N-PAYMENT — Payment execution and bank detail controls

| Field | Value |
|---|---|
| Story key (= ServiceNow number = branch suffix = PR title prefix) | `N-PAYMENT` — CREATE in ServiceNow first, then record the number |
| Sprint · points | S5 · 8 (1 point = 6 hours) |
| Service · lane | banking · Banking |
| Branch → merge target | `feat/s5/banking/n-payment` → `integration/pi1-s5` |
| Integration gates | G9 |
| Epic · theme | Connected banking, payments & reconciliation · Connect banking & operate |
| Execution order · wave | 97 · S5.02 |

> ⚠️ 8 points is above the squad's 3-point story limit. Ask your lead which tasks to take first; do not start the whole story as one unit.

## Depends on

| Story | Title | Owner | Sprint | Handling |
|---|---|---|---|---|
| `N-SCOPE` | Assignment-bound entity scope and policy resolver | DTS-DEV-Platform | S1 | ↗ other squad: use its contract/mock |
| `N-AP` | Procure-to-pay and expense lifecycle | DTS-DEV-Books | S2 | same squad |
| `N-PAY` | Gross-to-net, payroll approval and ledger posting | DTS-DEV-Payroll | S3 | ↗ other squad: use its contract/mock |
| `N-BANK` | Connected banking adapter and authorized account linking | DTS-DEV-Books | S5 | same squad |

## Description and scope

As a Treasury approver, I want payment execution and bank detail controls, so the corresponding Druthion business workflow is reliable and secure.

IMPLEMENTATION: Separate read bank feeds from payout; verified beneficiary changes, independent approval, amount/limits, provider idempotency and settlement status; sandbox ACH/NEFT or approved adapters; no direct service key.

DEPENDENCIES: N-SCOPE;N-AP;N-PAY;N-BANK
THEME: Connect banking & operate | EPIC: Connected banking, payments & reconciliation | FLOW: 6 | SPRINT: 5
TASKS: N-PAYMENT-T01 — Inventory exact existing implementation and approve design for Payment execution and bank detail controls: Payment execution and bank detail controls
N-PAYMENT-T02 — Separate read bank feeds from payout: Payment execution and bank detail controls
N-PAYMENT-T03 — verified beneficiary changes, independent approval, amount/limits, provider idempotency and settlement status; sandbox ACH/NEFT or approved adapters; no...
N-PAYMENT-T04 — Run the positive, boundary and denied scenarios for Payment execution and bank detail controls: Payment execution and bank detail controls
N-PAYMENT-T05 — Record evidence, operational handoff and reviewer sign-off for Payment execution and bank detail controls: Payment execution and bank detail controls

GUARDRAILS: Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes.

EXECUTION / HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
BRANCH: feat/s5/books/n-payment → integration/pi1-s5
READ: V5 Flow 6; V4 Blueprint Function Contracts and Target Tables; bank reconciliation controls.

V4.1 MICROservices — V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking owns provider execution and settlement; separate approval, unique payment idempotency key, unknown status hold and verify before retry; send PaymentSettled.v1.

## Acceptance criteria

Replay and timeout cannot pay twice; maker-checker blocks own approval; failed payment reconciles; live enablement requires written provider and owner approval.

V4.1 ACCEPTANCE — Concurrent/replayed request cannot send payment twice; unknown provider result enters review; synthetic/sandbox only until release approval.

## Handoff / completion boundary

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Banking. Banking owns provider execution and settlement; separate approval, unique payment idempotency key, unknown status hold and verify before retry; send PaymentSettled.v1.

## Architecture reference

V5 Flow 6; V4 Blueprint Function Contracts and Target Tables; bank reconciliation controls.

V4.1 Microservices Interface and Role Privilege Plan, section 7; service ownership, contracts and deployment.

## What to study

R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.

R50 — Orchestration, compensation and durable workflow state; never delete posted financial history.

## Learning references

https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks

R50 — https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/saga-patterns.html

## Claude implementation prompt

Implement N-PAYMENT — Payment execution and bank detail controls only after dependencies pass. Separate read bank feeds from payout; verified beneficiary changes, independent approval, amount/limits, provider idempotency and settlement status; sandbox ACH/NEFT or approved adapters; no direct service key. Acceptance: Replay and timeout cannot pay twice; maker-checker blocks own approval; failed payment reconciles; live enablement requires written provider and owner approval. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return implementation plan, exact existing/new objects, UI states where relevant, seed changes, test evidence and blockers.
Use updated dependency gate: N-SCOPE;N-AP;N-PAY;N-BANK. Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Read V5 Flow 6; V4 Blueprint Function Contracts and Target Tables; bank reconciliation controls. and https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks. Return source-based notes, exact contracts, negative cases and PR evidence.

V4.1 OVERRIDES EARLIER ARCHITECTURE/BRANCH/ENVIRONMENT INSTRUCTIONS.
Branch: feat/s5/banking/n-payment → integration/pi1-s5
Prerequisites: N-SCOPE;N-AP;N-PAY;N-BANK
V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking owns provider execution and settlement; separate approval, unique payment idempotency key, unknown status hold and verify before retry; send PaymentSettled.v1.
Acceptance: Concurrent/replayed request cannot send payment twice; unknown provider result enters review; synthetic/sandbox only until release approval.

## Tasks

| Task | Type | Title | Predecessors |
|---|---|---|---|
| `N-PAYMENT-T01` | Spike | Inventory exact existing implementation and approve design for Payment execution and bank detail controls: Payment execution and bank detail controls | N-AP;N-BANK;N-PAY;N-SCOPE |
| `N-PAYMENT-T02` | Development | Separate read bank feeds from payout: Payment execution and bank detail controls | N-PAYMENT-T01 |
| `N-PAYMENT-T03` | Development | verified beneficiary changes, independent approval, amount/limits, provider idempotency and settlement status; sandbox ACH/NEFT or approved adapters; no... | N-PAYMENT-T02 |
| `N-PAYMENT-T04` | Test | Run the positive, boundary and denied scenarios for Payment execution and bank detail controls: Payment execution and bank detail controls | N-PAYMENT-T03 |
| `N-PAYMENT-T05` | Documentation | Record evidence, operational handoff and reviewer sign-off for Payment execution and bank detail controls: Payment execution and bank detail controls | N-PAYMENT-T04 |

### N-PAYMENT-T01 — Inventory exact existing implementation and approve design for Payment execution and bank detail controls: Payment execu

**Implementation instructions.** OUTCOME: Inventory exact existing implementation and approve design for Payment execution and bank detail controls: Payment execution and bank detail controls
STORY: Payment execution and bank detail controls
SCOPE: Separate read bank feeds from payout; verified beneficiary changes, independent approval, amount/limits, provider idempotency and settlement status; sandbox ACH/NEFT or approved adapters; no direct service key.
TASK INSTRUCTIONS: Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code.

DEPENDENCIES: N-BANK;N-PAY;N-AP;N-SCOPE
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Replay and timeout cannot pay twice; maker-checker blocks own approval; failed payment reconciles; live enablement requires written provider and owner approval.
PLANNED PREDECESSOR: N-BANK;N-PAY;N-AP;N-SCOPE

REVISED STORY GATES: N-SCOPE;N-AP;N-PAY;N-BANK
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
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
Specific work: Banking owns provider execution and settlement; separate approval, unique payment idempotency key, unknown status hold and verify before retry; send PaymentSettled.v1.

**Done when.** Evidence for Inventory exact existing implementation and approve design for Payment execution and bank detail controls: Payment execution and bank detail controls; applicable cases: Replay and timeout cannot pay twice; maker-checker blocks own approval; failed payment reconciles; live enablement requires written provider and owner approval.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Concurrent/replayed request cannot send payment twice; unknown provider result enters review; synthetic/sandbox only until release approval.

**Reading and expected knowledge.** Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.

R50 — Orchestration, compensation and durable workflow state; never delete posted financial history.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Banking. Banking owns provider execution and settlement; separate approval, unique payment idempotency key, unknown status hold and verify before retry; send PaymentSettled.v1.

**Claude prompt.** Claude Code — N-PAYMENT-T01 / Inventory exact existing implementation and approve design for Payment execution and bank detail controls: Payment execution and bank detail controls. Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code. Use this scope: Separate read bank feeds from payout; verified beneficiary changes, independent approval, amount/limits, provider idempotency and settlement status; sandbox ACH/NEFT or approved adapters; no direct service key. For this task, demonstrate: Replay and timeout cannot pay twice; maker-checker blocks own approval; failed payment reconciles; live enablement requires written provider and owner approval.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 6; V4 Blueprint Function Contracts and Target Tables; bank reconciliation controls.; Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s5/books/n-payment; merge via PR into integration/pi1-s5.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s5/banking/n-payment → integration/pi1-s5. Story prerequisites: N-SCOPE;N-AP;N-PAY;N-BANK.
Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking owns provider execution and settlement; separate approval, unique payment idempotency key, unknown status hold and verify before retry; send PaymentSettled.v1.
Task-specific evidence for the following parent acceptance (where applicable): Concurrent/replayed request cannot send payment twice; unknown provider result enters review; synthetic/sandbox only until release approval.

### N-PAYMENT-T02 — Separate read bank feeds from payout: Payment execution and bank detail controls

**Implementation instructions.** OUTCOME: Separate read bank feeds from payout: Payment execution and bank detail controls
STORY: Payment execution and bank detail controls
SCOPE: Separate read bank feeds from payout; verified beneficiary changes, independent approval, amount/limits, provider idempotency and settlement status; sandbox ACH/NEFT or approved adapters; no direct service key.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: N-BANK;N-PAY;N-AP;N-SCOPE
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Replay and timeout cannot pay twice; maker-checker blocks own approval; failed payment reconciles; live enablement requires written provider and owner approval.
PLANNED PREDECESSOR: N-PAYMENT-T01

REVISED STORY GATES: N-SCOPE;N-AP;N-PAY;N-BANK
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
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
Specific work: Banking owns provider execution and settlement; separate approval, unique payment idempotency key, unknown status hold and verify before retry; send PaymentSettled.v1.

**Done when.** Evidence for Separate read bank feeds from payout: Payment execution and bank detail controls; applicable cases: Replay and timeout cannot pay twice; maker-checker blocks own approval; failed payment reconciles; live enablement requires written provider and owner approval.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Concurrent/replayed request cannot send payment twice; unknown provider result enters review; synthetic/sandbox only until release approval.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.

R50 — Orchestration, compensation and durable workflow state; never delete posted financial history.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Banking. Banking owns provider execution and settlement; separate approval, unique payment idempotency key, unknown status hold and verify before retry; send PaymentSettled.v1.

**Claude prompt.** Claude Code — N-PAYMENT-T02 / Separate read bank feeds from payout: Payment execution and bank detail controls. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Separate read bank feeds from payout; verified beneficiary changes, independent approval, amount/limits, provider idempotency and settlement status; sandbox ACH/NEFT or approved adapters; no direct service key. For this task, demonstrate: Replay and timeout cannot pay twice; maker-checker blocks own approval; failed payment reconciles; live enablement requires written provider and owner approval.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 6; V4 Blueprint Function Contracts and Target Tables; bank reconciliation controls.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s5/books/n-payment; merge via PR into integration/pi1-s5.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s5/banking/n-payment → integration/pi1-s5. Story prerequisites: N-SCOPE;N-AP;N-PAY;N-BANK.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking owns provider execution and settlement; separate approval, unique payment idempotency key, unknown status hold and verify before retry; send PaymentSettled.v1.
Task-specific evidence for the following parent acceptance (where applicable): Concurrent/replayed request cannot send payment twice; unknown provider result enters review; synthetic/sandbox only until release approval.

### N-PAYMENT-T03 — verified beneficiary changes, independent approval, amount/limits, provider idempotency and settlement status; sandbox A

**Implementation instructions.** OUTCOME: verified beneficiary changes, independent approval, amount/limits, provider idempotency and settlement status; sandbox ACH/NEFT or approved adapters; no direct service key: Payment execution and bank detail controls
STORY: Payment execution and bank detail controls
SCOPE: Separate read bank feeds from payout; verified beneficiary changes, independent approval, amount/limits, provider idempotency and settlement status; sandbox ACH/NEFT or approved adapters; no direct service key.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: N-BANK;N-PAY;N-AP;N-SCOPE
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Replay and timeout cannot pay twice; maker-checker blocks own approval; failed payment reconciles; live enablement requires written provider and owner approval.
PLANNED PREDECESSOR: N-PAYMENT-T02

REVISED STORY GATES: N-SCOPE;N-AP;N-PAY;N-BANK
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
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
Specific work: Banking owns provider execution and settlement; separate approval, unique payment idempotency key, unknown status hold and verify before retry; send PaymentSettled.v1.

**Done when.** Evidence for verified beneficiary changes, independent approval, amount/limits, provider idempotency and settlement status; sandbox ACH/NEFT or approved adapters; no direct service key: Payment execution and bank detail controls; applicable cases: Replay and timeout cannot pay twice; maker-checker blocks own approval; failed payment reconciles; live enablement requires written provider and owner approval.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Concurrent/replayed request cannot send payment twice; unknown provider result enters review; synthetic/sandbox only until release approval.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.

R50 — Orchestration, compensation and durable workflow state; never delete posted financial history.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Banking. Banking owns provider execution and settlement; separate approval, unique payment idempotency key, unknown status hold and verify before retry; send PaymentSettled.v1.

**Claude prompt.** Claude Code — N-PAYMENT-T03 / verified beneficiary changes, independent approval, amount/limits, provider idempotency and settlement status; sandbox ACH/NEFT or approved adapters; no direct service key: Payment execution and bank detail controls. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Separate read bank feeds from payout; verified beneficiary changes, independent approval, amount/limits, provider idempotency and settlement status; sandbox ACH/NEFT or approved adapters; no direct service key. For this task, demonstrate: Replay and timeout cannot pay twice; maker-checker blocks own approval; failed payment reconciles; live enablement requires written provider and owner approval.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 6; V4 Blueprint Function Contracts and Target Tables; bank reconciliation controls.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s5/books/n-payment; merge via PR into integration/pi1-s5.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s5/banking/n-payment → integration/pi1-s5. Story prerequisites: N-SCOPE;N-AP;N-PAY;N-BANK.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking owns provider execution and settlement; separate approval, unique payment idempotency key, unknown status hold and verify before retry; send PaymentSettled.v1.
Task-specific evidence for the following parent acceptance (where applicable): Concurrent/replayed request cannot send payment twice; unknown provider result enters review; synthetic/sandbox only until release approval.

### N-PAYMENT-T04 — Run the positive, boundary and denied scenarios for Payment execution and bank detail controls: Payment execution and ba

**Implementation instructions.** OUTCOME: Run the positive, boundary and denied scenarios for Payment execution and bank detail controls: Payment execution and bank detail controls
STORY: Payment execution and bank detail controls
SCOPE: Separate read bank feeds from payout; verified beneficiary changes, independent approval, amount/limits, provider idempotency and settlement status; sandbox ACH/NEFT or approved adapters; no direct service key.
TASK INSTRUCTIONS: Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run.

DEPENDENCIES: N-BANK;N-PAY;N-AP;N-SCOPE
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Replay and timeout cannot pay twice; maker-checker blocks own approval; failed payment reconciles; live enablement requires written provider and owner approval.
PLANNED PREDECESSOR: N-PAYMENT-T03

REVISED STORY GATES: N-SCOPE;N-AP;N-PAY;N-BANK
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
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
Specific work: Banking owns provider execution and settlement; separate approval, unique payment idempotency key, unknown status hold and verify before retry; send PaymentSettled.v1.

**Done when.** Evidence for Run the positive, boundary and denied scenarios for Payment execution and bank detail controls: Payment execution and bank detail controls; applicable cases: Replay and timeout cannot pay twice; maker-checker blocks own approval; failed payment reconciles; live enablement requires written provider and owner approval.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Concurrent/replayed request cannot send payment twice; unknown provider result enters review; synthetic/sandbox only until release approval.

**Reading and expected knowledge.** Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.

R50 — Orchestration, compensation and durable workflow state; never delete posted financial history.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Banking. Banking owns provider execution and settlement; separate approval, unique payment idempotency key, unknown status hold and verify before retry; send PaymentSettled.v1.

**Claude prompt.** Claude Code — N-PAYMENT-T04 / Run the positive, boundary and denied scenarios for Payment execution and bank detail controls: Payment execution and bank detail controls. Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run. Use this scope: Separate read bank feeds from payout; verified beneficiary changes, independent approval, amount/limits, provider idempotency and settlement status; sandbox ACH/NEFT or approved adapters; no direct service key. For this task, demonstrate: Replay and timeout cannot pay twice; maker-checker blocks own approval; failed payment reconciles; live enablement requires written provider and owner approval.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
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
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s5/books/n-payment; merge via PR into integration/pi1-s5.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s5/banking/n-payment → integration/pi1-s5. Story prerequisites: N-SCOPE;N-AP;N-PAY;N-BANK.
Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking owns provider execution and settlement; separate approval, unique payment idempotency key, unknown status hold and verify before retry; send PaymentSettled.v1.
Task-specific evidence for the following parent acceptance (where applicable): Concurrent/replayed request cannot send payment twice; unknown provider result enters review; synthetic/sandbox only until release approval.

### N-PAYMENT-T05 — Record evidence, operational handoff and reviewer sign-off for Payment execution and bank detail controls: Payment execu

**Implementation instructions.** OUTCOME: Record evidence, operational handoff and reviewer sign-off for Payment execution and bank detail controls: Payment execution and bank detail controls
STORY: Payment execution and bank detail controls
SCOPE: Separate read bank feeds from payout; verified beneficiary changes, independent approval, amount/limits, provider idempotency and settlement status; sandbox ACH/NEFT or approved adapters; no direct service key.
TASK INSTRUCTIONS: Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers.

DEPENDENCIES: N-BANK;N-PAY;N-AP;N-SCOPE
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Replay and timeout cannot pay twice; maker-checker blocks own approval; failed payment reconciles; live enablement requires written provider and owner approval.
PLANNED PREDECESSOR: N-PAYMENT-T04

REVISED STORY GATES: N-SCOPE;N-AP;N-PAY;N-BANK
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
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
Specific work: Banking owns provider execution and settlement; separate approval, unique payment idempotency key, unknown status hold and verify before retry; send PaymentSettled.v1.

**Done when.** Evidence for Record evidence, operational handoff and reviewer sign-off for Payment execution and bank detail controls: Payment execution and bank detail controls; applicable cases: Replay and timeout cannot pay twice; maker-checker blocks own approval; failed payment reconciles; live enablement requires written provider and owner approval.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Concurrent/replayed request cannot send payment twice; unknown provider result enters review; synthetic/sandbox only until release approval.

**Reading and expected knowledge.** Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.

R50 — Orchestration, compensation and durable workflow state; never delete posted financial history.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Banking. Banking owns provider execution and settlement; separate approval, unique payment idempotency key, unknown status hold and verify before retry; send PaymentSettled.v1.

**Claude prompt.** Claude Code — N-PAYMENT-T05 / Record evidence, operational handoff and reviewer sign-off for Payment execution and bank detail controls: Payment execution and bank detail controls. Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers. Use this scope: Separate read bank feeds from payout; verified beneficiary changes, independent approval, amount/limits, provider idempotency and settlement status; sandbox ACH/NEFT or approved adapters; no direct service key. For this task, demonstrate: Replay and timeout cannot pay twice; maker-checker blocks own approval; failed payment reconciles; live enablement requires written provider and owner approval.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 6; V4 Blueprint Function Contracts and Target Tables; bank reconciliation controls.; Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s5/books/n-payment; merge via PR into integration/pi1-s5.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s5/banking/n-payment → integration/pi1-s5. Story prerequisites: N-SCOPE;N-AP;N-PAY;N-BANK.
Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Banking owns provider execution and settlement; separate approval, unique payment idempotency key, unknown status hold and verify before retry; send PaymentSettled.v1.
Task-specific evidence for the following parent acceptance (where applicable): Concurrent/replayed request cannot send payment twice; unknown provider result enters review; synthetic/sandbox only until release approval.
