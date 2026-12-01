# N-KPI — Role dashboards and industry KPI catalog

| Field | Value |
|---|---|
| Story key (= ServiceNow number = branch suffix = PR title prefix) | `N-KPI` — CREATE in ServiceNow first, then record the number |
| Sprint · points | S4 · 5 (1 point = 6 hours) |
| Service · lane | reporting · Reporting |
| Branch → merge target | `feat/s4/reporting/n-kpi` → `integration/pi1-s4` |
| Integration gates | G8 |
| Epic · theme | Role dashboards & product intelligence · Record to report & intelligence |
| Execution order · wave | 93 · S4.03 |

> ⚠️ 5 points is above the squad's 3-point story limit. Ask your lead which tasks to take first; do not start the whole story as one unit.

## Depends on

| Story | Title | Owner | Sprint | Handling |
|---|---|---|---|---|
| `STRY0020019-S2` | ATS functional spec, architecture and known fixes — Sprint 2 integration & evidence | DTS-DEV-People | S2 | ↗ other squad: use its contract/mock |
| `N-TIME` | Leave, time and payroll/billing handoff | DTS-DEV-People | S3 | ↗ other squad: use its contract/mock |
| `N-LMS` | Learning catalog, enrollment and compliance training | DTS-DEV-People | S3 | ↗ other squad: use its contract/mock |
| `N-EXIT` | Offboarding, settlement and alumni | DTS-DEV-People | S3 | ↗ other squad: use its contract/mock |
| `N-REPORT` | Financial statements and close workbench | DTS-DEV-Books | S4 | same squad |
| `N-FX` | Multi-entity FX and consolidation | DTS-DEV-Books | S4 | same squad |

## Description and scope

As a Business owner, I want role dashboards and industry kpi catalog, so the corresponding Druthion business workflow is reliable and secure.

IMPLEMENTATION: Define metric formula, source, period, entity, currency and role for Finance, HR, ATS, LMS, IT utilization/bench/project margin and compliance; future manufacturing OEE/WIP, construction job cost, retail POS/margin. Only implement available data.

DEPENDENCIES: STRY0020019-S2;N-TIME;N-LMS;N-EXIT;N-REPORT;N-FX
THEME: Record to report & intelligence | EPIC: Role dashboards & product intelligence | FLOW: 4 | SPRINT: 4
TASKS: N-KPI-T01 — Inventory exact existing implementation and approve design for Role dashboards and industry KPI catalog: Role dashboards and industry KPI catalog
N-KPI-T02 — Define metric formula, source, period, entity, currency and role for Finance, HR, ATS, LMS, IT utilization/bench/project margin and compliance: Role das...
N-KPI-T03 — future manufacturing OEE/WIP, construction job cost, retail POS/margin. Only implement available data: Role dashboards and industry KPI catalog
N-KPI-T04 — Run the positive, boundary and denied scenarios for Role dashboards and industry KPI catalog: Role dashboards and industry KPI catalog
N-KPI-T05 — Record evidence, operational handoff and reviewer sign-off for Role dashboards and industry KPI catalog: Role dashboards and industry KPI catalog

GUARDRAILS: Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes.

EXECUTION / HANDOFF: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
BRANCH: feat/s4/reporting/n-kpi → integration/pi1-s4
READ: V5 Flow 4; V4 Blueprint Functional UI; Country Compliance; Target Tables.

V4.1 MICROservices — V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

## Acceptance criteria

KPIs reconcile to fixture sources; restricted aggregate cannot leak salary; entity switch changes data; future unsupported metrics marked unavailable; responsive UI.

V4.1 ACCEPTANCE — Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

## Handoff / completion boundary

Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Reporting. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

## Architecture reference

V5 Flow 4; V4 Blueprint Functional UI; Country Compliance; Target Tables.

V4.1 Microservices Interface and Role Privilege Plan, section 7; service ownership, contracts and deployment.

## What to study

R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R11 — Foreign invoice settlement, FX differences and revaluation.
R22 — Enrollment, validity, recertification and completion evidence.

## Learning references

https://www.zoho.com/us/books/help/home/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.moodle.org/400/en/Certifications

## Claude implementation prompt

