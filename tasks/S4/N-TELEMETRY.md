# N-TELEMETRY — Privacy-aware product intelligence

| Field | Value |
|---|---|
| Story key (= ServiceNow number = branch suffix = PR title prefix) | `N-TELEMETRY` — CREATE in ServiceNow first, then record the number |
| Sprint · points | S4 · 5 (1 point = 6 hours) |
| Service · lane | reporting · Reporting |
| Branch → merge target | `feat/s4/reporting/n-telemetry` → `integration/pi1-s4` |
| Integration gates | G8 |
| Epic · theme | Role dashboards & product intelligence · Record to report & intelligence |
| Execution order · wave | 90 · S4.01 |

> ⚠️ 5 points is above the squad's 3-point story limit. Ask your lead which tasks to take first; do not start the whole story as one unit.

## Depends on

| Story | Title | Owner | Sprint | Handling |
|---|---|---|---|---|
| `STRY0020036` | Protect employee personal data and export paths | DTS-DEV-People | S1 | ↗ other squad: use its contract/mock |
| `N-LICENSE` | License capacity and entitlement setup | DTS-DEV-Platform | S1 | ↗ other squad: use its contract/mock |

## Description and scope

As a Product owner, I want privacy-aware product intelligence, so the corresponding Druthion business workflow is reliable and secure.

IMPLEMENTATION: Capture pseudonymized tenant tier/industry, feature and agent usage, failures, latency, cost and adoption; separate product metrics from customer financial data; retention/consent controls.

DEPENDENCIES: STRY0020036;N-LICENSE
THEME: Record to report & intelligence | EPIC: Role dashboards & product intelligence | FLOW: 4 | SPRINT: 4
TASKS: N-TELEMETRY-T01 — Inventory exact existing implementation and approve design for Privacy-aware product intelligence: Privacy-aware product intelligence
N-TELEMETRY-T02 — Capture pseudonymized tenant tier/industry, feature and agent usage, failures, latency, cost and adoption: Privacy-aware product intelligence
N-TELEMETRY-T03 — separate product metrics from customer financial data; retention/consent controls: Privacy-aware product intelligence
N-TELEMETRY-T04 — Run the positive, boundary and denied scenarios for Privacy-aware product intelligence: Privacy-aware product intelligence
N-TELEMETRY-T05 — Record evidence, operational handoff and reviewer sign-off for Privacy-aware product intelligence: Privacy-aware product intelligence

GUARDRAILS: Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes.

EXECUTION / HANDOFF: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
BRANCH: feat/s4/reporting/n-telemetry → integration/pi1-s4
READ: V5 Flow 4; V4 Blueprint Functional UI; Country Compliance; Target Tables.

V4.1 MICROservices — V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

## Acceptance criteria

No raw payroll/PII in events; tier aggregation correct; opt-out and retention policy tested; actionable feature usage dashboard.

V4.1 ACCEPTANCE — Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

## Handoff / completion boundary

Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Reporting. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

## Architecture reference

V5 Flow 4; V4 Blueprint Functional UI; Country Compliance; Target Tables.

V4.1 Microservices Interface and Role Privilege Plan, section 7; service ownership, contracts and deployment.

## What to study

R05 — ASVS 5.0 verification requirements; access, session, data and API testing.
R27 — Separate protected field access from row access; verify projections and exports.
R02 — USING/WITH CHECK, authenticated identity, grants and indexes; test every tenant operation.

## Learning references

https://owasp.org/projects/asvs
https://supabase.com/docs/guides/database/postgres/column-level-security
https://supabase.com/docs/guides/database/postgres/row-level-security

## Claude implementation prompt

Implement N-TELEMETRY — Privacy-aware product intelligence only after dependencies pass. Capture pseudonymized tenant tier/industry, feature and agent usage, failures, latency, cost and adoption; separate product metrics from customer financial data; retention/consent controls. Acceptance: No raw payroll/PII in events; tier aggregation correct; opt-out and retention policy tested; actionable feature usage dashboard. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return implementation plan, exact existing/new objects, UI states where relevant, seed changes, test evidence and blockers.
Use updated dependency gate: STRY0020036;N-LICENSE. Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Read V5 Flow 4; V4 Blueprint Functional UI; Country Compliance; Target Tables. and https://owasp.org/projects/asvs
https://supabase.com/docs/guides/database/postgres/column-level-security
https://supabase.com/docs/guides/database/postgres/row-level-security. Return source-based notes, exact contracts, negative cases and PR evidence.

