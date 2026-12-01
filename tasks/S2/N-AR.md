# N-AR — Order-to-cash and customer payment allocation

| Field | Value |
|---|---|
| Story key (= ServiceNow number = branch suffix = PR title prefix) | `N-AR` — CREATE in ServiceNow first, then record the number |
| Sprint · points | S2 · 5 (1 point = 6 hours) |
| Service · lane | books · Books Finance |
| Branch → merge target | `feat/s2/books/n-ar` → `integration/pi1-s2` |
| Integration gates | G4;G5 |
| Epic · theme | Order to cash & shared party model · Quote to cash, procure to pay |
| Execution order · wave | 70 · S2.08 |

> ⚠️ 5 points is above the squad's 3-point story limit. Ask your lead which tasks to take first; do not start the whole story as one unit.

## Depends on

| Story | Title | Owner | Sprint | Handling |
|---|---|---|---|---|
| `STRY0020042` | AR-01 shared contact model — database validation | DTS-DEV-Books | S1 | same squad |
| `STRY0020069` | AR invoice UI, templates and allocation foundation | DTS-DEV-Books | S1 | same squad |
| `N-LEAD` | Lead to customer and contract handoff | DTS-DEV-Books | S2 | same squad |
| `N-GL` | Shared accounting engine and posting integrity | DTS-DEV-Books | S2 | same squad |
| `N-TAX` | Effective-dated US sales/use and India GST/TDS setup | DTS-DEV-Books | S2 | same squad |
| `STRY0020069-S2` | AR invoice UI, templates and allocation foundation — Sprint 2 integration & evidence | DTS-DEV-Books | S2 | same squad |

## Description and scope

As a AR administrator, I want order-to-cash and customer payment allocation, so the corresponding Druthion business workflow is reliable and secure.

IMPLEMENTATION: Implement contracts/rate cards, invoice generation incl approved timesheet/milestone, recurring drafts, tax, approval, post/send, credit note, receipt partial/multi-allocation and aging. Use contact model and shared ledger.

DEPENDENCIES: STRY0020042;STRY0020069;N-LEAD;N-GL;N-TAX;STRY0020069-S2
THEME: Quote to cash, procure to pay | EPIC: Order to cash & shared party model | FLOW: 2 | SPRINT: 2
TASKS: N-AR-T01 — Inventory exact existing implementation and approve design for Order-to-cash and customer payment allocation: Order-to-cash and customer payment allocation
N-AR-T02 — Implement contracts/rate cards, invoice generation incl approved timesheet/milestone, recurring drafts, tax, approval, post/send, credit note, receipt p...
N-AR-T03 — Wire the authorized workflow, operator controls and exception handling for Order-to-cash and customer payment allocation: Order-to-cash and customer pay...
N-AR-T04 — Run the positive, boundary and denied scenarios for Order-to-cash and customer payment allocation: Order-to-cash and customer payment allocation
N-AR-T05 — Record evidence, operational handoff and reviewer sign-off for Order-to-cash and customer payment allocation: Order-to-cash and customer payment allocation

GUARDRAILS: Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes.

EXECUTION / HANDOFF: S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
BRANCH: feat/s2/books/n-ar → integration/pi1-s2
READ: V4 Functional Specification: Books — finance functional scope; Canonical financial behavior; V4 Blueprint Function Reuse Map.

V4.1 MICROservices — V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books invoices against approved contract fixture in S2. S3 People TimesheetApproved.v1 consumer uses billable units and immutable revision; separate payment/ledger calls.

## Acceptance criteria

US/India invoice fixture posts AR/revenue/tax once; partial receipt updates outstanding; over-allocation denied; credit note and FX tested.
Integration / scope acceptance: S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.

V4.1 ACCEPTANCE — S2 fixture invoice posts once; G5 real event replay and corrected time revision do not duplicate invoice input; unauthorized entity denied.

## Handoff / completion boundary

S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
V4.1 owner: Books Finance. Books invoices against approved contract fixture in S2. S3 People TimesheetApproved.v1 consumer uses billable units and immutable revision; separate payment/ledger calls.

## Architecture reference

V4 Functional Specification: Books — finance functional scope; Canonical financial behavior; V4 Blueprint Function Reuse Map.