Implement N-KPI — Role dashboards and industry KPI catalog only after dependencies pass. Define metric formula, source, period, entity, currency and role for Finance, HR, ATS, LMS, IT utilization/bench/project margin and compliance; future manufacturing OEE/WIP, construction job cost, retail POS/margin. Only implement available data. Acceptance: KPIs reconcile to fixture sources; restricted aggregate cannot leak salary; entity switch changes data; future unsupported metrics marked unavailable; responsive UI. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return implementation plan, exact existing/new objects, UI states where relevant, seed changes, test evidence and blockers.
Use updated dependency gate: STRY0020019-S2;N-TIME;N-LMS;N-EXIT;N-REPORT;N-FX. Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Read V5 Flow 4; V4 Blueprint Functional UI; Country Compliance; Target Tables. and https://www.zoho.com/us/books/help/home/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.moodle.org/400/en/Certifications. Return source-based notes, exact contracts, negative cases and PR evidence.

V4.1 OVERRIDES EARLIER ARCHITECTURE/BRANCH/ENVIRONMENT INSTRUCTIONS.
Branch: feat/s4/reporting/n-kpi → integration/pi1-s4
Prerequisites: STRY0020019-S2;N-TIME;N-LMS;N-EXIT;N-REPORT;N-FX
V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Acceptance: Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

## Tasks

| Task | Type | Title | Predecessors |
|---|---|---|---|
| `N-KPI-T01` | Spike | Inventory exact existing implementation and approve design for Role dashboards and industry KPI catalog: Role dashboards and industry KPI catalog | N-EXIT;N-FX;N-LMS;N-REPORT;N-TIME;STRY0020019-S2 |
| `N-KPI-T02` | Development | Define metric formula, source, period, entity, currency and role for Finance, HR, ATS, LMS, IT utilization/bench/project margin and compliance: Role das... | N-KPI-T01 |
| `N-KPI-T03` | Development | future manufacturing OEE/WIP, construction job cost, retail POS/margin. Only implement available data: Role dashboards and industry KPI catalog | N-KPI-T02 |
| `N-KPI-T04` | Test | Run the positive, boundary and denied scenarios for Role dashboards and industry KPI catalog: Role dashboards and industry KPI catalog | N-KPI-T03 |
| `N-KPI-T05` | Documentation | Record evidence, operational handoff and reviewer sign-off for Role dashboards and industry KPI catalog: Role dashboards and industry KPI catalog | N-KPI-T04 |

### N-KPI-T01 — Inventory exact existing implementation and approve design for Role dashboards and industry KPI catalog: Role dashboards

**Implementation instructions.** OUTCOME: Inventory exact existing implementation and approve design for Role dashboards and industry KPI catalog: Role dashboards and industry KPI catalog
STORY: Role dashboards and industry KPI catalog
SCOPE: Define metric formula, source, period, entity, currency and role for Finance, HR, ATS, LMS, IT utilization/bench/project margin and compliance; future manufacturing OEE/WIP, construction job cost, retail POS/margin. Only implement available data.
TASK INSTRUCTIONS: Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code.

DEPENDENCIES: N-REPORT;N-TIME;N-LMS;N-FX
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: KPIs reconcile to fixture sources; restricted aggregate cannot leak salary; entity switch changes data; future unsupported metrics marked unavailable; responsive UI.
PLANNED PREDECESSOR: N-REPORT;N-TIME;N-LMS;N-FX

REVISED STORY GATES: STRY0020019-S2;N-TIME;N-LMS;N-EXIT;N-REPORT;N-FX
HANDOFF: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R11 — Foreign invoice settlement, FX differences and revaluation.
R22 — Enrollment, validity, recertification and completion evidence.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.moodle.org/400/en/Certifications

V4.1 TASK UPDATE — Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for Inventory exact existing implementation and approve design for Role dashboards and industry KPI catalog: Role dashboards and industry KPI catalog; applicable cases: KPIs reconcile to fixture sources; restricted aggregate cannot leak salary; entity switch changes data; future unsupported metrics marked unavailable; responsive UI.
Apply story integration scope: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R11 — Foreign invoice settlement, FX differences and revaluation.
R22 — Enrollment, validity, recertification and completion evidence.