V4.1 OVERRIDES EARLIER ARCHITECTURE/BRANCH/ENVIRONMENT INSTRUCTIONS.
Branch: feat/s4/reporting/n-telemetry → integration/pi1-s4
Prerequisites: STRY0020036;N-LICENSE
V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Acceptance: Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

## Tasks

| Task | Type | Title | Predecessors |
|---|---|---|---|
| `N-TELEMETRY-T01` | Spike | Inventory exact existing implementation and approve design for Privacy-aware product intelligence: Privacy-aware product intelligence | N-LICENSE;STRY0020036 |
| `N-TELEMETRY-T02` | Development | Capture pseudonymized tenant tier/industry, feature and agent usage, failures, latency, cost and adoption: Privacy-aware product intelligence | N-TELEMETRY-T01 |
| `N-TELEMETRY-T03` | Development | separate product metrics from customer financial data; retention/consent controls: Privacy-aware product intelligence | N-TELEMETRY-T02 |
| `N-TELEMETRY-T04` | Test | Run the positive, boundary and denied scenarios for Privacy-aware product intelligence: Privacy-aware product intelligence | N-TELEMETRY-T03 |
| `N-TELEMETRY-T05` | Documentation | Record evidence, operational handoff and reviewer sign-off for Privacy-aware product intelligence: Privacy-aware product intelligence | N-TELEMETRY-T04 |

### N-TELEMETRY-T01 — Inventory exact existing implementation and approve design for Privacy-aware product intelligence: Privacy-aware product

**Implementation instructions.** OUTCOME: Inventory exact existing implementation and approve design for Privacy-aware product intelligence: Privacy-aware product intelligence
STORY: Privacy-aware product intelligence
SCOPE: Capture pseudonymized tenant tier/industry, feature and agent usage, failures, latency, cost and adoption; separate product metrics from customer financial data; retention/consent controls.
TASK INSTRUCTIONS: Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code.

DEPENDENCIES: N-LICENSE;STRY0020036
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: No raw payroll/PII in events; tier aggregation correct; opt-out and retention policy tested; actionable feature usage dashboard.
PLANNED PREDECESSOR: N-LICENSE;STRY0020036

REVISED STORY GATES: STRY0020036;N-LICENSE
HANDOFF: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R05 — ASVS 5.0 verification requirements; access, session, data and API testing.
R27 — Separate protected field access from row access; verify projections and exports.
R02 — USING/WITH CHECK, authenticated identity, grants and indexes; test every tenant operation.
REFERENCE URLS:
https://owasp.org/projects/asvs
https://supabase.com/docs/guides/database/postgres/column-level-security
https://supabase.com/docs/guides/database/postgres/row-level-security

V4.1 TASK UPDATE — Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for Inventory exact existing implementation and approve design for Privacy-aware product intelligence: Privacy-aware product intelligence; applicable cases: No raw payroll/PII in events; tier aggregation correct; opt-out and retention policy tested; actionable feature usage dashboard.
Apply story integration scope: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R05 — ASVS 5.0 verification requirements; access, session, data and API testing.
R27 — Separate protected field access from row access; verify projections and exports.
R02 — USING/WITH CHECK, authenticated identity, grants and indexes; test every tenant operation.

**Cross-module handoff.** Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Reporting. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-TELEMETRY-T01 / Inventory exact existing implementation and approve design for Privacy-aware product intelligence: Privacy-aware product intelligence. Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code. Use this scope: Capture pseudonymized tenant tier/industry, feature and agent usage, failures, latency, cost and adoption; separate product metrics from customer financial data; retention/consent controls. For this task, demonstrate: No raw payroll/PII in events; tier aggregation correct; opt-out and retention policy tested; actionable feature usage dashboard.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 4; V4 Blueprint Functional UI; Country Compliance; Target Tables.; Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R05 — ASVS 5.0 verification requirements; access, session, data and API testing.
R27 — Separate protected field access from row access; verify projections and exports.
R02 — USING/WITH CHECK, authenticated identity, grants and indexes; test every tenant operation.
https://owasp.org/projects/asvs
https://supabase.com/docs/guides/database/postgres/column-level-security
https://supabase.com/docs/guides/database/postgres/row-level-security
Respect updated story dependencies and handoff: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/reporting/n-telemetry; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/reporting/n-telemetry → integration/pi1-s4. Story prerequisites: STRY0020036;N-LICENSE.
Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

