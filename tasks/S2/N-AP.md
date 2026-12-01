# N-AP — Procure-to-pay and expense lifecycle

| Field | Value |
|---|---|
| Story key (= ServiceNow number = branch suffix = PR title prefix) | `N-AP` — CREATE in ServiceNow first, then record the number |
| Sprint · points | S2 · 5 (1 point = 6 hours) |
| Service · lane | books · Books Finance |
| Branch → merge target | `feat/s2/books/n-ap` → `integration/pi1-s2` |
| Integration gates | — |
| Epic · theme | Procure to pay, inventory & expenses · Quote to cash, procure to pay |
| Execution order · wave | 69 · S2.08 |

> ⚠️ 5 points is above the squad's 3-point story limit. Ask your lead which tasks to take first; do not start the whole story as one unit.

## Depends on

| Story | Title | Owner | Sprint | Handling |
|---|---|---|---|---|
| `STRY0020070` | AP, inventory and order-management foundation | DTS-DEV-Books | S1 | same squad |
| `N-GL` | Shared accounting engine and posting integrity | DTS-DEV-Books | S2 | same squad |
| `N-TAX` | Effective-dated US sales/use and India GST/TDS setup | DTS-DEV-Books | S2 | same squad |
| `STRY0020070-S2` | AP, inventory and order-management foundation — Sprint 2 integration & evidence | DTS-DEV-Books | S2 | same squad |

## Description and scope

As a AP administrator, I want procure-to-pay and expense lifecycle, so the corresponding Druthion business workflow is reliable and secure.

IMPLEMENTATION: Vendor verification, purchase/service requests, PO/receipt where scoped, two/three-way match, bill/expense approval and post, payment proposal, vendor credits. No live payout; independent approval for bank changes.

DEPENDENCIES: STRY0020070;N-GL;N-TAX;STRY0020070-S2
THEME: Quote to cash, procure to pay | EPIC: Procure to pay, inventory & expenses | FLOW: 2 | SPRINT: 2
TASKS: N-AP-T01 — Inventory exact existing implementation and approve design for Procure-to-pay and expense lifecycle: Procure-to-pay and expense lifecycle
N-AP-T02 — Vendor verification, purchase/service requests, PO/receipt where scoped, two/three-way match, bill/expense approval and post, payment proposal, vendor c...
N-AP-T03 — independent approval for bank changes: Procure-to-pay and expense lifecycle
N-AP-T04 — Run the positive, boundary and denied scenarios for Procure-to-pay and expense lifecycle: Procure-to-pay and expense lifecycle
N-AP-T05 — Record evidence, operational handoff and reviewer sign-off for Procure-to-pay and expense lifecycle: Procure-to-pay and expense lifecycle

GUARDRAILS: Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes.

EXECUTION / HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
BRANCH: feat/s2/books/n-ap → integration/pi1-s2
READ: V4 Functional Specification: Books — finance functional scope; AP example; V4 Blueprint Function Contracts.

V4.1 MICROservices — V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books owns bill/matching/payment proposal; Ledger owns posting and Banking owns eventual payment execution; do not use n8n or AI to write GL or send payments.

## Acceptance criteria

Duplicate invoice blocked; receipt variance held; bill posts AP once; approved payment clears liability; unauthorized bank edit denied.

V4.1 ACCEPTANCE — Duplicate bill/payment proposal blocked; posting acknowledgement correlated; S2 simulated bank adapter only; independent approval enforced.

## Handoff / completion boundary

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Books Finance. Books owns bill/matching/payment proposal; Ledger owns posting and Banking owns eventual payment execution; do not use n8n or AI to write GL or send payments.

## Architecture reference

V4 Functional Specification: Books — finance functional scope; AP example; V4 Blueprint Function Contracts.

V4.1 Microservices Interface and Role Privilege Plan, section 7; service ownership, contracts and deployment.

## What to study

R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.

## Learning references

https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US

## Claude implementation prompt

