# N-LEAD — Lead to customer and contract handoff

| Field | Value |
|---|---|
| Story key (= ServiceNow number = branch suffix = PR title prefix) | `N-LEAD` — CREATE in ServiceNow first, then record the number |
| Sprint · points | S2 · 5 (1 point = 6 hours) |
| Service · lane | books · Books Finance |
| Branch → merge target | `feat/s2/books/n-lead` → `integration/pi1-s2` |
| Integration gates | G4 |
| Epic · theme | Lead, customer & contract conversion · Lead to customer |
| Execution order · wave | 59 · S2.04 |

> ⚠️ 5 points is above the squad's 3-point story limit. Ask your lead which tasks to take first; do not start the whole story as one unit.

## Depends on

| Story | Title | Owner | Sprint | Handling |
|---|---|---|---|---|
| `STRY0020042` | AR-01 shared contact model — database validation | DTS-DEV-Books | S1 | same squad |
| `N-SCOPE` | Assignment-bound entity scope and policy resolver | DTS-DEV-Platform | S1 | ↗ other squad: use its contract/mock |
| `STRY0020086-S2` | Registry-driven access management UI and ACLs — Sprint 2 integration & evidence | DTS-DEV-Platform | S2 | ↗ other squad: use its contract/mock |
| `STRY0020067-S2` | Organization creation and setup entry points — Sprint 2 integration & evidence | DTS-DEV-Platform | S2 | ↗ other squad: use its contract/mock |

## Description and scope

As a Account manager, I want lead to customer and contract handoff, so the corresponding Druthion business workflow is reliable and secure.

IMPLEMENTATION: Define lead/company/contact lifecycle, qualification, opportunity, quote/contract, conversion to customer and project; reuse shared party identity, prevent duplicate conversion; no new CRM tables without gap audit.

DEPENDENCIES: STRY0020042;N-SCOPE;STRY0020086-S2;STRY0020067-S2
THEME: Lead to customer | EPIC: Lead, customer & contract conversion | FLOW: 2/3 | SPRINT: 2
TASKS: N-LEAD-T01 — Inventory exact existing implementation and approve design for Lead to customer and contract handoff: Lead to customer and contract handoff
N-LEAD-T02 — Define lead/company/contact lifecycle, qualification, opportunity, quote/contract, conversion to customer and project: Lead to customer and contract han...
N-LEAD-T03 — reuse shared party identity, prevent duplicate conversion; no new CRM tables without gap audit: Lead to customer and contract handoff
N-LEAD-T04 — Run the positive, boundary and denied scenarios for Lead to customer and contract handoff: Lead to customer and contract handoff
N-LEAD-T05 — Record evidence, operational handoff and reviewer sign-off for Lead to customer and contract handoff: Lead to customer and contract handoff

GUARDRAILS: Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes.

EXECUTION / HANDOFF: G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
BRANCH: feat/s2/books/n-lead → integration/pi1-s2
READ: V4 Blueprint: Target Tables/Columns; Functional UI; Function Reuse Map; AR-01 story.

V4.1 MICROservices — V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

## Acceptance criteria

Qualified lead converted once, customer and contract link preserved; vendor/customer roles coexist; failed conversion rolls back; scoped customer visibility.
Integration / scope acceptance: G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.

V4.1 ACCEPTANCE — Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

## Handoff / completion boundary

G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
V4.1 owner: Books Finance. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

## Architecture reference

V4 Blueprint: Target Tables/Columns; Functional UI; Function Reuse Map; AR-01 story.

V4.1 Microservices Interface and Role Privilege Plan, section 7; service ownership, contracts and deployment.

## What to study

R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R19 — Candidate hired/offer accepted, mapping to employee/onboarding, attachment limits, handoff errors.

## Learning references

https://www.zoho.com/us/books/help/home/
https://help.zoho.com/portal/en/kb/recruit/integrations/zoho-apps/zoho-people/articles/integrating-with-zoho-people

## Claude implementation prompt