### N-TELEMETRY-T02 — Capture pseudonymized tenant tier/industry, feature and agent usage, failures, latency, cost and adoption: Privacy-aware

**Implementation instructions.** OUTCOME: Capture pseudonymized tenant tier/industry, feature and agent usage, failures, latency, cost and adoption: Privacy-aware product intelligence
STORY: Privacy-aware product intelligence
SCOPE: Capture pseudonymized tenant tier/industry, feature and agent usage, failures, latency, cost and adoption; separate product metrics from customer financial data; retention/consent controls.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: N-LICENSE;STRY0020036
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: No raw payroll/PII in events; tier aggregation correct; opt-out and retention policy tested; actionable feature usage dashboard.
PLANNED PREDECESSOR: N-TELEMETRY-T01

REVISED STORY GATES: STRY0020036;N-LICENSE
HANDOFF: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R05 — ASVS 5.0 verification requirements; access, session, data and API testing.
R27 — Separate protected field access from row access; verify projections and exports.
R02 — USING/WITH CHECK, authenticated identity, grants and indexes; test every tenant operation.
REFERENCE URLS:
https://owasp.org/projects/asvs
https://supabase.com/docs/guides/database/postgres/column-level-security
https://supabase.com/docs/guides/database/postgres/row-level-security

V4.1 TASK UPDATE — Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for Capture pseudonymized tenant tier/industry, feature and agent usage, failures, latency, cost and adoption: Privacy-aware product intelligence; applicable cases: No raw payroll/PII in events; tier aggregation correct; opt-out and retention policy tested; actionable feature usage dashboard.
Apply story integration scope: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R05 — ASVS 5.0 verification requirements; access, session, data and API testing.
R27 — Separate protected field access from row access; verify projections and exports.
R02 — USING/WITH CHECK, authenticated identity, grants and indexes; test every tenant operation.

**Cross-module handoff.** Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Reporting. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-TELEMETRY-T02 / Capture pseudonymized tenant tier/industry, feature and agent usage, failures, latency, cost and adoption: Privacy-aware product intelligence. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Capture pseudonymized tenant tier/industry, feature and agent usage, failures, latency, cost and adoption; separate product metrics from customer financial data; retention/consent controls. For this task, demonstrate: No raw payroll/PII in events; tier aggregation correct; opt-out and retention policy tested; actionable feature usage dashboard.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 4; V4 Blueprint Functional UI; Country Compliance; Target Tables.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R05 — ASVS 5.0 verification requirements; access, session, data and API testing.
R27 — Separate protected field access from row access; verify projections and exports.
R02 — USING/WITH CHECK, authenticated identity, grants and indexes; test every tenant operation.
https://owasp.org/projects/asvs
https://supabase.com/docs/guides/database/postgres/column-level-security
https://supabase.com/docs/guides/database/postgres/row-level-security
Respect updated story dependencies and handoff: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/reporting/n-telemetry; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/reporting/n-telemetry → integration/pi1-s4. Story prerequisites: STRY0020036;N-LICENSE.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

### N-TELEMETRY-T03 — separate product metrics from customer financial data; retention/consent controls: Privacy-aware product intelligence

**Implementation instructions.** OUTCOME: separate product metrics from customer financial data; retention/consent controls: Privacy-aware product intelligence
STORY: Privacy-aware product intelligence
SCOPE: Capture pseudonymized tenant tier/industry, feature and agent usage, failures, latency, cost and adoption; separate product metrics from customer financial data; retention/consent controls.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: N-LICENSE;STRY0020036
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: No raw payroll/PII in events; tier aggregation correct; opt-out and retention policy tested; actionable feature usage dashboard.
PLANNED PREDECESSOR: N-TELEMETRY-T02