Implement N-AP — Procure-to-pay and expense lifecycle only after dependencies pass. Vendor verification, purchase/service requests, PO/receipt where scoped, two/three-way match, bill/expense approval and post, payment proposal, vendor credits. No live payout; independent approval for bank changes. Acceptance: Duplicate invoice blocked; receipt variance held; bill posts AP once; approved payment clears liability; unauthorized bank edit denied. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return implementation plan, exact existing/new objects, UI states where relevant, seed changes, test evidence and blockers.
Use updated dependency gate: STRY0020070;N-GL;N-TAX;STRY0020070-S2. Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Read V4 Functional Specification: Books — finance functional scope; AP example; V4 Blueprint Function Contracts. and https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US. Return source-based notes, exact contracts, negative cases and PR evidence.

V4.1 OVERRIDES EARLIER ARCHITECTURE/BRANCH/ENVIRONMENT INSTRUCTIONS.
Branch: feat/s2/books/n-ap → integration/pi1-s2
Prerequisites: STRY0020070;N-GL;N-TAX;STRY0020070-S2
V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books owns bill/matching/payment proposal; Ledger owns posting and Banking owns eventual payment execution; do not use n8n or AI to write GL or send payments.
Acceptance: Duplicate bill/payment proposal blocked; posting acknowledgement correlated; S2 simulated bank adapter only; independent approval enforced.

## Tasks

| Task | Type | Title | Predecessors |
|---|---|---|---|
| `N-AP-T01` | Spike | Inventory exact existing implementation and approve design for Procure-to-pay and expense lifecycle: Procure-to-pay and expense lifecycle | N-GL;N-TAX;STRY0020070;STRY0020070-S2 |
| `N-AP-T02` | Development | Vendor verification, purchase/service requests, PO/receipt where scoped, two/three-way match, bill/expense approval and post, payment proposal, vendor c... | N-AP-T01 |
| `N-AP-T03` | Development | independent approval for bank changes: Procure-to-pay and expense lifecycle | N-AP-T02 |
| `N-AP-T04` | Test | Run the positive, boundary and denied scenarios for Procure-to-pay and expense lifecycle: Procure-to-pay and expense lifecycle | N-AP-T03 |
| `N-AP-T05` | Documentation | Record evidence, operational handoff and reviewer sign-off for Procure-to-pay and expense lifecycle: Procure-to-pay and expense lifecycle | N-AP-T04 |

### N-AP-T01 — Inventory exact existing implementation and approve design for Procure-to-pay and expense lifecycle: Procure-to-pay and 

**Implementation instructions.** OUTCOME: Inventory exact existing implementation and approve design for Procure-to-pay and expense lifecycle: Procure-to-pay and expense lifecycle
STORY: Procure-to-pay and expense lifecycle
SCOPE: Vendor verification, purchase/service requests, PO/receipt where scoped, two/three-way match, bill/expense approval and post, payment proposal, vendor credits. No live payout; independent approval for bank changes.
TASK INSTRUCTIONS: Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code.

DEPENDENCIES: STRY0020070;N-GL;N-TAX
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Duplicate invoice blocked; receipt variance held; bill posts AP once; approved payment clears liability; unauthorized bank edit denied.
PLANNED PREDECESSOR: STRY0020070;N-GL;N-TAX

REVISED STORY GATES: STRY0020070;N-GL;N-TAX;STRY0020070-S2
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US

V4.1 TASK UPDATE — Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books owns bill/matching/payment proposal; Ledger owns posting and Banking owns eventual payment execution; do not use n8n or AI to write GL or send payments.

**Done when.** Evidence for Inventory exact existing implementation and approve design for Procure-to-pay and expense lifecycle: Procure-to-pay and expense lifecycle; applicable cases: Duplicate invoice blocked; receipt variance held; bill posts AP once; approved payment clears liability; unauthorized bank edit denied.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Duplicate bill/payment proposal blocked; posting acknowledgement correlated; S2 simulated bank adapter only; independent approval enforced.

**Reading and expected knowledge.** Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Books Finance. Books owns bill/matching/payment proposal; Ledger owns posting and Banking owns eventual payment execution; do not use n8n or AI to write GL or send payments.

