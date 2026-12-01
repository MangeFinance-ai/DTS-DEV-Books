# N-BANK — Connected banking adapter and authorized account linking

| Field | Value |
|---|---|
| Story key (= ServiceNow number = branch suffix = PR title prefix) | `N-BANK` — CREATE in ServiceNow first, then record the number |
| Sprint · points | S5 · 8 (1 point = 6 hours) |
| Service · lane | banking · Banking |
| Branch → merge target | `feat/s5/banking/n-bank` → `integration/pi1-s5` |
| Integration gates | G9 |
| Epic · theme | Connected banking, payments & reconciliation · Connect banking & operate |
| Execution order · wave | 94 · S5.01 |

> ⚠️ 8 points is above the squad's 3-point story limit. Ask your lead which tasks to take first; do not start the whole story as one unit.

## Depends on

| Story | Title | Owner | Sprint | Handling |
|---|---|---|---|---|
| `STRY0020011` | Integration registry and API inventory | Core (master repo) | S1 | ↗ other squad: use its contract/mock |
| `STRY0020011-S2` | Integration registry and API inventory — Sprint 2 integration & evidence | Core (master repo) | S2 | ↗ other squad: use its contract/mock |
| `N-GL` | Shared accounting engine and posting integrity | DTS-DEV-Books | S2 | same squad |
| `N-OUTBOX` | Durable event outbox and n8n runtime | Core (master repo) | S3 | ↗ other squad: use its contract/mock |

## Description and scope

As a Treasury operator, I want connected banking adapter and authorized account linking, so the corresponding Druthion business workflow is reliable and secure.

IMPLEMENTATION: US Plaid or bank approved sandbox; India direct bank/eligible consent partner; CSV fallback. Map external account to legal entity/GL, token vault, consent expiry, sync cursor, pending-to-posted identity, signed webhook.

DEPENDENCIES: STRY0020011;STRY0020011-S2;N-GL;N-OUTBOX
THEME: Connect banking & operate | EPIC: Connected banking, payments & reconciliation | FLOW: 6 | SPRINT: 5
TASKS: N-BANK-T01 — Inventory exact existing implementation and approve design for Connected banking adapter and authorized account linking: Connected banking adapter and a...
N-BANK-T02 — US Plaid or bank approved sandbox: Connected banking adapter and authorized account linking
N-BANK-T03 — India direct bank/eligible consent partner; CSV fallback. Map external account to legal entity/GL, token vault, consent expiry, sync cursor, pending-to-...
N-BANK-T04 — Run the positive, boundary and denied scenarios for Connected banking adapter and authorized account linking: Connected banking adapter and authorized a...
N-BANK-T05 — Record evidence, operational handoff and reviewer sign-off for Connected banking adapter and authorized account linking: Connected banking adapter and a...

GUARDRAILS: Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes.

EXECUTION / HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
BRANCH: feat/s5/books/n-bank → integration/pi1-s5
READ: V5 Flow 6; V4 Blueprint Function Contracts and Target Tables; bank reconciliation controls.

V4.1 MICROservices — V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Implement US/India adapters against Sprint 2 versioned contract; normalize posted/pending transactions, provider identities, token references and consent.

## Acceptance criteria

Cross-entity link denied; duplicate webhooks and cursor retry idempotent; pending-to-posted reconciles; revoked consent stops sync; no live credentials.

V4.1 ACCEPTANCE — Sandbox feed deduplicates retries and pending→posted transition; wrong entity blocked; no live transfer.

## Handoff / completion boundary

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Banking. Implement US/India adapters against Sprint 2 versioned contract; normalize posted/pending transactions, provider identities, token references and consent.

## Architecture reference

V5 Flow 6; V4 Blueprint Function Contracts and Target Tables; bank reconciliation controls.

V4.1 Microservices Interface and Role Privilege Plan, section 7; service ownership, contracts and deployment.

## What to study

R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.

## Learning references

https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks

## Claude implementation prompt