V4.1 Microservices Interface and Role Privilege Plan, section 7; service ownership, contracts and deployment.

## What to study

R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R11 — Foreign invoice settlement, FX differences and revaluation.

## Learning references

https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.xero.com/us/accounting-software/use-multiple-currencies/

## Claude implementation prompt

Implement N-AR — Order-to-cash and customer payment allocation only after dependencies pass. Implement contracts/rate cards, invoice generation incl approved timesheet/milestone, recurring drafts, tax, approval, post/send, credit note, receipt partial/multi-allocation and aging. Use contact model and shared ledger. Acceptance: US/India invoice fixture posts AR/revenue/tax once; partial receipt updates outstanding; over-allocation denied; credit note and FX tested. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return implementation plan, exact existing/new objects, UI states where relevant, seed changes, test evidence and blockers.
Use updated dependency gate: STRY0020042;STRY0020069;N-LEAD;N-GL;N-TAX;STRY0020069-S2. S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
Read V4 Functional Specification: Books — finance functional scope; Canonical financial behavior; V4 Blueprint Function Reuse Map. and https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.xero.com/us/accounting-software/use-multiple-currencies/. Return source-based notes, exact contracts, negative cases and PR evidence.

V4.1 OVERRIDES EARLIER ARCHITECTURE/BRANCH/ENVIRONMENT INSTRUCTIONS.
Branch: feat/s2/books/n-ar → integration/pi1-s2
Prerequisites: STRY0020042;STRY0020069;N-LEAD;N-GL;N-TAX;STRY0020069-S2
V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books invoices against approved contract fixture in S2. S3 People TimesheetApproved.v1 consumer uses billable units and immutable revision; separate payment/ledger calls.
Acceptance: S2 fixture invoice posts once; G5 real event replay and corrected time revision do not duplicate invoice input; unauthorized entity denied.

## Tasks

| Task | Type | Title | Predecessors |
|---|---|---|---|
| `N-AR-T01` | Spike | Inventory exact existing implementation and approve design for Order-to-cash and customer payment allocation: Order-to-cash and customer payment allocation | N-GL;N-LEAD;N-TAX;STRY0020042;STRY0020069;STRY0020069-S2 |
| `N-AR-T02` | Development | Implement contracts/rate cards, invoice generation incl approved timesheet/milestone, recurring drafts, tax, approval, post/send, credit note, receipt p... | N-AR-T01 |
| `N-AR-T03` | Development | Wire the authorized workflow, operator controls and exception handling for Order-to-cash and customer payment allocation: Order-to-cash and customer pay... | N-AR-T02 |
| `N-AR-T04` | Test | Run the positive, boundary and denied scenarios for Order-to-cash and customer payment allocation: Order-to-cash and customer payment allocation | N-AR-T03 |
| `N-AR-T05` | Documentation | Record evidence, operational handoff and reviewer sign-off for Order-to-cash and customer payment allocation: Order-to-cash and customer payment allocation | N-AR-T04 |

### N-AR-T01 — Inventory exact existing implementation and approve design for Order-to-cash and customer payment allocation: Order-to-c

**Implementation instructions.** OUTCOME: Inventory exact existing implementation and approve design for Order-to-cash and customer payment allocation: Order-to-cash and customer payment allocation
STORY: Order-to-cash and customer payment allocation
SCOPE: Implement contracts/rate cards, invoice generation incl approved timesheet/milestone, recurring drafts, tax, approval, post/send, credit note, receipt partial/multi-allocation and aging. Use contact model and shared ledger.
TASK INSTRUCTIONS: Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code.

DEPENDENCIES: STRY0020069;N-GL;N-TAX;STRY0020042
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: US/India invoice fixture posts AR/revenue/tax once; partial receipt updates outstanding; over-allocation denied; credit note and FX tested.
PLANNED PREDECESSOR: STRY0020069;N-GL;N-TAX;STRY0020042

REVISED STORY GATES: STRY0020042;STRY0020069;N-LEAD;N-GL;N-TAX;STRY0020069-S2
HANDOFF: S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
LEARNING: Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R11 — Foreign invoice settlement, FX differences and revaluation.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.xero.com/us/accounting-software/use-multiple-currencies/

V4.1 TASK UPDATE — Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books invoices against approved contract fixture in S2. S3 People TimesheetApproved.v1 consumer uses billable units and immutable revision; separate payment/ledger calls.