**Claude prompt.** Claude Code — N-AP-T01 / Inventory exact existing implementation and approve design for Procure-to-pay and expense lifecycle: Procure-to-pay and expense lifecycle. Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code. Use this scope: Vendor verification, purchase/service requests, PO/receipt where scoped, two/three-way match, bill/expense approval and post, payment proposal, vendor credits. No live payout; independent approval for bank changes. For this task, demonstrate: Duplicate invoice blocked; receipt variance held; bill posts AP once; approved payment clears liability; unauthorized bank edit denied.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Books — finance functional scope; AP example; V4 Blueprint Function Contracts.; Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s2/books/n-ap; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-ap → integration/pi1-s2. Story prerequisites: STRY0020070;N-GL;N-TAX;STRY0020070-S2.
Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books owns bill/matching/payment proposal; Ledger owns posting and Banking owns eventual payment execution; do not use n8n or AI to write GL or send payments.
Task-specific evidence for the following parent acceptance (where applicable): Duplicate bill/payment proposal blocked; posting acknowledgement correlated; S2 simulated bank adapter only; independent approval enforced.

### N-AP-T02 — Vendor verification, purchase/service requests, PO/receipt where scoped, two/three-way match, bill/expense approval and 

**Implementation instructions.** OUTCOME: Vendor verification, purchase/service requests, PO/receipt where scoped, two/three-way match, bill/expense approval and post, payment proposal, vendor credits. No live payout: Procure-to-pay and expense lifecycle
STORY: Procure-to-pay and expense lifecycle
SCOPE: Vendor verification, purchase/service requests, PO/receipt where scoped, two/three-way match, bill/expense approval and post, payment proposal, vendor credits. No live payout; independent approval for bank changes.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: STRY0020070;N-GL;N-TAX
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Duplicate invoice blocked; receipt variance held; bill posts AP once; approved payment clears liability; unauthorized bank edit denied.
PLANNED PREDECESSOR: N-AP-T01

REVISED STORY GATES: STRY0020070;N-GL;N-TAX;STRY0020070-S2
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US

V4.1 TASK UPDATE — Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books owns bill/matching/payment proposal; Ledger owns posting and Banking owns eventual payment execution; do not use n8n or AI to write GL or send payments.

**Done when.** Evidence for Vendor verification, purchase/service requests, PO/receipt where scoped, two/three-way match, bill/expense approval and post, payment proposal, vendor credits. No live payout: Procure-to-pay and expense lifecycle; applicable cases: Duplicate invoice blocked; receipt variance held; bill posts AP once; approved payment clears liability; unauthorized bank edit denied.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Duplicate bill/payment proposal blocked; posting acknowledgement correlated; S2 simulated bank adapter only; independent approval enforced.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Books Finance. Books owns bill/matching/payment proposal; Ledger owns posting and Banking owns eventual payment execution; do not use n8n or AI to write GL or send payments.

**Claude prompt.** Claude Code — N-AP-T02 / Vendor verification, purchase/service requests, PO/receipt where scoped, two/three-way match, bill/expense approval and post, payment proposal, vendor credits. No live payout: Procure-to-pay and expense lifecycle. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Vendor verification, purchase/service requests, PO/receipt where scoped, two/three-way match, bill/expense approval and post, payment proposal, vendor credits. No live payout; independent approval for bank changes. For this task, demonstrate: Duplicate invoice blocked; receipt variance held; bill posts AP once; approved payment clears liability; unauthorized bank edit denied.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Books — finance functional scope; AP example; V4 Blueprint Function Contracts.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s2/books/n-ap; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-ap → integration/pi1-s2. Story prerequisites: STRY0020070;N-GL;N-TAX;STRY0020070-S2.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books owns bill/matching/payment proposal; Ledger owns posting and Banking owns eventual payment execution; do not use n8n or AI to write GL or send payments.
Task-specific evidence for the following parent acceptance (where applicable): Duplicate bill/payment proposal blocked; posting acknowledgement correlated; S2 simulated bank adapter only; independent approval enforced.

### N-AP-T03 — independent approval for bank changes: Procure-to-pay and expense lifecycle