Implement N-LEAD — Lead to customer and contract handoff only after dependencies pass. Define lead/company/contact lifecycle, qualification, opportunity, quote/contract, conversion to customer and project; reuse shared party identity, prevent duplicate conversion; no new CRM tables without gap audit. Acceptance: Qualified lead converted once, customer and contract link preserved; vendor/customer roles coexist; failed conversion rolls back; scoped customer visibility. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return implementation plan, exact existing/new objects, UI states where relevant, seed changes, test evidence and blockers.
Use updated dependency gate: STRY0020042;N-SCOPE;STRY0020086-S2;STRY0020067-S2. G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
Read V4 Blueprint: Target Tables/Columns; Functional UI; Function Reuse Map; AR-01 story. and https://www.zoho.com/us/books/help/home/
https://help.zoho.com/portal/en/kb/recruit/integrations/zoho-apps/zoho-people/articles/integrating-with-zoho-people. Return source-based notes, exact contracts, negative cases and PR evidence.

V4.1 OVERRIDES EARLIER ARCHITECTURE/BRANCH/ENVIRONMENT INSTRUCTIONS.
Branch: feat/s2/books/n-lead → integration/pi1-s2
Prerequisites: STRY0020042;N-SCOPE;STRY0020086-S2;STRY0020067-S2
V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Acceptance: Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

## Tasks

| Task | Type | Title | Predecessors |
|---|---|---|---|
| `N-LEAD-T01` | Spike | Inventory exact existing implementation and approve design for Lead to customer and contract handoff: Lead to customer and contract handoff | N-SCOPE;STRY0020042;STRY0020067-S2;STRY0020086-S2 |
| `N-LEAD-T02` | Development | Define lead/company/contact lifecycle, qualification, opportunity, quote/contract, conversion to customer and project: Lead to customer and contract han... | N-LEAD-T01 |
| `N-LEAD-T03` | Development | reuse shared party identity, prevent duplicate conversion; no new CRM tables without gap audit: Lead to customer and contract handoff | N-LEAD-T02 |
| `N-LEAD-T04` | Test | Run the positive, boundary and denied scenarios for Lead to customer and contract handoff: Lead to customer and contract handoff | N-LEAD-T03 |
| `N-LEAD-T05` | Documentation | Record evidence, operational handoff and reviewer sign-off for Lead to customer and contract handoff: Lead to customer and contract handoff | N-LEAD-T04 |

### N-LEAD-T01 — Inventory exact existing implementation and approve design for Lead to customer and contract handoff: Lead to customer a

**Implementation instructions.** OUTCOME: Inventory exact existing implementation and approve design for Lead to customer and contract handoff: Lead to customer and contract handoff
STORY: Lead to customer and contract handoff
SCOPE: Define lead/company/contact lifecycle, qualification, opportunity, quote/contract, conversion to customer and project; reuse shared party identity, prevent duplicate conversion; no new CRM tables without gap audit.
TASK INSTRUCTIONS: Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code.

DEPENDENCIES: STRY0020042;N-SCOPE
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Qualified lead converted once, customer and contract link preserved; vendor/customer roles coexist; failed conversion rolls back; scoped customer visibility.
PLANNED PREDECESSOR: STRY0020042;N-SCOPE

REVISED STORY GATES: STRY0020042;N-SCOPE;STRY0020086-S2;STRY0020067-S2
HANDOFF: G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
LEARNING: Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R19 — Candidate hired/offer accepted, mapping to employee/onboarding, attachment limits, handoff errors.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://help.zoho.com/portal/en/kb/recruit/integrations/zoho-apps/zoho-people/articles/integrating-with-zoho-people

V4.1 TASK UPDATE — Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for Inventory exact existing implementation and approve design for Lead to customer and contract handoff: Lead to customer and contract handoff; applicable cases: Qualified lead converted once, customer and contract link preserved; vendor/customer roles coexist; failed conversion rolls back; scoped customer visibility.
Apply story integration scope: G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R19 — Candidate hired/offer accepted, mapping to employee/onboarding, attachment limits, handoff errors.

**Cross-module handoff.** G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.