Implement N-BANK — Connected banking adapter and authorized account linking only after dependencies pass. US Plaid or bank approved sandbox; India direct bank/eligible consent partner; CSV fallback. Map external account to legal entity/GL, token vault, consent expiry, sync cursor, pending-to-posted identity, signed webhook. Acceptance: Cross-entity link denied; duplicate webhooks and cursor retry idempotent; pending-to-posted reconciles; revoked consent stops sync; no live credentials. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return implementation plan, exact existing/new objects, UI states where relevant, seed changes, test evidence and blockers.
Use updated dependency gate: STRY0020011;STRY0020011-S2;N-GL;N-OUTBOX. Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Read V5 Flow 6; V4 Blueprint Function Contracts and Target Tables; bank reconciliation controls. and https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://plaid.com/docs/transactions/transactions-data/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.stripe.com/webhooks. Return source-based notes, exact contracts, negative cases and PR evidence.

V4.1 OVERRIDES EARLIER ARCHITECTURE/BRANCH/ENVIRONMENT INSTRUCTIONS.
Branch: feat/s5/banking/n-bank → integration/pi1-s5
Prerequisites: STRY0020011;STRY0020011-S2;N-GL;N-OUTBOX
V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Implement US/India adapters against Sprint 2 versioned contract; normalize posted/pending transactions, provider identities, token references and consent.
Acceptance: Sandbox feed deduplicates retries and pending→posted transition; wrong entity blocked; no live transfer.

## Tasks

| Task | Type | Title | Predecessors |
|---|---|---|---|
| `N-BANK-T01` | Spike | Inventory exact existing implementation and approve design for Connected banking adapter and authorized account linking: Connected banking adapter and a... | N-GL;N-OUTBOX;STRY0020011;STRY0020011-S2 |
| `N-BANK-T02` | Development | US Plaid or bank approved sandbox: Connected banking adapter and authorized account linking | N-BANK-T01 |
| `N-BANK-T03` | Development | India direct bank/eligible consent partner; CSV fallback. Map external account to legal entity/GL, token vault, consent expiry, sync cursor, pending-to-... | N-BANK-T02 |
| `N-BANK-T04` | Test | Run the positive, boundary and denied scenarios for Connected banking adapter and authorized account linking: Connected banking adapter and authorized a... | N-BANK-T03 |
| `N-BANK-T05` | Documentation | Record evidence, operational handoff and reviewer sign-off for Connected banking adapter and authorized account linking: Connected banking adapter and a... | N-BANK-T04 |

### N-BANK-T01 — Inventory exact existing implementation and approve design for Connected banking adapter and authorized account linking:

**Implementation instructions.** OUTCOME: Inventory exact existing implementation and approve design for Connected banking adapter and authorized account linking: Connected banking adapter and authorized account linking
STORY: Connected banking adapter and authorized account linking
SCOPE: US Plaid or bank approved sandbox; India direct bank/eligible consent partner; CSV fallback. Map external account to legal entity/GL, token vault, consent expiry, sync cursor, pending-to-posted identity, signed webhook.
TASK INSTRUCTIONS: Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code.

DEPENDENCIES: STRY0020011;N-OUTBOX;N-GL
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Cross-entity link denied; duplicate webhooks and cursor retry idempotent; pending-to-posted reconciles; revoked consent stops sync; no live credentials.
PLANNED PREDECESSOR: STRY0020011;N-OUTBOX;N-GL

REVISED STORY GATES: STRY0020011;STRY0020011-S2;N-GL;N-OUTBOX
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
Specific work: Implement US/India adapters against Sprint 2 versioned contract; normalize posted/pending transactions, provider identities, token references and consent.

**Done when.** Evidence for Inventory exact existing implementation and approve design for Connected banking adapter and authorized account linking: Connected banking adapter and authorized account linking; applicable cases: Cross-entity link denied; duplicate webhooks and cursor retry idempotent; pending-to-posted reconciles; revoked consent stops sync; no live credentials.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Sandbox feed deduplicates retries and pending→posted transition; wrong entity blocked; no live transfer.

**Reading and expected knowledge.** Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Banking. Implement US/India adapters against Sprint 2 versioned contract; normalize posted/pending transactions, provider identities, token references and consent.