REVISED STORY GATES: STRY0020036;N-LICENSE
HANDOFF: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R05 — ASVS 5.0 verification requirements; access, session, data and API testing.
R27 — Separate protected field access from row access; verify projections and exports.
R02 — USING/WITH CHECK, authenticated identity, grants and indexes; test every tenant operation.
REFERENCE URLS:
https://owasp.org/projects/asvs
https://supabase.com/docs/guides/database/postgres/column-level-security
https://supabase.com/docs/guides/database/postgres/row-level-security

V4.1 TASK UPDATE — Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for separate product metrics from customer financial data; retention/consent controls: Privacy-aware product intelligence; applicable cases: No raw payroll/PII in events; tier aggregation correct; opt-out and retention policy tested; actionable feature usage dashboard.
Apply story integration scope: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R05 — ASVS 5.0 verification requirements; access, session, data and API testing.
R27 — Separate protected field access from row access; verify projections and exports.
R02 — USING/WITH CHECK, authenticated identity, grants and indexes; test every tenant operation.

**Cross-module handoff.** Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Reporting. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-TELEMETRY-T03 / separate product metrics from customer financial data; retention/consent controls: Privacy-aware product intelligence. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Capture pseudonymized tenant tier/industry, feature and agent usage, failures, latency, cost and adoption; separate product metrics from customer financial data; retention/consent controls. For this task, demonstrate: No raw payroll/PII in events; tier aggregation correct; opt-out and retention policy tested; actionable feature usage dashboard.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 4; V4 Blueprint Functional UI; Country Compliance; Target Tables.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R05 — ASVS 5.0 verification requirements; access, session, data and API testing.
R27 — Separate protected field access from row access; verify projections and exports.
R02 — USING/WITH CHECK, authenticated identity, grants and indexes; test every tenant operation.
https://owasp.org/projects/asvs
https://supabase.com/docs/guides/database/postgres/column-level-security
https://supabase.com/docs/guides/database/postgres/row-level-security
Respect updated story dependencies and handoff: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/reporting/n-telemetry; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/reporting/n-telemetry → integration/pi1-s4. Story prerequisites: STRY0020036;N-LICENSE.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

### N-TELEMETRY-T04 — Run the positive, boundary and denied scenarios for Privacy-aware product intelligence: Privacy-aware product intelligen

**Implementation instructions.** OUTCOME: Run the positive, boundary and denied scenarios for Privacy-aware product intelligence: Privacy-aware product intelligence
STORY: Privacy-aware product intelligence
SCOPE: Capture pseudonymized tenant tier/industry, feature and agent usage, failures, latency, cost and adoption; separate product metrics from customer financial data; retention/consent controls.
TASK INSTRUCTIONS: Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run.

DEPENDENCIES: N-LICENSE;STRY0020036
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: No raw payroll/PII in events; tier aggregation correct; opt-out and retention policy tested; actionable feature usage dashboard.
PLANNED PREDECESSOR: N-TELEMETRY-T03

REVISED STORY GATES: STRY0020036;N-LICENSE
HANDOFF: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R05 — ASVS 5.0 verification requirements; access, session, data and API testing.
R27 — Separate protected field access from row access; verify projections and exports.
R02 — USING/WITH CHECK, authenticated identity, grants and indexes; test every tenant operation.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.
REFERENCE URLS:
https://owasp.org/projects/asvs
https://supabase.com/docs/guides/database/postgres/column-level-security
https://supabase.com/docs/guides/database/postgres/row-level-security
https://supabase.com/docs/guides/database/postgres/testing-row-level-security
https://playwright.dev/docs/intro

V4.1 TASK UPDATE — Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for Run the positive, boundary and denied scenarios for Privacy-aware product intelligence: Privacy-aware product intelligence; applicable cases: No raw payroll/PII in events; tier aggregation correct; opt-out and retention policy tested; actionable feature usage dashboard.
Apply story integration scope: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R05 — ASVS 5.0 verification requirements; access, session, data and API testing.
R27 — Separate protected field access from row access; verify projections and exports.
R02 — USING/WITH CHECK, authenticated identity, grants and indexes; test every tenant operation.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.