G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
V4.1 owner: Books Finance. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-LEAD-T01 / Inventory exact existing implementation and approve design for Lead to customer and contract handoff: Lead to customer and contract handoff. Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code. Use this scope: Define lead/company/contact lifecycle, qualification, opportunity, quote/contract, conversion to customer and project; reuse shared party identity, prevent duplicate conversion; no new CRM tables without gap audit. For this task, demonstrate: Qualified lead converted once, customer and contract link preserved; vendor/customer roles coexist; failed conversion rolls back; scoped customer visibility.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Blueprint: Target Tables/Columns; Functional UI; Function Reuse Map; AR-01 story.; Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R19 — Candidate hired/offer accepted, mapping to employee/onboarding, attachment limits, handoff errors.
https://www.zoho.com/us/books/help/home/
https://help.zoho.com/portal/en/kb/recruit/integrations/zoho-apps/zoho-people/articles/integrating-with-zoho-people
Respect updated story dependencies and handoff: G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
Branch feat/s2/books/n-lead; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-lead → integration/pi1-s2. Story prerequisites: STRY0020042;N-SCOPE;STRY0020086-S2;STRY0020067-S2.
Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

### N-LEAD-T02 — Define lead/company/contact lifecycle, qualification, opportunity, quote/contract, conversion to customer and project: L

**Implementation instructions.** OUTCOME: Define lead/company/contact lifecycle, qualification, opportunity, quote/contract, conversion to customer and project: Lead to customer and contract handoff
STORY: Lead to customer and contract handoff
SCOPE: Define lead/company/contact lifecycle, qualification, opportunity, quote/contract, conversion to customer and project; reuse shared party identity, prevent duplicate conversion; no new CRM tables without gap audit.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: STRY0020042;N-SCOPE
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Qualified lead converted once, customer and contract link preserved; vendor/customer roles coexist; failed conversion rolls back; scoped customer visibility.
PLANNED PREDECESSOR: N-LEAD-T01

REVISED STORY GATES: STRY0020042;N-SCOPE;STRY0020086-S2;STRY0020067-S2
HANDOFF: G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
LEARNING: Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R19 — Candidate hired/offer accepted, mapping to employee/onboarding, attachment limits, handoff errors.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://help.zoho.com/portal/en/kb/recruit/integrations/zoho-apps/zoho-people/articles/integrating-with-zoho-people

V4.1 TASK UPDATE — Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for Define lead/company/contact lifecycle, qualification, opportunity, quote/contract, conversion to customer and project: Lead to customer and contract handoff; applicable cases: Qualified lead converted once, customer and contract link preserved; vendor/customer roles coexist; failed conversion rolls back; scoped customer visibility.
Apply story integration scope: G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R19 — Candidate hired/offer accepted, mapping to employee/onboarding, attachment limits, handoff errors.

**Cross-module handoff.** G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.

G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
V4.1 owner: Books Finance. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-LEAD-T02 / Define lead/company/contact lifecycle, qualification, opportunity, quote/contract, conversion to customer and project: Lead to customer and contract handoff. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Define lead/company/contact lifecycle, qualification, opportunity, quote/contract, conversion to customer and project; reuse shared party identity, prevent duplicate conversion; no new CRM tables without gap audit. For this task, demonstrate: Qualified lead converted once, customer and contract link preserved; vendor/customer roles coexist; failed conversion rolls back; scoped customer visibility.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Blueprint: Target Tables/Columns; Functional UI; Function Reuse Map; AR-01 story.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R19 — Candidate hired/offer accepted, mapping to employee/onboarding, attachment limits, handoff errors.
https://www.zoho.com/us/books/help/home/
https://help.zoho.com/portal/en/kb/recruit/integrations/zoho-apps/zoho-people/articles/integrating-with-zoho-people
Respect updated story dependencies and handoff: G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
Branch feat/s2/books/n-lead; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-lead → integration/pi1-s2. Story prerequisites: STRY0020042;N-SCOPE;STRY0020086-S2;STRY0020067-S2.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

### N-LEAD-T03 — reuse shared party identity, prevent duplicate conversion; no new CRM tables without gap audit: Lead to customer and con

**Implementation instructions.** OUTCOME: reuse shared party identity, prevent duplicate conversion; no new CRM tables without gap audit: Lead to customer and contract handoff
STORY: Lead to customer and contract handoff
SCOPE: Define lead/company/contact lifecycle, qualification, opportunity, quote/contract, conversion to customer and project; reuse shared party identity, prevent duplicate conversion; no new CRM tables without gap audit.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: STRY0020042;N-SCOPE
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Qualified lead converted once, customer and contract link preserved; vendor/customer roles coexist; failed conversion rolls back; scoped customer visibility.
PLANNED PREDECESSOR: N-LEAD-T02