**Cross-module handoff.** Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Reporting. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-KPI-T01 / Inventory exact existing implementation and approve design for Role dashboards and industry KPI catalog: Role dashboards and industry KPI catalog. Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code. Use this scope: Define metric formula, source, period, entity, currency and role for Finance, HR, ATS, LMS, IT utilization/bench/project margin and compliance; future manufacturing OEE/WIP, construction job cost, retail POS/margin. Only implement available data. For this task, demonstrate: KPIs reconcile to fixture sources; restricted aggregate cannot leak salary; entity switch changes data; future unsupported metrics marked unavailable; responsive UI.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 4; V4 Blueprint Functional UI; Country Compliance; Target Tables.; Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R11 — Foreign invoice settlement, FX differences and revaluation.
R22 — Enrollment, validity, recertification and completion evidence.
https://www.zoho.com/us/books/help/home/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.moodle.org/400/en/Certifications
Respect updated story dependencies and handoff: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/reporting/n-kpi; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/reporting/n-kpi → integration/pi1-s4. Story prerequisites: STRY0020019-S2;N-TIME;N-LMS;N-EXIT;N-REPORT;N-FX.
Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

### N-KPI-T02 — Define metric formula, source, period, entity, currency and role for Finance, HR, ATS, LMS, IT utilization/bench/project

**Implementation instructions.** OUTCOME: Define metric formula, source, period, entity, currency and role for Finance, HR, ATS, LMS, IT utilization/bench/project margin and compliance: Role dashboards and industry KPI catalog
STORY: Role dashboards and industry KPI catalog
SCOPE: Define metric formula, source, period, entity, currency and role for Finance, HR, ATS, LMS, IT utilization/bench/project margin and compliance; future manufacturing OEE/WIP, construction job cost, retail POS/margin. Only implement available data.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: N-REPORT;N-TIME;N-LMS;N-FX
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: KPIs reconcile to fixture sources; restricted aggregate cannot leak salary; entity switch changes data; future unsupported metrics marked unavailable; responsive UI.
PLANNED PREDECESSOR: N-KPI-T01

REVISED STORY GATES: STRY0020019-S2;N-TIME;N-LMS;N-EXIT;N-REPORT;N-FX
HANDOFF: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R11 — Foreign invoice settlement, FX differences and revaluation.
R22 — Enrollment, validity, recertification and completion evidence.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.moodle.org/400/en/Certifications

V4.1 TASK UPDATE — Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for Define metric formula, source, period, entity, currency and role for Finance, HR, ATS, LMS, IT utilization/bench/project margin and compliance: Role dashboards and industry KPI catalog; applicable cases: KPIs reconcile to fixture sources; restricted aggregate cannot leak salary; entity switch changes data; future unsupported metrics marked unavailable; responsive UI.
Apply story integration scope: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R11 — Foreign invoice settlement, FX differences and revaluation.
R22 — Enrollment, validity, recertification and completion evidence.

**Cross-module handoff.** Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Reporting. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-KPI-T02 / Define metric formula, source, period, entity, currency and role for Finance, HR, ATS, LMS, IT utilization/bench/project margin and compliance: Role dashboards and industry KPI catalog. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Define metric formula, source, period, entity, currency and role for Finance, HR, ATS, LMS, IT utilization/bench/project margin and compliance; future manufacturing OEE/WIP, construction job cost, retail POS/margin. Only implement available data. For this task, demonstrate: KPIs reconcile to fixture sources; restricted aggregate cannot leak salary; entity switch changes data; future unsupported metrics marked unavailable; responsive UI.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 4; V4 Blueprint Functional UI; Country Compliance; Target Tables.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R11 — Foreign invoice settlement, FX differences and revaluation.
R22 — Enrollment, validity, recertification and completion evidence.
https://www.zoho.com/us/books/help/home/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.moodle.org/400/en/Certifications
Respect updated story dependencies and handoff: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/reporting/n-kpi; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/reporting/n-kpi → integration/pi1-s4. Story prerequisites: STRY0020019-S2;N-TIME;N-LMS;N-EXIT;N-REPORT;N-FX.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

### N-KPI-T03 — future manufacturing OEE/WIP, construction job cost, retail POS/margin. Only implement available data: Role dashboards a