**Done when.** Evidence for Inventory exact existing implementation and approve design for Order-to-cash and customer payment allocation: Order-to-cash and customer payment allocation; applicable cases: US/India invoice fixture posts AR/revenue/tax once; partial receipt updates outstanding; over-allocation denied; credit note and FX tested.
Apply story integration scope: S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): S2 fixture invoice posts once; G5 real event replay and corrected time revision do not duplicate invoice input; unauthorized entity denied.

**Reading and expected knowledge.** Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R11 — Foreign invoice settlement, FX differences and revaluation.

**Cross-module handoff.** S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.

S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
V4.1 owner: Books Finance. Books invoices against approved contract fixture in S2. S3 People TimesheetApproved.v1 consumer uses billable units and immutable revision; separate payment/ledger calls.

**Claude prompt.** Claude Code — N-AR-T01 / Inventory exact existing implementation and approve design for Order-to-cash and customer payment allocation: Order-to-cash and customer payment allocation. Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code. Use this scope: Implement contracts/rate cards, invoice generation incl approved timesheet/milestone, recurring drafts, tax, approval, post/send, credit note, receipt partial/multi-allocation and aging. Use contact model and shared ledger. For this task, demonstrate: US/India invoice fixture posts AR/revenue/tax once; partial receipt updates outstanding; over-allocation denied; credit note and FX tested.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Books — finance functional scope; Canonical financial behavior; V4 Blueprint Function Reuse Map.; Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R11 — Foreign invoice settlement, FX differences and revaluation.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.xero.com/us/accounting-software/use-multiple-currencies/
Respect updated story dependencies and handoff: S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
Branch feat/s2/books/n-ar; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-ar → integration/pi1-s2. Story prerequisites: STRY0020042;STRY0020069;N-LEAD;N-GL;N-TAX;STRY0020069-S2.
Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books invoices against approved contract fixture in S2. S3 People TimesheetApproved.v1 consumer uses billable units and immutable revision; separate payment/ledger calls.
Task-specific evidence for the following parent acceptance (where applicable): S2 fixture invoice posts once; G5 real event replay and corrected time revision do not duplicate invoice input; unauthorized entity denied.

### N-AR-T02 — Implement contracts/rate cards, invoice generation incl approved timesheet/milestone, recurring drafts, tax, approval, p

**Implementation instructions.** OUTCOME: Implement contracts/rate cards, invoice generation incl approved timesheet/milestone, recurring drafts, tax, approval, post/send, credit note, receipt partial/multi-allocation and aging. Use contact model and shared ledger: Order-to-cash and customer payment allocation
STORY: Order-to-cash and customer payment allocation
SCOPE: Implement contracts/rate cards, invoice generation incl approved timesheet/milestone, recurring drafts, tax, approval, post/send, credit note, receipt partial/multi-allocation and aging. Use contact model and shared ledger.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: STRY0020069;N-GL;N-TAX;STRY0020042
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: US/India invoice fixture posts AR/revenue/tax once; partial receipt updates outstanding; over-allocation denied; credit note and FX tested.
PLANNED PREDECESSOR: N-AR-T01

REVISED STORY GATES: STRY0020042;STRY0020069;N-LEAD;N-GL;N-TAX;STRY0020069-S2
HANDOFF: S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
LEARNING: Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R11 — Foreign invoice settlement, FX differences and revaluation.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.xero.com/us/accounting-software/use-multiple-currencies/

V4.1 TASK UPDATE — Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books invoices against approved contract fixture in S2. S3 People TimesheetApproved.v1 consumer uses billable units and immutable revision; separate payment/ledger calls.

**Done when.** Evidence for Implement contracts/rate cards, invoice generation incl approved timesheet/milestone, recurring drafts, tax, approval, post/send, credit note, receipt partial/multi-allocation and aging. Use contact model and shared ledger: Order-to-cash and customer payment allocation; applicable cases: US/India invoice fixture posts AR/revenue/tax once; partial receipt updates outstanding; over-allocation denied; credit note and FX tested.
Apply story integration scope: S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): S2 fixture invoice posts once; G5 real event replay and corrected time revision do not duplicate invoice input; unauthorized entity denied.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R11 — Foreign invoice settlement, FX differences and revaluation.