REVISED STORY GATES: STRY0020042;N-SCOPE;STRY0020086-S2;STRY0020067-S2
HANDOFF: G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
LEARNING: Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R19 — Candidate hired/offer accepted, mapping to employee/onboarding, attachment limits, handoff errors.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://help.zoho.com/portal/en/kb/recruit/integrations/zoho-apps/zoho-people/articles/integrating-with-zoho-people

V4.1 TASK UPDATE — Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for reuse shared party identity, prevent duplicate conversion; no new CRM tables without gap audit: Lead to customer and contract handoff; applicable cases: Qualified lead converted once, customer and contract link preserved; vendor/customer roles coexist; failed conversion rolls back; scoped customer visibility.
Apply story integration scope: G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R19 — Candidate hired/offer accepted, mapping to employee/onboarding, attachment limits, handoff errors.

**Cross-module handoff.** G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.

G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
V4.1 owner: Books Finance. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-LEAD-T03 / reuse shared party identity, prevent duplicate conversion; no new CRM tables without gap audit: Lead to customer and contract handoff. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Define lead/company/contact lifecycle, qualification, opportunity, quote/contract, conversion to customer and project; reuse shared party identity, prevent duplicate conversion; no new CRM tables without gap audit. For this task, demonstrate: Qualified lead converted once, customer and contract link preserved; vendor/customer roles coexist; failed conversion rolls back; scoped customer visibility.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Blueprint: Target Tables/Columns; Functional UI; Function Reuse Map; AR-01 story.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R19 — Candidate hired/offer accepted, mapping to employee/onboarding, attachment limits, handoff errors.
https://www.zoho.com/us/books/help/home/
https://help.zoho.com/portal/en/kb/recruit/integrations/zoho-apps/zoho-people/articles/integrating-with-zoho-people
Respect updated story dependencies and handoff: G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
Branch feat/s2/books/n-lead; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-lead → integration/pi1-s2. Story prerequisites: STRY0020042;N-SCOPE;STRY0020086-S2;STRY0020067-S2.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

### N-LEAD-T04 — Run the positive, boundary and denied scenarios for Lead to customer and contract handoff: Lead to customer and contract

**Implementation instructions.** OUTCOME: Run the positive, boundary and denied scenarios for Lead to customer and contract handoff: Lead to customer and contract handoff
STORY: Lead to customer and contract handoff
SCOPE: Define lead/company/contact lifecycle, qualification, opportunity, quote/contract, conversion to customer and project; reuse shared party identity, prevent duplicate conversion; no new CRM tables without gap audit.
TASK INSTRUCTIONS: Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run.

DEPENDENCIES: STRY0020042;N-SCOPE
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Qualified lead converted once, customer and contract link preserved; vendor/customer roles coexist; failed conversion rolls back; scoped customer visibility.
PLANNED PREDECESSOR: N-LEAD-T03

REVISED STORY GATES: STRY0020042;N-SCOPE;STRY0020086-S2;STRY0020067-S2
HANDOFF: G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
LEARNING: Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R19 — Candidate hired/offer accepted, mapping to employee/onboarding, attachment limits, handoff errors.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://help.zoho.com/portal/en/kb/recruit/integrations/zoho-apps/zoho-people/articles/integrating-with-zoho-people
https://supabase.com/docs/guides/database/postgres/testing-row-level-security
https://playwright.dev/docs/intro

V4.1 TASK UPDATE — Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for Run the positive, boundary and denied scenarios for Lead to customer and contract handoff: Lead to customer and contract handoff; applicable cases: Qualified lead converted once, customer and contract link preserved; vendor/customer roles coexist; failed conversion rolls back; scoped customer visibility.
Apply story integration scope: G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R19 — Candidate hired/offer accepted, mapping to employee/onboarding, attachment limits, handoff errors.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.

**Cross-module handoff.** G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.