**Implementation instructions.** OUTCOME: independent approval for bank changes: Procure-to-pay and expense lifecycle
STORY: Procure-to-pay and expense lifecycle
SCOPE: Vendor verification, purchase/service requests, PO/receipt where scoped, two/three-way match, bill/expense approval and post, payment proposal, vendor credits. No live payout; independent approval for bank changes.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: STRY0020070;N-GL;N-TAX
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Duplicate invoice blocked; receipt variance held; bill posts AP once; approved payment clears liability; unauthorized bank edit denied.
PLANNED PREDECESSOR: N-AP-T02

REVISED STORY GATES: STRY0020070;N-GL;N-TAX;STRY0020070-S2
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US

V4.1 TASK UPDATE — Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books owns bill/matching/payment proposal; Ledger owns posting and Banking owns eventual payment execution; do not use n8n or AI to write GL or send payments.

**Done when.** Evidence for independent approval for bank changes: Procure-to-pay and expense lifecycle; applicable cases: Duplicate invoice blocked; receipt variance held; bill posts AP once; approved payment clears liability; unauthorized bank edit denied.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Duplicate bill/payment proposal blocked; posting acknowledgement correlated; S2 simulated bank adapter only; independent approval enforced.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Books Finance. Books owns bill/matching/payment proposal; Ledger owns posting and Banking owns eventual payment execution; do not use n8n or AI to write GL or send payments.

**Claude prompt.** Claude Code — N-AP-T03 / independent approval for bank changes: Procure-to-pay and expense lifecycle. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Vendor verification, purchase/service requests, PO/receipt where scoped, two/three-way match, bill/expense approval and post, payment proposal, vendor credits. No live payout; independent approval for bank changes. For this task, demonstrate: Duplicate invoice blocked; receipt variance held; bill posts AP once; approved payment clears liability; unauthorized bank edit denied.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Books — finance functional scope; AP example; V4 Blueprint Function Contracts.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s2/books/n-ap; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-ap → integration/pi1-s2. Story prerequisites: STRY0020070;N-GL;N-TAX;STRY0020070-S2.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books owns bill/matching/payment proposal; Ledger owns posting and Banking owns eventual payment execution; do not use n8n or AI to write GL or send payments.
Task-specific evidence for the following parent acceptance (where applicable): Duplicate bill/payment proposal blocked; posting acknowledgement correlated; S2 simulated bank adapter only; independent approval enforced.

### N-AP-T04 — Run the positive, boundary and denied scenarios for Procure-to-pay and expense lifecycle: Procure-to-pay and expense lif

**Implementation instructions.** OUTCOME: Run the positive, boundary and denied scenarios for Procure-to-pay and expense lifecycle: Procure-to-pay and expense lifecycle
STORY: Procure-to-pay and expense lifecycle
SCOPE: Vendor verification, purchase/service requests, PO/receipt where scoped, two/three-way match, bill/expense approval and post, payment proposal, vendor credits. No live payout; independent approval for bank changes.
TASK INSTRUCTIONS: Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run.

DEPENDENCIES: STRY0020070;N-GL;N-TAX
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Duplicate invoice blocked; receipt variance held; bill posts AP once; approved payment clears liability; unauthorized bank edit denied.
PLANNED PREDECESSOR: N-AP-T03

REVISED STORY GATES: STRY0020070;N-GL;N-TAX;STRY0020070-S2
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://supabase.com/docs/guides/database/postgres/testing-row-level-security
https://playwright.dev/docs/intro

V4.1 TASK UPDATE — Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books owns bill/matching/payment proposal; Ledger owns posting and Banking owns eventual payment execution; do not use n8n or AI to write GL or send payments.

**Done when.** Evidence for Run the positive, boundary and denied scenarios for Procure-to-pay and expense lifecycle: Procure-to-pay and expense lifecycle; applicable cases: Duplicate invoice blocked; receipt variance held; bill posts AP once; approved payment clears liability; unauthorized bank edit denied.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Duplicate bill/payment proposal blocked; posting acknowledgement correlated; S2 simulated bank adapter only; independent approval enforced.

**Reading and expected knowledge.** Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Books Finance. Books owns bill/matching/payment proposal; Ledger owns posting and Banking owns eventual payment execution; do not use n8n or AI to write GL or send payments.