**Cross-module handoff.** S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.

S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
V4.1 owner: Books Finance. Books invoices against approved contract fixture in S2. S3 People TimesheetApproved.v1 consumer uses billable units and immutable revision; separate payment/ledger calls.

**Claude prompt.** Claude Code — N-AR-T02 / Implement contracts/rate cards, invoice generation incl approved timesheet/milestone, recurring drafts, tax, approval, post/send, credit note, receipt partial/multi-allocation and aging. Use contact model and shared ledger: Order-to-cash and customer payment allocation. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Implement contracts/rate cards, invoice generation incl approved timesheet/milestone, recurring drafts, tax, approval, post/send, credit note, receipt partial/multi-allocation and aging. Use contact model and shared ledger. For this task, demonstrate: US/India invoice fixture posts AR/revenue/tax once; partial receipt updates outstanding; over-allocation denied; credit note and FX tested.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Books — finance functional scope; Canonical financial behavior; V4 Blueprint Function Reuse Map.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R11 — Foreign invoice settlement, FX differences and revaluation.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.xero.com/us/accounting-software/use-multiple-currencies/
Respect updated story dependencies and handoff: S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
Branch feat/s2/books/n-ar; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-ar → integration/pi1-s2. Story prerequisites: STRY0020042;STRY0020069;N-LEAD;N-GL;N-TAX;STRY0020069-S2.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books invoices against approved contract fixture in S2. S3 People TimesheetApproved.v1 consumer uses billable units and immutable revision; separate payment/ledger calls.
Task-specific evidence for the following parent acceptance (where applicable): S2 fixture invoice posts once; G5 real event replay and corrected time revision do not duplicate invoice input; unauthorized entity denied.

### N-AR-T03 — Wire the authorized workflow, operator controls and exception handling for Order-to-cash and customer payment allocation

**Implementation instructions.** OUTCOME: Wire the authorized workflow, operator controls and exception handling for Order-to-cash and customer payment allocation: Order-to-cash and customer payment allocation
STORY: Order-to-cash and customer payment allocation
SCOPE: Implement contracts/rate cards, invoice generation incl approved timesheet/milestone, recurring drafts, tax, approval, post/send, credit note, receipt partial/multi-allocation and aging. Use contact model and shared ledger.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: STRY0020069;N-GL;N-TAX;STRY0020042
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: US/India invoice fixture posts AR/revenue/tax once; partial receipt updates outstanding; over-allocation denied; credit note and FX tested.
PLANNED PREDECESSOR: N-AR-T02

REVISED STORY GATES: STRY0020042;STRY0020069;N-LEAD;N-GL;N-TAX;STRY0020069-S2
HANDOFF: S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
LEARNING: Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R11 — Foreign invoice settlement, FX differences and revaluation.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.xero.com/us/accounting-software/use-multiple-currencies/

V4.1 TASK UPDATE — Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books invoices against approved contract fixture in S2. S3 People TimesheetApproved.v1 consumer uses billable units and immutable revision; separate payment/ledger calls.

**Done when.** Evidence for Wire the authorized workflow, operator controls and exception handling for Order-to-cash and customer payment allocation: Order-to-cash and customer payment allocation; applicable cases: US/India invoice fixture posts AR/revenue/tax once; partial receipt updates outstanding; over-allocation denied; credit note and FX tested.
Apply story integration scope: S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): S2 fixture invoice posts once; G5 real event replay and corrected time revision do not duplicate invoice input; unauthorized entity denied.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R11 — Foreign invoice settlement, FX differences and revaluation.

**Cross-module handoff.** S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.

S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
V4.1 owner: Books Finance. Books invoices against approved contract fixture in S2. S3 People TimesheetApproved.v1 consumer uses billable units and immutable revision; separate payment/ledger calls.