**Implementation instructions.** OUTCOME: future manufacturing OEE/WIP, construction job cost, retail POS/margin. Only implement available data: Role dashboards and industry KPI catalog
STORY: Role dashboards and industry KPI catalog
SCOPE: Define metric formula, source, period, entity, currency and role for Finance, HR, ATS, LMS, IT utilization/bench/project margin and compliance; future manufacturing OEE/WIP, construction job cost, retail POS/margin. Only implement available data.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: N-REPORT;N-TIME;N-LMS;N-FX
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: KPIs reconcile to fixture sources; restricted aggregate cannot leak salary; entity switch changes data; future unsupported metrics marked unavailable; responsive UI.
PLANNED PREDECESSOR: N-KPI-T02

REVISED STORY GATES: STRY0020019-S2;N-TIME;N-LMS;N-EXIT;N-REPORT;N-FX
HANDOFF: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R11 — Foreign invoice settlement, FX differences and revaluation.
R22 — Enrollment, validity, recertification and completion evidence.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.moodle.org/400/en/Certifications

V4.1 TASK UPDATE — Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for future manufacturing OEE/WIP, construction job cost, retail POS/margin. Only implement available data: Role dashboards and industry KPI catalog; applicable cases: KPIs reconcile to fixture sources; restricted aggregate cannot leak salary; entity switch changes data; future unsupported metrics marked unavailable; responsive UI.
Apply story integration scope: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R11 — Foreign invoice settlement, FX differences and revaluation.
R22 — Enrollment, validity, recertification and completion evidence.

**Cross-module handoff.** Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Reporting. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-KPI-T03 / future manufacturing OEE/WIP, construction job cost, retail POS/margin. Only implement available data: Role dashboards and industry KPI catalog. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Define metric formula, source, period, entity, currency and role for Finance, HR, ATS, LMS, IT utilization/bench/project margin and compliance; future manufacturing OEE/WIP, construction job cost, retail POS/margin. Only implement available data. For this task, demonstrate: KPIs reconcile to fixture sources; restricted aggregate cannot leak salary; entity switch changes data; future unsupported metrics marked unavailable; responsive UI.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 4; V4 Blueprint Functional UI; Country Compliance; Target Tables.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R11 — Foreign invoice settlement, FX differences and revaluation.
R22 — Enrollment, validity, recertification and completion evidence.
https://www.zoho.com/us/books/help/home/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.moodle.org/400/en/Certifications
Respect updated story dependencies and handoff: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/reporting/n-kpi; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/reporting/n-kpi → integration/pi1-s4. Story prerequisites: STRY0020019-S2;N-TIME;N-LMS;N-EXIT;N-REPORT;N-FX.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

### N-KPI-T04 — Run the positive, boundary and denied scenarios for Role dashboards and industry KPI catalog: Role dashboards and indust

**Implementation instructions.** OUTCOME: Run the positive, boundary and denied scenarios for Role dashboards and industry KPI catalog: Role dashboards and industry KPI catalog
STORY: Role dashboards and industry KPI catalog
SCOPE: Define metric formula, source, period, entity, currency and role for Finance, HR, ATS, LMS, IT utilization/bench/project margin and compliance; future manufacturing OEE/WIP, construction job cost, retail POS/margin. Only implement available data.
TASK INSTRUCTIONS: Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run.

DEPENDENCIES: N-REPORT;N-TIME;N-LMS;N-FX
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: KPIs reconcile to fixture sources; restricted aggregate cannot leak salary; entity switch changes data; future unsupported metrics marked unavailable; responsive UI.
PLANNED PREDECESSOR: N-KPI-T03

REVISED STORY GATES: STRY0020019-S2;N-TIME;N-LMS;N-EXIT;N-REPORT;N-FX
HANDOFF: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R11 — Foreign invoice settlement, FX differences and revaluation.
R22 — Enrollment, validity, recertification and completion evidence.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.moodle.org/400/en/Certifications
https://supabase.com/docs/guides/database/postgres/testing-row-level-security
https://playwright.dev/docs/intro

V4.1 TASK UPDATE — Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for Run the positive, boundary and denied scenarios for Role dashboards and industry KPI catalog: Role dashboards and industry KPI catalog; applicable cases: KPIs reconcile to fixture sources; restricted aggregate cannot leak salary; entity switch changes data; future unsupported metrics marked unavailable; responsive UI.
Apply story integration scope: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R11 — Foreign invoice settlement, FX differences and revaluation.
R22 — Enrollment, validity, recertification and completion evidence.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.