**Claude prompt.** Claude Code — N-BANK-T01 / Inventory exact existing implementation and approve design for Connected banking adapter and authorized account linking: Connected banking adapter and authorized account linking. Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code. Use this scope: US Plaid or bank approved sandbox; India direct bank/eligible consent partner; CSV fallback. Map external account to legal entity/GL, token vault, consent expiry, sync cursor, pending-to-posted identity, signed webhook. For this task, demonstrate: Cross-entity link denied; duplicate webhooks and cursor retry idempotent; pending-to-posted reconciles; revoked consent stops sync; no live credentials.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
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
Branch feat/s5/books/n-bank; merge via PR into integration/pi1-s5.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s5/banking/n-bank → integration/pi1-s5. Story prerequisites: STRY0020011;STRY0020011-S2;N-GL;N-OUTBOX.
Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Implement US/India adapters against Sprint 2 versioned contract; normalize posted/pending transactions, provider identities, token references and consent.
Task-specific evidence for the following parent acceptance (where applicable): Sandbox feed deduplicates retries and pending→posted transition; wrong entity blocked; no live transfer.

### N-BANK-T02 — US Plaid or bank approved sandbox: Connected banking adapter and authorized account linking

**Implementation instructions.** OUTCOME: US Plaid or bank approved sandbox: Connected banking adapter and authorized account linking
STORY: Connected banking adapter and authorized account linking
SCOPE: US Plaid or bank approved sandbox; India direct bank/eligible consent partner; CSV fallback. Map external account to legal entity/GL, token vault, consent expiry, sync cursor, pending-to-posted identity, signed webhook.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: STRY0020011;N-OUTBOX;N-GL
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Cross-entity link denied; duplicate webhooks and cursor retry idempotent; pending-to-posted reconciles; revoked consent stops sync; no live credentials.
PLANNED PREDECESSOR: N-BANK-T01

REVISED STORY GATES: STRY0020011;STRY0020011-S2;N-GL;N-OUTBOX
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
Specific work: Implement US/India adapters against Sprint 2 versioned contract; normalize posted/pending transactions, provider identities, token references and consent.

**Done when.** Evidence for US Plaid or bank approved sandbox: Connected banking adapter and authorized account linking; applicable cases: Cross-entity link denied; duplicate webhooks and cursor retry idempotent; pending-to-posted reconciles; revoked consent stops sync; no live credentials.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Sandbox feed deduplicates retries and pending→posted transition; wrong entity blocked; no live transfer.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Banking. Implement US/India adapters against Sprint 2 versioned contract; normalize posted/pending transactions, provider identities, token references and consent.

**Claude prompt.** Claude Code — N-BANK-T02 / US Plaid or bank approved sandbox: Connected banking adapter and authorized account linking. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: US Plaid or bank approved sandbox; India direct bank/eligible consent partner; CSV fallback. Map external account to legal entity/GL, token vault, consent expiry, sync cursor, pending-to-posted identity, signed webhook. For this task, demonstrate: Cross-entity link denied; duplicate webhooks and cursor retry idempotent; pending-to-posted reconciles; revoked consent stops sync; no live credentials.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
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
Branch feat/s5/books/n-bank; merge via PR into integration/pi1-s5.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s5/banking/n-bank → integration/pi1-s5. Story prerequisites: STRY0020011;STRY0020011-S2;N-GL;N-OUTBOX.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Implement US/India adapters against Sprint 2 versioned contract; normalize posted/pending transactions, provider identities, token references and consent.
Task-specific evidence for the following parent acceptance (where applicable): Sandbox feed deduplicates retries and pending→posted transition; wrong entity blocked; no live transfer.

### N-BANK-T03 — India direct bank/eligible consent partner; CSV fallback. Map external account to legal entity/GL, token vault, consent 

**Implementation instructions.** OUTCOME: India direct bank/eligible consent partner; CSV fallback. Map external account to legal entity/GL, token vault, consent expiry, sync cursor, pending-to-posted identity, signed webhook: Connected banking adapter and authorized account linking
STORY: Connected banking adapter and authorized account linking
SCOPE: US Plaid or bank approved sandbox; India direct bank/eligible consent partner; CSV fallback. Map external account to legal entity/GL, token vault, consent expiry, sync cursor, pending-to-posted identity, signed webhook.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: STRY0020011;N-OUTBOX;N-GL
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Cross-entity link denied; duplicate webhooks and cursor retry idempotent; pending-to-posted reconciles; revoked consent stops sync; no live credentials.
PLANNED PREDECESSOR: N-BANK-T02