**Claude prompt.** Claude Code — N-AR-T03 / Wire the authorized workflow, operator controls and exception handling for Order-to-cash and customer payment allocation: Order-to-cash and customer payment allocation. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Implement contracts/rate cards, invoice generation incl approved timesheet/milestone, recurring drafts, tax, approval, post/send, credit note, receipt partial/multi-allocation and aging. Use contact model and shared ledger. For this task, demonstrate: US/India invoice fixture posts AR/revenue/tax once; partial receipt updates outstanding; over-allocation denied; credit note and FX tested.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Books — finance functional scope; Canonical financial behavior; V4 Blueprint Function Reuse Map.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R11 — Foreign invoice settlement, FX differences and revaluation.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.xero.com/us/accounting-software/use-multiple-currencies/
Respect updated story dependencies and handoff: S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
Branch feat/s2/books/n-ar; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-ar → integration/pi1-s2. Story prerequisites: STRY0020042;STRY0020069;N-LEAD;N-GL;N-TAX;STRY0020069-S2.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books invoices against approved contract fixture in S2. S3 People TimesheetApproved.v1 consumer uses billable units and immutable revision; separate payment/ledger calls.
Task-specific evidence for the following parent acceptance (where applicable): S2 fixture invoice posts once; G5 real event replay and corrected time revision do not duplicate invoice input; unauthorized entity denied.

### N-AR-T04 — Run the positive, boundary and denied scenarios for Order-to-cash and customer payment allocation: Order-to-cash and cus

**Implementation instructions.** OUTCOME: Run the positive, boundary and denied scenarios for Order-to-cash and customer payment allocation: Order-to-cash and customer payment allocation
STORY: Order-to-cash and customer payment allocation
SCOPE: Implement contracts/rate cards, invoice generation incl approved timesheet/milestone, recurring drafts, tax, approval, post/send, credit note, receipt partial/multi-allocation and aging. Use contact model and shared ledger.
TASK INSTRUCTIONS: Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run.

DEPENDENCIES: STRY0020069;N-GL;N-TAX;STRY0020042
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: US/India invoice fixture posts AR/revenue/tax once; partial receipt updates outstanding; over-allocation denied; credit note and FX tested.
PLANNED PREDECESSOR: N-AR-T03

REVISED STORY GATES: STRY0020042;STRY0020069;N-LEAD;N-GL;N-TAX;STRY0020069-S2
HANDOFF: S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
LEARNING: Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R11 — Foreign invoice settlement, FX differences and revaluation.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://supabase.com/docs/guides/database/postgres/testing-row-level-security
https://playwright.dev/docs/intro

V4.1 TASK UPDATE — Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books invoices against approved contract fixture in S2. S3 People TimesheetApproved.v1 consumer uses billable units and immutable revision; separate payment/ledger calls.

**Done when.** Evidence for Run the positive, boundary and denied scenarios for Order-to-cash and customer payment allocation: Order-to-cash and customer payment allocation; applicable cases: US/India invoice fixture posts AR/revenue/tax once; partial receipt updates outstanding; over-allocation denied; credit note and FX tested.
Apply story integration scope: S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): S2 fixture invoice posts once; G5 real event replay and corrected time revision do not duplicate invoice input; unauthorized entity denied.

**Reading and expected knowledge.** Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R11 — Foreign invoice settlement, FX differences and revaluation.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.

**Cross-module handoff.** S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.

S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
V4.1 owner: Books Finance. Books invoices against approved contract fixture in S2. S3 People TimesheetApproved.v1 consumer uses billable units and immutable revision; separate payment/ledger calls.

**Claude prompt.** Claude Code — N-AR-T04 / Run the positive, boundary and denied scenarios for Order-to-cash and customer payment allocation: Order-to-cash and customer payment allocation. Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run. Use this scope: Implement contracts/rate cards, invoice generation incl approved timesheet/milestone, recurring drafts, tax, approval, post/send, credit note, receipt partial/multi-allocation and aging. Use contact model and shared ledger. For this task, demonstrate: US/India invoice fixture posts AR/revenue/tax once; partial receipt updates outstanding; over-allocation denied; credit note and FX tested.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Books — finance functional scope; Canonical financial behavior; V4 Blueprint Function Reuse Map.; Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R11 — Foreign invoice settlement, FX differences and revaluation.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://supabase.com/docs/guides/database/postgres/testing-row-level-security
https://playwright.dev/docs/intro
Respect updated story dependencies and handoff: S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
Branch feat/s2/books/n-ar; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-ar → integration/pi1-s2. Story prerequisites: STRY0020042;STRY0020069;N-LEAD;N-GL;N-TAX;STRY0020069-S2.
Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books invoices against approved contract fixture in S2. S3 People TimesheetApproved.v1 consumer uses billable units and immutable revision; separate payment/ledger calls.
Task-specific evidence for the following parent acceptance (where applicable): S2 fixture invoice posts once; G5 real event replay and corrected time revision do not duplicate invoice input; unauthorized entity denied.