**Cross-module handoff.** Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Reporting. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-TELEMETRY-T04 / Run the positive, boundary and denied scenarios for Privacy-aware product intelligence: Privacy-aware product intelligence. Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run. Use this scope: Capture pseudonymized tenant tier/industry, feature and agent usage, failures, latency, cost and adoption; separate product metrics from customer financial data; retention/consent controls. For this task, demonstrate: No raw payroll/PII in events; tier aggregation correct; opt-out and retention policy tested; actionable feature usage dashboard.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 4; V4 Blueprint Functional UI; Country Compliance; Target Tables.; Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R05 — ASVS 5.0 verification requirements; access, session, data and API testing.
R27 — Separate protected field access from row access; verify projections and exports.
R02 — USING/WITH CHECK, authenticated identity, grants and indexes; test every tenant operation.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.
https://owasp.org/projects/asvs
https://supabase.com/docs/guides/database/postgres/column-level-security
https://supabase.com/docs/guides/database/postgres/row-level-security
https://supabase.com/docs/guides/database/postgres/testing-row-level-security
https://playwright.dev/docs/intro
Respect updated story dependencies and handoff: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/reporting/n-telemetry; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/reporting/n-telemetry → integration/pi1-s4. Story prerequisites: STRY0020036;N-LICENSE.
Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

### N-TELEMETRY-T05 — Record evidence, operational handoff and reviewer sign-off for Privacy-aware product intelligence: Privacy-aware product

**Implementation instructions.** OUTCOME: Record evidence, operational handoff and reviewer sign-off for Privacy-aware product intelligence: Privacy-aware product intelligence
STORY: Privacy-aware product intelligence
SCOPE: Capture pseudonymized tenant tier/industry, feature and agent usage, failures, latency, cost and adoption; separate product metrics from customer financial data; retention/consent controls.
TASK INSTRUCTIONS: Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers.

DEPENDENCIES: N-LICENSE;STRY0020036
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: No raw payroll/PII in events; tier aggregation correct; opt-out and retention policy tested; actionable feature usage dashboard.
PLANNED PREDECESSOR: N-TELEMETRY-T04

REVISED STORY GATES: STRY0020036;N-LICENSE
HANDOFF: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R05 — ASVS 5.0 verification requirements; access, session, data and API testing.
R27 — Separate protected field access from row access; verify projections and exports.
R02 — USING/WITH CHECK, authenticated identity, grants and indexes; test every tenant operation.
REFERENCE URLS:
https://owasp.org/projects/asvs
https://supabase.com/docs/guides/database/postgres/column-level-security
https://supabase.com/docs/guides/database/postgres/row-level-security

V4.1 TASK UPDATE — Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for Record evidence, operational handoff and reviewer sign-off for Privacy-aware product intelligence: Privacy-aware product intelligence; applicable cases: No raw payroll/PII in events; tier aggregation correct; opt-out and retention policy tested; actionable feature usage dashboard.
Apply story integration scope: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R05 — ASVS 5.0 verification requirements; access, session, data and API testing.
R27 — Separate protected field access from row access; verify projections and exports.
R02 — USING/WITH CHECK, authenticated identity, grants and indexes; test every tenant operation.

**Cross-module handoff.** Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Reporting. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-TELEMETRY-T05 / Record evidence, operational handoff and reviewer sign-off for Privacy-aware product intelligence: Privacy-aware product intelligence. Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers. Use this scope: Capture pseudonymized tenant tier/industry, feature and agent usage, failures, latency, cost and adoption; separate product metrics from customer financial data; retention/consent controls. For this task, demonstrate: No raw payroll/PII in events; tier aggregation correct; opt-out and retention policy tested; actionable feature usage dashboard.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V5 Flow 4; V4 Blueprint Functional UI; Country Compliance; Target Tables.; Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R05 — ASVS 5.0 verification requirements; access, session, data and API testing.
R27 — Separate protected field access from row access; verify projections and exports.
R02 — USING/WITH CHECK, authenticated identity, grants and indexes; test every tenant operation.
https://owasp.org/projects/asvs
https://supabase.com/docs/guides/database/postgres/column-level-security
https://supabase.com/docs/guides/database/postgres/row-level-security
Respect updated story dependencies and handoff: Use Reporting ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s4/reporting/n-telemetry; merge via PR into integration/pi1-s4.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s4/reporting/n-telemetry → integration/pi1-s4. Story prerequisites: STRY0020036;N-LICENSE.
Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Reporting. Data boundary: authorized projections; separate product telemetry. Candidate API: /v1/reports; /v1/metrics.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.