**Cross-module handoff.** Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Reporting. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-KPI-T04 / Run the positive, boundary and denied scenarios for Role dashboards and industry KPI catalog: Role dashboards and industry KPI catalog. Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run. Use this scope: Define metric formula, source, period, entity, currency and role for Finance, HR, ATS, LMS, IT utilization/bench/project margin and compliance; future manufacturing OEE/WIP, construction job cost, retail POS/margin. Only implement available data. For this task, demonstrate: KPIs reconcile to fixture sources; restricted aggregate cannot leak salary; entity switch changes data; future unsupported metrics marked unavailable; responsive UI.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 4; V4 Blueprint Functional UI; Country Compliance; Target Tables.; Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R11 — Foreign invoice settlement, FX differences and revaluation.
R22 — Enrollment, validity, recertification and completion evidence.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.
https://www.zoho.com/us/books/help/home/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.moodle.org/400/en/Certifications
https://supabase.com/docs/guides/database/postgres/testing-row-level-security
https://playwright.dev/docs/intro
Respect updated story dependencies and handoff: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/reporting/n-kpi; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/reporting/n-kpi → integration/pi1-s4. Story prerequisites: STRY0020019-S2;N-TIME;N-LMS;N-EXIT;N-REPORT;N-FX.
Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

### N-KPI-T05 — Record evidence, operational handoff and reviewer sign-off for Role dashboards and industry KPI catalog: Role dashboards

**Implementation instructions.** OUTCOME: Record evidence, operational handoff and reviewer sign-off for Role dashboards and industry KPI catalog: Role dashboards and industry KPI catalog
STORY: Role dashboards and industry KPI catalog
SCOPE: Define metric formula, source, period, entity, currency and role for Finance, HR, ATS, LMS, IT utilization/bench/project margin and compliance; future manufacturing OEE/WIP, construction job cost, retail POS/margin. Only implement available data.
TASK INSTRUCTIONS: Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers.

DEPENDENCIES: N-REPORT;N-TIME;N-LMS;N-FX
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: KPIs reconcile to fixture sources; restricted aggregate cannot leak salary; entity switch changes data; future unsupported metrics marked unavailable; responsive UI.
PLANNED PREDECESSOR: N-KPI-T04

REVISED STORY GATES: STRY0020019-S2;N-TIME;N-LMS;N-EXIT;N-REPORT;N-FX
HANDOFF: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R11 — Foreign invoice settlement, FX differences and revaluation.
R22 — Enrollment, validity, recertification and completion evidence.
REFERENCE URLS:
https://www.zoho.com/us/books/help/home/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.moodle.org/400/en/Certifications

V4.1 TASK UPDATE — Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for Record evidence, operational handoff and reviewer sign-off for Role dashboards and industry KPI catalog: Role dashboards and industry KPI catalog; applicable cases: KPIs reconcile to fixture sources; restricted aggregate cannot leak salary; entity switch changes data; future unsupported metrics marked unavailable; responsive UI.
Apply story integration scope: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R11 — Foreign invoice settlement, FX differences and revaluation.
R22 — Enrollment, validity, recertification and completion evidence.

**Cross-module handoff.** Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Reporting. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-KPI-T05 / Record evidence, operational handoff and reviewer sign-off for Role dashboards and industry KPI catalog: Role dashboards and industry KPI catalog. Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers. Use this scope: Define metric formula, source, period, entity, currency and role for Finance, HR, ATS, LMS, IT utilization/bench/project margin and compliance; future manufacturing OEE/WIP, construction job cost, retail POS/margin. Only implement available data. For this task, demonstrate: KPIs reconcile to fixture sources; restricted aggregate cannot leak salary; entity switch changes data; future unsupported metrics marked unavailable; responsive UI.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 4; V4 Blueprint Functional UI; Country Compliance; Target Tables.; Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R09 — Navigate invoices, bills, payments, credit notes, chart of accounts, journals and financial reports; extract states and controls, not code.
R11 — Foreign invoice settlement, FX differences and revaluation.
R22 — Enrollment, validity, recertification and completion evidence.
https://www.zoho.com/us/books/help/home/
https://www.xero.com/us/accounting-software/use-multiple-currencies/
https://docs.moodle.org/400/en/Certifications
Respect updated story dependencies and handoff: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/reporting/n-kpi; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/reporting/n-kpi → integration/pi1-s4. Story prerequisites: STRY0020019-S2;N-TIME;N-LMS;N-EXIT;N-REPORT;N-FX.
Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.