REVISED STORY GATES: STRY0020011;STRY0020011-S2;N-GL;N-OUTBOX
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
Specific work: Implement US/India adapters against Sprint 2 versioned contract; normalize posted/pending transactions, provider identities, token references and consent.

**Done when.** Evidence for India direct bank/eligible consent partner; CSV fallback. Map external account to legal entity/GL, token vault, consent expiry, sync cursor, pending-to-posted identity, signed webhook: Connected banking adapter and authorized account linking; applicable cases: Cross-entity link denied; duplicate webhooks and cursor retry idempotent; pending-to-posted reconciles; revoked consent stops sync; no live credentials.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Sandbox feed deduplicates retries and pending→posted transition; wrong entity blocked; no live transfer.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Banking. Implement US/India adapters against Sprint 2 versioned contract; normalize posted/pending transactions, provider identities, token references and consent.

**Claude prompt.** Claude Code — N-BANK-T03 / India direct bank/eligible consent partner; CSV fallback. Map external account to legal entity/GL, token vault, consent expiry, sync cursor, pending-to-posted identity, signed webhook: Connected banking adapter and authorized account linking. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: US Plaid or bank approved sandbox; India direct bank/eligible consent partner; CSV fallback. Map external account to legal entity/GL, token vault, consent expiry, sync cursor, pending-to-posted identity, signed webhook. For this task, demonstrate: Cross-entity link denied; duplicate webhooks and cursor retry idempotent; pending-to-posted reconciles; revoked consent stops sync; no live credentials.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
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
Branch feat/s5/books/n-bank; merge via PR into integration/pi1-s5.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s5/banking/n-bank → integration/pi1-s5. Story prerequisites: STRY0020011;STRY0020011-S2;N-GL;N-OUTBOX.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Implement US/India adapters against Sprint 2 versioned contract; normalize posted/pending transactions, provider identities, token references and consent.
Task-specific evidence for the following parent acceptance (where applicable): Sandbox feed deduplicates retries and pending→posted transition; wrong entity blocked; no live transfer.

### N-BANK-T04 — Run the positive, boundary and denied scenarios for Connected banking adapter and authorized account linking: Connected 

**Implementation instructions.** OUTCOME: Run the positive, boundary and denied scenarios for Connected banking adapter and authorized account linking: Connected banking adapter and authorized account linking
STORY: Connected banking adapter and authorized account linking
SCOPE: US Plaid or bank approved sandbox; India direct bank/eligible consent partner; CSV fallback. Map external account to legal entity/GL, token vault, consent expiry, sync cursor, pending-to-posted identity, signed webhook.
TASK INSTRUCTIONS: Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run.

DEPENDENCIES: STRY0020011;N-OUTBOX;N-GL
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Cross-entity link denied; duplicate webhooks and cursor retry idempotent; pending-to-posted reconciles; revoked consent stops sync; no live credentials.
PLANNED PREDECESSOR: N-BANK-T03

REVISED STORY GATES: STRY0020011;STRY0020011-S2;N-GL;N-OUTBOX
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
Specific work: Implement US/India adapters against Sprint 2 versioned contract; normalize posted/pending transactions, provider identities, token references and consent.

**Done when.** Evidence for Run the positive, boundary and denied scenarios for Connected banking adapter and authorized account linking: Connected banking adapter and authorized account linking; applicable cases: Cross-entity link denied; duplicate webhooks and cursor retry idempotent; pending-to-posted reconciles; revoked consent stops sync; no live credentials.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Sandbox feed deduplicates retries and pending→posted transition; wrong entity blocked; no live transfer.

**Reading and expected knowledge.** Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Banking. Implement US/India adapters against Sprint 2 versioned contract; normalize posted/pending transactions, provider identities, token references and consent.