**Claude prompt.** Claude Code — N-AP-T04 / Run the positive, boundary and denied scenarios for Procure-to-pay and expense lifecycle: Procure-to-pay and expense lifecycle. Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run. Use this scope: Vendor verification, purchase/service requests, PO/receipt where scoped, two/three-way match, bill/expense approval and post, payment proposal, vendor credits. No live payout; independent approval for bank changes. For this task, demonstrate: Duplicate invoice blocked; receipt variance held; bill posts AP once; approved payment clears liability; unauthorized bank edit denied.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Books — finance functional scope; AP example; V4 Blueprint Function Contracts.; Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
https://supabase.com/docs/guides/database/postgres/testing-row-level-security
https://playwright.dev/docs/intro
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s2/books/n-ap; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-ap → integration/pi1-s2. Story prerequisites: STRY0020070;N-GL;N-TAX;STRY0020070-S2.
Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books owns bill/matching/payment proposal; Ledger owns posting and Banking owns eventual payment execution; do not use n8n or AI to write GL or send payments.
Task-specific evidence for the following parent acceptance (where applicable): Duplicate bill/payment proposal blocked; posting acknowledgement correlated; S2 simulated bank adapter only; independent approval enforced.

### N-AP-T05 — Record evidence, operational handoff and reviewer sign-off for Procure-to-pay and expense lifecycle: Procure-to-pay and 

**Implementation instructions.** OUTCOME: Record evidence, operational handoff and reviewer sign-off for Procure-to-pay and expense lifecycle: Procure-to-pay and expense lifecycle
STORY: Procure-to-pay and expense lifecycle
SCOPE: Vendor verification, purchase/service requests, PO/receipt where scoped, two/three-way match, bill/expense approval and post, payment proposal, vendor credits. No live payout; independent approval for bank changes.
TASK INSTRUCTIONS: Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers.

DEPENDENCIES: STRY0020070;N-GL;N-TAX
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Duplicate invoice blocked; receipt variance held; bill posts AP once; approved payment clears liability; unauthorized bank edit denied.
PLANNED PREDECESSOR: N-AP-T04

REVISED STORY GATES: STRY0020070;N-GL;N-TAX;STRY0020070-S2
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US

V4.1 TASK UPDATE — Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books owns bill/matching/payment proposal; Ledger owns posting and Banking owns eventual payment execution; do not use n8n or AI to write GL or send payments.

**Done when.** Evidence for Record evidence, operational handoff and reviewer sign-off for Procure-to-pay and expense lifecycle: Procure-to-pay and expense lifecycle; applicable cases: Duplicate invoice blocked; receipt variance held; bill posts AP once; approved payment clears liability; unauthorized bank edit denied.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Duplicate bill/payment proposal blocked; posting acknowledgement correlated; S2 simulated bank adapter only; independent approval enforced.

**Reading and expected knowledge.** Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Books Finance. Books owns bill/matching/payment proposal; Ledger owns posting and Banking owns eventual payment execution; do not use n8n or AI to write GL or send payments.

**Claude prompt.** Claude Code — N-AP-T05 / Record evidence, operational handoff and reviewer sign-off for Procure-to-pay and expense lifecycle: Procure-to-pay and expense lifecycle. Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers. Use this scope: Vendor verification, purchase/service requests, PO/receipt where scoped, two/three-way match, bill/expense approval and post, payment proposal, vendor credits. No live payout; independent approval for bank changes. For this task, demonstrate: Duplicate invoice blocked; receipt variance held; bill posts AP once; approved payment clears liability; unauthorized bank edit denied.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Books — finance functional scope; AP example; V4 Blueprint Function Contracts.; Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R10 — Existing transaction match versus new record, splits, transfers and duplicate prevention.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/match-online-bank-transactions-quickbooks-online/L6qyw0PvP_US_en_US
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s2/books/n-ap; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-ap → integration/pi1-s2. Story prerequisites: STRY0020070;N-GL;N-TAX;STRY0020070-S2.
Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books owns bill/matching/payment proposal; Ledger owns posting and Banking owns eventual payment execution; do not use n8n or AI to write GL or send payments.
Task-specific evidence for the following parent acceptance (where applicable): Duplicate bill/payment proposal blocked; posting acknowledgement correlated; S2 simulated bank adapter only; independent approval enforced.