G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
V4.1 owner: Books Finance. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-LEAD-T04 / Run the positive, boundary and denied scenarios for Lead to customer and contract handoff: Lead to customer and contract handoff. Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run. Use this scope: Define lead/company/contact lifecycle, qualification, opportunity, quote/contract, conversion to customer and project; reuse shared party identity, prevent duplicate conversion; no new CRM tables without gap audit. For this task, demonstrate: Qualified lead converted once, customer and contract link preserved; vendor/customer roles coexist; failed conversion rolls back; scoped customer visibility.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Blueprint: Target Tables/Columns; Functional UI; Function Reuse Map; AR-01 story.; Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R19 — Candidate hired/offer accepted, mapping to employee/onboarding, attachment limits, handoff errors.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.
https://www.zoho.com/us/books/help/home/
https://help.zoho.com/portal/en/kb/recruit/integrations/zoho-apps/zoho-people/articles/integrating-with-zoho-people
https://supabase.com/docs/guides/database/postgres/testing-row-level-security
https://playwright.dev/docs/intro
Respect updated story dependencies and handoff: G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
Branch feat/s2/books/n-lead; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-lead → integration/pi1-s2. Story prerequisites: STRY0020042;N-SCOPE;STRY0020086-S2;STRY0020067-S2.
Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

### N-LEAD-T05 — Record evidence, operational handoff and reviewer sign-off for Lead to customer and contract handoff: Lead to customer a

**Implementation instructions.** OUTCOME: Record evidence, operational handoff and reviewer sign-off for Lead to customer and contract handoff: Lead to customer and contract handoff
STORY: Lead to customer and contract handoff
SCOPE: Define lead/company/contact lifecycle, qualification, opportunity, quote/contract, conversion to customer and project; reuse shared party identity, prevent duplicate conversion; no new CRM tables without gap audit.
TASK INSTRUCTIONS: Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers.

DEPENDENCIES: STRY0020042;N-SCOPE
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: Qualified lead converted once, customer and contract link preserved; vendor/customer roles coexist; failed conversion rolls back; scoped customer visibility.
PLANNED PREDECESSOR: N-LEAD-T04

REVISED STORY GATES: STRY0020042;N-SCOPE;STRY0020086-S2;STRY0020067-S2
HANDOFF: G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
LEARNING: Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R19 — Candidate hired/offer accepted, mapping to employee/onboarding, attachment limits, handoff errors.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://help.zoho.com/portal/en/kb/recruit/integrations/zoho-apps/zoho-people/articles/integrating-with-zoho-people

V4.1 TASK UPDATE — Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for Record evidence, operational handoff and reviewer sign-off for Lead to customer and contract handoff: Lead to customer and contract handoff; applicable cases: Qualified lead converted once, customer and contract link preserved; vendor/customer roles coexist; failed conversion rolls back; scoped customer visibility.
Apply story integration scope: G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R19 — Candidate hired/offer accepted, mapping to employee/onboarding, attachment limits, handoff errors.

**Cross-module handoff.** G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.

G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
V4.1 owner: Books Finance. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-LEAD-T05 / Record evidence, operational handoff and reviewer sign-off for Lead to customer and contract handoff: Lead to customer and contract handoff. Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers. Use this scope: Define lead/company/contact lifecycle, qualification, opportunity, quote/contract, conversion to customer and project; reuse shared party identity, prevent duplicate conversion; no new CRM tables without gap audit. For this task, demonstrate: Qualified lead converted once, customer and contract link preserved; vendor/customer roles coexist; failed conversion rolls back; scoped customer visibility.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Blueprint: Target Tables/Columns; Functional UI; Function Reuse Map; AR-01 story.; Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R19 — Candidate hired/offer accepted, mapping to employee/onboarding, attachment limits, handoff errors.
https://www.zoho.com/us/books/help/home/
https://help.zoho.com/portal/en/kb/recruit/integrations/zoho-apps/zoho-people/articles/integrating-with-zoho-people
Respect updated story dependencies and handoff: G4: publish tenant-scoped party/customer/contract IDs for Scout requisitions and People project assignment. Do not merge contacts across entities solely by name.
Branch feat/s2/books/n-lead; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-lead → integration/pi1-s2. Story prerequisites: STRY0020042;N-SCOPE;STRY0020086-S2;STRY0020067-S2.
Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.