**Claude prompt.** Claude Code — N-BANK-T04 / Run the positive, boundary and denied scenarios for Connected banking adapter and authorized account linking: Connected banking adapter and authorized account linking. Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run. Use this scope: US Plaid or bank approved sandbox; India direct bank/eligible consent partner; CSV fallback. Map external account to legal entity/GL, token vault, consent expiry, sync cursor, pending-to-posted identity, signed webhook. For this task, demonstrate: Cross-entity link denied; duplicate webhooks and cursor retry idempotent; pending-to-posted reconciles; revoked consent stops sync; no live credentials.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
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
Branch feat/s5/books/n-bank; merge via PR into integration/pi1-s5.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s5/banking/n-bank → integration/pi1-s5. Story prerequisites: STRY0020011;STRY0020011-S2;N-GL;N-OUTBOX.
Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Implement US/India adapters against Sprint 2 versioned contract; normalize posted/pending transactions, provider identities, token references and consent.
Task-specific evidence for the following parent acceptance (where applicable): Sandbox feed deduplicates retries and pending→posted transition; wrong entity blocked; no live transfer.

### N-BANK-T05 — Record evidence, operational handoff and reviewer sign-off for Connected banking adapter and authorized account linking:

**Implementation instructions.** OUTCOME: Record evidence, operational handoff and reviewer sign-off for Connected banking adapter and authorized account linking: Connected banking adapter and authorized account linking
STORY: Connected banking adapter and authorized account linking
SCOPE: US Plaid or bank approved sandbox; India direct bank/eligible consent partner; CSV fallback. Map external account to legal entity/GL, token vault, consent expiry, sync cursor, pending-to-posted identity, signed webhook.
TASK INSTRUCTIONS: Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers.

DEPENDENCIES: STRY0020011;N-OUTBOX;N-GL
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Cross-entity link denied; duplicate webhooks and cursor retry idempotent; pending-to-posted reconciles; revoked consent stops sync; no live credentials.
PLANNED PREDECESSOR: N-BANK-T04

REVISED STORY GATES: STRY0020011;STRY0020011-S2;N-GL;N-OUTBOX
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
Specific work: Implement US/India adapters against Sprint 2 versioned contract; normalize posted/pending transactions, provider identities, token references and consent.

**Done when.** Evidence for Record evidence, operational handoff and reviewer sign-off for Connected banking adapter and authorized account linking: Connected banking adapter and authorized account linking; applicable cases: Cross-entity link denied; duplicate webhooks and cursor retry idempotent; pending-to-posted reconciles; revoked consent stops sync; no live credentials.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Sandbox feed deduplicates retries and pending→posted transition; wrong entity blocked; no live transfer.

**Reading and expected knowledge.** Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R24 — Pending-to-posted updates, removals, cursor sync, no duplicate accounting.
R11 — Foreign invoice settlement, FX differences and revaluation.
R39 — Verify signed event, retries and duplicates; provider-specific payment sandbox only.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Banking. Implement US/India adapters against Sprint 2 versioned contract; normalize posted/pending transactions, provider identities, token references and consent.

**Claude prompt.** Claude Code — N-BANK-T05 / Record evidence, operational handoff and reviewer sign-off for Connected banking adapter and authorized account linking: Connected banking adapter and authorized account linking. Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers. Use this scope: US Plaid or bank approved sandbox; India direct bank/eligible consent partner; CSV fallback. Map external account to legal entity/GL, token vault, consent expiry, sync cursor, pending-to-posted identity, signed webhook. For this task, demonstrate: Cross-entity link denied; duplicate webhooks and cursor retry idempotent; pending-to-posted reconciles; revoked consent stops sync; no live credentials.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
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
Branch feat/s5/books/n-bank; merge via PR into integration/pi1-s5.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s5/banking/n-bank → integration/pi1-s5. Story prerequisites: STRY0020011;STRY0020011-S2;N-GL;N-OUTBOX.
Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Banking. Data boundary: mfin bank/payment execution, provider consent refs. Candidate API: /v1/bank-connections; /v1/payment-executions; /v1/reconciliations.
Specific work: Implement US/India adapters against Sprint 2 versioned contract; normalize posted/pending transactions, provider identities, token references and consent.
Task-specific evidence for the following parent acceptance (where applicable): Sandbox feed deduplicates retries and pending→posted transition; wrong entity blocked; no live transfer.