### N-AR-T05 — Record evidence, operational handoff and reviewer sign-off for Order-to-cash and customer payment allocation: Order-to-c

**Implementation instructions.** OUTCOME: Record evidence, operational handoff and reviewer sign-off for Order-to-cash and customer payment allocation: Order-to-cash and customer payment allocation
STORY: Order-to-cash and customer payment allocation
SCOPE: Implement contracts/rate cards, invoice generation incl approved timesheet/milestone, recurring drafts, tax, approval, post/send, credit note, receipt partial/multi-allocation and aging. Use contact model and shared ledger.
TASK INSTRUCTIONS: Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers.

DEPENDENCIES: STRY0020069;N-GL;N-TAX;STRY0020042
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: US/India invoice fixture posts AR/revenue/tax once; partial receipt updates outstanding; over-allocation denied; credit note and FX tested.
PLANNED PREDECESSOR: N-AR-T04

REVISED STORY GATES: STRY0020042;STRY0020069;N-LEAD;N-GL;N-TAX;STRY0020069-S2
HANDOFF: S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
LEARNING: Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R11 — Foreign invoice settlement, FX differences and revaluation.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.xero.com/us/accounting-software/use-multiple-currencies/

V4.1 TASK UPDATE — Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books invoices against approved contract fixture in S2. S3 People TimesheetApproved.v1 consumer uses billable units and immutable revision; separate payment/ledger calls.

**Done when.** Evidence for Record evidence, operational handoff and reviewer sign-off for Order-to-cash and customer payment allocation: Order-to-cash and customer payment allocation; applicable cases: US/India invoice fixture posts AR/revenue/tax once; partial receipt updates outstanding; over-allocation denied; credit note and FX tested.
Apply story integration scope: S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): S2 fixture invoice posts once; G5 real event replay and corrected time revision do not duplicate invoice input; unauthorized entity denied.

**Reading and expected knowledge.** Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R11 — Foreign invoice settlement, FX differences and revaluation.

**Cross-module handoff.** S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.

S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
V4.1 owner: Books Finance. Books invoices against approved contract fixture in S2. S3 People TimesheetApproved.v1 consumer uses billable units and immutable revision; separate payment/ledger calls.

**Claude prompt.** Claude Code — N-AR-T05 / Record evidence, operational handoff and reviewer sign-off for Order-to-cash and customer payment allocation: Order-to-cash and customer payment allocation. Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers. Use this scope: Implement contracts/rate cards, invoice generation incl approved timesheet/milestone, recurring drafts, tax, approval, post/send, credit note, receipt partial/multi-allocation and aging. Use contact model and shared ledger. For this task, demonstrate: US/India invoice fixture posts AR/revenue/tax once; partial receipt updates outstanding; over-allocation denied; credit note and FX tested.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: Books — finance functional scope; Canonical financial behavior; V4 Blueprint Function Reuse Map.; Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R08 — Migration date, customer/vendor balances, inventory and control-account reconciliation.
R11 — Foreign invoice settlement, FX differences and revaluation.
https://www.zoho.com/us/books/help/home/
https://www.zoho.com/us/books/help/settings/opening-balances.html
https://www.xero.com/us/accounting-software/use-multiple-currencies/
Respect updated story dependencies and handoff: S2 scope: build AR invoice/receipt/posting, recurring/milestone and approved-time consumer using synthetic approved-time contract fixtures. Real People approval-to-invoice integration is N-TIME in S3; do not claim it complete here.
Branch feat/s2/books/n-ar; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-ar → integration/pi1-s2. Story prerequisites: STRY0020042;STRY0020069;N-LEAD;N-GL;N-TAX;STRY0020069-S2.
Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Books invoices against approved contract fixture in S2. S3 People TimesheetApproved.v1 consumer uses billable units and immutable revision; separate payment/ledger calls.
Task-specific evidence for the following parent acceptance (where applicable): S2 fixture invoice posts once; G5 real event replay and corrected time revision do not duplicate invoice input; unauthorized entity denied.
