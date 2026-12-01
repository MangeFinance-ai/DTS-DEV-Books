# N-TAX — Effective-dated US sales/use and India GST/TDS setup

| Field | Value |
|---|---|
| Story key (= ServiceNow number = branch suffix = PR title prefix) | `N-TAX` — CREATE in ServiceNow first, then record the number |
| Sprint · points | S2 · 5 (1 point = 6 hours) |
| Service · lane | books · Books Finance |
| Branch → merge target | `feat/s2/books/n-tax` → `integration/pi1-s2` |
| Integration gates | G2 |
| Epic · theme | Tax & statutory compliance · Sign up to setup |
| Execution order · wave | 63 · S2.06 |

> ⚠️ 5 points is above the squad's 3-point story limit. Ask your lead which tasks to take first; do not start the whole story as one unit.

## Depends on

| Story | Title | Owner | Sprint | Handling |
|---|---|---|---|---|
| `N-SEED` | COA, accounting books, calendars and seed packs | DTS-DEV-Platform | S2 | ↗ other squad: use its contract/mock |

## Description and scope

As a Tax specialist, I want effective-dated us sales/use and india gst/tds setup, so the corresponding Druthion business workflow is reliable and secure.

IMPLEMENTATION: Model jurisdiction, registrations, nexus/place of supply, HSN/SAC, exemptions, rate and withholding versions; TaxTrace; use accountant-approved fixtures only, keep filing provider disabled.

DEPENDENCIES: N-SEED
THEME: Sign up to setup | EPIC: Tax & statutory compliance | FLOW: 1/2/3 | SPRINT: 2
TASKS: N-TAX-T01 — Inventory exact existing implementation and approve design for Effective-dated US sales/use and India GST/TDS setup: Effective-dated US sales/use and In...
N-TAX-T02 — Model jurisdiction, registrations, nexus/place of supply, HSN/SAC, exemptions, rate and withholding versions: Effective-dated US sales/use and India GST...
N-TAX-T03 — TaxTrace; use accountant-approved fixtures only, keep filing provider disabled: Effective-dated US sales/use and India GST/TDS setup
N-TAX-T04 — Run the positive, boundary and denied scenarios for Effective-dated US sales/use and India GST/TDS setup: Effective-dated US sales/use and India GST/TDS...
N-TAX-T05 — Record evidence, operational handoff and reviewer sign-off for Effective-dated US sales/use and India GST/TDS setup: Effective-dated US sales/use and In...

GUARDRAILS: Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes.

EXECUTION / HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
BRANCH: feat/s2/books/n-tax → integration/pi1-s2
READ: V4 Functional Specification: US and India finance & tax; Critical 2026 transition; V4 Blueprint Country Compliance.

V4.1 MICROservices — V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

## Acceptance criteria

US vs India invoice line tax tests; effective date boundary and exemption; invalid registration blocks filing/posting per policy; no guessed rates.

V4.1 ACCEPTANCE — Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

## Handoff / completion boundary

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Books Finance. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

## Architecture reference

V4 Functional Specification: US and India finance & tax; Critical 2026 transition; V4 Blueprint Country Compliance.

V4.1 Microservices Interface and Role Privilege Plan, section 7; service ownership, contracts and deployment.

## What to study

R18 — Outward supply reporting, invoice attributes, e-invoice linkage where applicable.
R35 — Confirm GST registration, returns, place-of-supply and e-invoicing applicability with CA.
R36 — Find applicable state sales/use tax or Arizona TPT guidance; review nexus and taxability with CPA.
R29 — Retrieve notified Income-tax Act/Rules and applicable Form 130 certificate; CA validates year, thresholds and forms.

## Learning references

https://tutorial.gst.gov.in/userguide/returns/Creation_of_Outward_Supplies_Return_in_GSTR-1.htm
https://www.gst.gov.in/
https://azdor.gov/
https://www.incometax.gov.in/iec/foportal/

## Claude implementation prompt

Implement N-TAX — Effective-dated US sales/use and India GST/TDS setup only after dependencies pass. Model jurisdiction, registrations, nexus/place of supply, HSN/SAC, exemptions, rate and withholding versions; TaxTrace; use accountant-approved fixtures only, keep filing provider disabled. Acceptance: US vs India invoice line tax tests; effective date boundary and exemption; invalid registration blocks filing/posting per policy; no guessed rates. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return implementation plan, exact existing/new objects, UI states where relevant, seed changes, test evidence and blockers.
Use updated dependency gate: N-SEED. Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Read V4 Functional Specification: US and India finance & tax; Critical 2026 transition; V4 Blueprint Country Compliance. and https://tutorial.gst.gov.in/userguide/returns/Creation_of_Outward_Supplies_Return_in_GSTR-1.htm
https://www.gst.gov.in/
https://azdor.gov/
https://www.incometax.gov.in/iec/foportal/. Return source-based notes, exact contracts, negative cases and PR evidence.

V4.1 OVERRIDES EARLIER ARCHITECTURE/BRANCH/ENVIRONMENT INSTRUCTIONS.
Branch: feat/s2/books/n-tax → integration/pi1-s2
Prerequisites: N-SEED
V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Acceptance: Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

## Tasks

| Task | Type | Title | Predecessors |
|---|---|---|---|
| `N-TAX-T01` | Spike | Inventory exact existing implementation and approve design for Effective-dated US sales/use and India GST/TDS setup: Effective-dated US sales/use and In... | N-SEED |
| `N-TAX-T02` | Development | Model jurisdiction, registrations, nexus/place of supply, HSN/SAC, exemptions, rate and withholding versions: Effective-dated US sales/use and India GST... | N-TAX-T01 |
| `N-TAX-T03` | Development | TaxTrace; use accountant-approved fixtures only, keep filing provider disabled: Effective-dated US sales/use and India GST/TDS setup | N-TAX-T02 |
| `N-TAX-T04` | Test | Run the positive, boundary and denied scenarios for Effective-dated US sales/use and India GST/TDS setup: Effective-dated US sales/use and India GST/TDS... | N-TAX-T03 |
| `N-TAX-T05` | Documentation | Record evidence, operational handoff and reviewer sign-off for Effective-dated US sales/use and India GST/TDS setup: Effective-dated US sales/use and In... | N-TAX-T04 |

### N-TAX-T01 — Inventory exact existing implementation and approve design for Effective-dated US sales/use and India GST/TDS setup: Eff

**Implementation instructions.** OUTCOME: Inventory exact existing implementation and approve design for Effective-dated US sales/use and India GST/TDS setup: Effective-dated US sales/use and India GST/TDS setup
STORY: Effective-dated US sales/use and India GST/TDS setup
SCOPE: Model jurisdiction, registrations, nexus/place of supply, HSN/SAC, exemptions, rate and withholding versions; TaxTrace; use accountant-approved fixtures only, keep filing provider disabled.
TASK INSTRUCTIONS: Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code.

DEPENDENCIES: N-SEED
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: US vs India invoice line tax tests; effective date boundary and exemption; invalid registration blocks filing/posting per policy; no guessed rates.
PLANNED PREDECESSOR: N-SEED

REVISED STORY GATES: N-SEED
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R18 — Outward supply reporting, invoice attributes, e-invoice linkage where applicable.
R35 — Confirm GST registration, returns, place-of-supply and e-invoicing applicability with CA.
R36 — Find applicable state sales/use tax or Arizona TPT guidance; review nexus and taxability with CPA.
R29 — Retrieve notified Income-tax Act/Rules and applicable Form 130 certificate; CA validates year, thresholds and forms.
REFERENCE URLS:
https://tutorial.gst.gov.in/userguide/returns/Creation_of_Outward_Supplies_Return_in_GSTR-1.htm
https://www.gst.gov.in/
https://azdor.gov/
https://www.incometax.gov.in/iec/foportal/

V4.1 TASK UPDATE — Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for Inventory exact existing implementation and approve design for Effective-dated US sales/use and India GST/TDS setup: Effective-dated US sales/use and India GST/TDS setup; applicable cases: US vs India invoice line tax tests; effective date boundary and exemption; invalid registration blocks filing/posting per policy; no guessed rates.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R18 — Outward supply reporting, invoice attributes, e-invoice linkage where applicable.
R35 — Confirm GST registration, returns, place-of-supply and e-invoicing applicability with CA.
R36 — Find applicable state sales/use tax or Arizona TPT guidance; review nexus and taxability with CPA.
R29 — Retrieve notified Income-tax Act/Rules and applicable Form 130 certificate; CA validates year, thresholds and forms.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Books Finance. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-TAX-T01 / Inventory exact existing implementation and approve design for Effective-dated US sales/use and India GST/TDS setup: Effective-dated US sales/use and India GST/TDS setup. Read-only discovery: identify exact existing tables, columns, functions, route files, dependencies and gaps. Output comparison and options; stop for approval before code. Use this scope: Model jurisdiction, registrations, nexus/place of supply, HSN/SAC, exemptions, rate and withholding versions; TaxTrace; use accountant-approved fixtures only, keep filing provider disabled. For this task, demonstrate: US vs India invoice line tax tests; effective date boundary and exemption; invalid registration blocks filing/posting per policy; no guessed rates.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: US and India finance & tax; Critical 2026 transition; V4 Blueprint Country Compliance.; Extract workflow states, required fields, country rules, and existing objects; cite section and compare to current implementation.
R18 — Outward supply reporting, invoice attributes, e-invoice linkage where applicable.
R35 — Confirm GST registration, returns, place-of-supply and e-invoicing applicability with CA.
R36 — Find applicable state sales/use tax or Arizona TPT guidance; review nexus and taxability with CPA.
R29 — Retrieve notified Income-tax Act/Rules and applicable Form 130 certificate; CA validates year, thresholds and forms.
https://tutorial.gst.gov.in/userguide/returns/Creation_of_Outward_Supplies_Return_in_GSTR-1.htm
https://www.gst.gov.in/
https://azdor.gov/
https://www.incometax.gov.in/iec/foportal/
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s2/books/n-tax; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-tax → integration/pi1-s2. Story prerequisites: N-SEED.
Investigate and document the actual service ownership, dependencies, APIs, gaps, and migration impact relevant to this task. Do not claim implementation.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

### N-TAX-T02 — Model jurisdiction, registrations, nexus/place of supply, HSN/SAC, exemptions, rate and withholding versions: Effective-

**Implementation instructions.** OUTCOME: Model jurisdiction, registrations, nexus/place of supply, HSN/SAC, exemptions, rate and withholding versions: Effective-dated US sales/use and India GST/TDS setup
STORY: Effective-dated US sales/use and India GST/TDS setup
SCOPE: Model jurisdiction, registrations, nexus/place of supply, HSN/SAC, exemptions, rate and withholding versions; TaxTrace; use accountant-approved fixtures only, keep filing provider disabled.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: N-SEED
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: US vs India invoice line tax tests; effective date boundary and exemption; invalid registration blocks filing/posting per policy; no guessed rates.
PLANNED PREDECESSOR: N-TAX-T01

REVISED STORY GATES: N-SEED
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R18 — Outward supply reporting, invoice attributes, e-invoice linkage where applicable.
R35 — Confirm GST registration, returns, place-of-supply and e-invoicing applicability with CA.
R36 — Find applicable state sales/use tax or Arizona TPT guidance; review nexus and taxability with CPA.
R29 — Retrieve notified Income-tax Act/Rules and applicable Form 130 certificate; CA validates year, thresholds and forms.
REFERENCE URLS:
https://tutorial.gst.gov.in/userguide/returns/Creation_of_Outward_Supplies_Return_in_GSTR-1.htm
https://www.gst.gov.in/
https://azdor.gov/
https://www.incometax.gov.in/iec/foportal/

V4.1 TASK UPDATE — Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for Model jurisdiction, registrations, nexus/place of supply, HSN/SAC, exemptions, rate and withholding versions: Effective-dated US sales/use and India GST/TDS setup; applicable cases: US vs India invoice line tax tests; effective date boundary and exemption; invalid registration blocks filing/posting per policy; no guessed rates.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R18 — Outward supply reporting, invoice attributes, e-invoice linkage where applicable.
R35 — Confirm GST registration, returns, place-of-supply and e-invoicing applicability with CA.
R36 — Find applicable state sales/use tax or Arizona TPT guidance; review nexus and taxability with CPA.
R29 — Retrieve notified Income-tax Act/Rules and applicable Form 130 certificate; CA validates year, thresholds and forms.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Books Finance. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-TAX-T02 / Model jurisdiction, registrations, nexus/place of supply, HSN/SAC, exemptions, rate and withholding versions: Effective-dated US sales/use and India GST/TDS setup. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Model jurisdiction, registrations, nexus/place of supply, HSN/SAC, exemptions, rate and withholding versions; TaxTrace; use accountant-approved fixtures only, keep filing provider disabled. For this task, demonstrate: US vs India invoice line tax tests; effective date boundary and exemption; invalid registration blocks filing/posting per policy; no guessed rates.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: US and India finance & tax; Critical 2026 transition; V4 Blueprint Country Compliance.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R18 — Outward supply reporting, invoice attributes, e-invoice linkage where applicable.
R35 — Confirm GST registration, returns, place-of-supply and e-invoicing applicability with CA.
R36 — Find applicable state sales/use tax or Arizona TPT guidance; review nexus and taxability with CPA.
R29 — Retrieve notified Income-tax Act/Rules and applicable Form 130 certificate; CA validates year, thresholds and forms.
https://tutorial.gst.gov.in/userguide/returns/Creation_of_Outward_Supplies_Return_in_GSTR-1.htm
https://www.gst.gov.in/
https://azdor.gov/
https://www.incometax.gov.in/iec/foportal/
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s2/books/n-tax; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-tax → integration/pi1-s2. Story prerequisites: N-SEED.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

### N-TAX-T03 — TaxTrace; use accountant-approved fixtures only, keep filing provider disabled: Effective-dated US sales/use and India G

**Implementation instructions.** OUTCOME: TaxTrace; use accountant-approved fixtures only, keep filing provider disabled: Effective-dated US sales/use and India GST/TDS setup
STORY: Effective-dated US sales/use and India GST/TDS setup
SCOPE: Model jurisdiction, registrations, nexus/place of supply, HSN/SAC, exemptions, rate and withholding versions; TaxTrace; use accountant-approved fixtures only, keep filing provider disabled.
TASK INSTRUCTIONS: Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior.

DEPENDENCIES: N-SEED
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: US vs India invoice line tax tests; effective date boundary and exemption; invalid registration blocks filing/posting per policy; no guessed rates.
PLANNED PREDECESSOR: N-TAX-T02

REVISED STORY GATES: N-SEED
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R18 — Outward supply reporting, invoice attributes, e-invoice linkage where applicable.
R35 — Confirm GST registration, returns, place-of-supply and e-invoicing applicability with CA.
R36 — Find applicable state sales/use tax or Arizona TPT guidance; review nexus and taxability with CPA.
R29 — Retrieve notified Income-tax Act/Rules and applicable Form 130 certificate; CA validates year, thresholds and forms.
REFERENCE URLS:
https://tutorial.gst.gov.in/userguide/returns/Creation_of_Outward_Supplies_Return_in_GSTR-1.htm
https://www.gst.gov.in/
https://azdor.gov/
https://www.incometax.gov.in/iec/foportal/

V4.1 TASK UPDATE — Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for TaxTrace; use accountant-approved fixtures only, keep filing provider disabled: Effective-dated US sales/use and India GST/TDS setup; applicable cases: US vs India invoice line tax tests; effective date boundary and exemption; invalid registration blocks filing/posting per policy; no guessed rates.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R18 — Outward supply reporting, invoice attributes, e-invoice linkage where applicable.
R35 — Confirm GST registration, returns, place-of-supply and e-invoicing applicability with CA.
R36 — Find applicable state sales/use tax or Arizona TPT guidance; review nexus and taxability with CPA.
R29 — Retrieve notified Income-tax Act/Rules and applicable Form 130 certificate; CA validates year, thresholds and forms.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Books Finance. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-TAX-T03 / TaxTrace; use accountant-approved fixtures only, keep filing provider disabled: Effective-dated US sales/use and India GST/TDS setup. Implement only this task slice; use reviewed migrations and deterministic backend authorization; wire only supported operations; preserve compatible existing behavior. Use this scope: Model jurisdiction, registrations, nexus/place of supply, HSN/SAC, exemptions, rate and withholding versions; TaxTrace; use accountant-approved fixtures only, keep filing provider disabled. For this task, demonstrate: US vs India invoice line tax tests; effective date boundary and exemption; invalid registration blocks filing/posting per policy; no guessed rates.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: US and India finance & tax; Critical 2026 transition; V4 Blueprint Country Compliance.; Implement this task only; map reference behavior to existing schema/function, UI state and authorization; use synthetic fixtures.
R18 — Outward supply reporting, invoice attributes, e-invoice linkage where applicable.
R35 — Confirm GST registration, returns, place-of-supply and e-invoicing applicability with CA.
R36 — Find applicable state sales/use tax or Arizona TPT guidance; review nexus and taxability with CPA.
R29 — Retrieve notified Income-tax Act/Rules and applicable Form 130 certificate; CA validates year, thresholds and forms.
https://tutorial.gst.gov.in/userguide/returns/Creation_of_Outward_Supplies_Return_in_GSTR-1.htm
https://www.gst.gov.in/
https://azdor.gov/
https://www.incometax.gov.in/iec/foportal/
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s2/books/n-tax; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-tax → integration/pi1-s2. Story prerequisites: N-SEED.
Implement the task-specific portion of the V4.1 scope on the owning service; use contract fixtures where the downstream service is not ready. Do not implement unrelated tasks.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

### N-TAX-T04 — Run the positive, boundary and denied scenarios for Effective-dated US sales/use and India GST/TDS setup: Effective-date

**Implementation instructions.** OUTCOME: Run the positive, boundary and denied scenarios for Effective-dated US sales/use and India GST/TDS setup: Effective-dated US sales/use and India GST/TDS setup
STORY: Effective-dated US sales/use and India GST/TDS setup
SCOPE: Model jurisdiction, registrations, nexus/place of supply, HSN/SAC, exemptions, rate and withholding versions; TaxTrace; use accountant-approved fixtures only, keep filing provider disabled.
TASK INSTRUCTIONS: Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run.

DEPENDENCIES: N-SEED
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: US vs India invoice line tax tests; effective date boundary and exemption; invalid registration blocks filing/posting per policy; no guessed rates.
PLANNED PREDECESSOR: N-TAX-T03

REVISED STORY GATES: N-SEED
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R18 — Outward supply reporting, invoice attributes, e-invoice linkage where applicable.
R35 — Confirm GST registration, returns, place-of-supply and e-invoicing applicability with CA.
R36 — Find applicable state sales/use tax or Arizona TPT guidance; review nexus and taxability with CPA.
R29 — Retrieve notified Income-tax Act/Rules and applicable Form 130 certificate; CA validates year, thresholds and forms.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.
REFERENCE URLS:
https://tutorial.gst.gov.in/userguide/returns/Creation_of_Outward_Supplies_Return_in_GSTR-1.htm
https://www.gst.gov.in/
https://azdor.gov/
https://www.incometax.gov.in/iec/foportal/
https://supabase.com/docs/guides/database/postgres/testing-row-level-security
https://playwright.dev/docs/intro

V4.1 TASK UPDATE — Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for Run the positive, boundary and denied scenarios for Effective-dated US sales/use and India GST/TDS setup: Effective-dated US sales/use and India GST/TDS setup; applicable cases: US vs India invoice line tax tests; effective date boundary and exemption; invalid registration blocks filing/posting per policy; no guessed rates.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R18 — Outward supply reporting, invoice attributes, e-invoice linkage where applicable.
R35 — Confirm GST registration, returns, place-of-supply and e-invoicing applicability with CA.
R36 — Find applicable state sales/use tax or Arizona TPT guidance; review nexus and taxability with CPA.
R29 — Retrieve notified Income-tax Act/Rules and applicable Form 130 certificate; CA validates year, thresholds and forms.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Books Finance. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-TAX-T04 / Run the positive, boundary and denied scenarios for Effective-dated US sales/use and India GST/TDS setup: Effective-dated US sales/use and India GST/TDS setup. Execute positive, boundary and negative cases for this task; attach commands, fixture IDs, expected/actual and screenshots or logs; fail if any required check is not run. Use this scope: Model jurisdiction, registrations, nexus/place of supply, HSN/SAC, exemptions, rate and withholding versions; TaxTrace; use accountant-approved fixtures only, keep filing provider disabled. For this task, demonstrate: US vs India invoice line tax tests; effective date boundary and exemption; invalid registration blocks filing/posting per policy; no guessed rates.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: US and India finance & tax; Critical 2026 transition; V4 Blueprint Country Compliance.; Turn reference behavior into expected values and positive/negative test cases; attach actual results and trace.
R18 — Outward supply reporting, invoice attributes, e-invoice linkage where applicable.
R35 — Confirm GST registration, returns, place-of-supply and e-invoicing applicability with CA.
R36 — Find applicable state sales/use tax or Arizona TPT guidance; review nexus and taxability with CPA.
R29 — Retrieve notified Income-tax Act/Rules and applicable Form 130 certificate; CA validates year, thresholds and forms.
R03 — Allow/deny fixtures as real database roles; direct REST/RPC checks.
R32 — Browser E2E, fixtures, trace artifacts and user journeys.
https://tutorial.gst.gov.in/userguide/returns/Creation_of_Outward_Supplies_Return_in_GSTR-1.htm
https://www.gst.gov.in/
https://azdor.gov/
https://www.incometax.gov.in/iec/foportal/
https://supabase.com/docs/guides/database/postgres/testing-row-level-security
https://playwright.dev/docs/intro
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s2/books/n-tax; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-tax → integration/pi1-s2. Story prerequisites: N-SEED.
Execute task-specific positive/negative contract, tenant/entity, failure/replay and regression cases as applicable; record actual outputs, not assumed passes.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

### N-TAX-T05 — Record evidence, operational handoff and reviewer sign-off for Effective-dated US sales/use and India GST/TDS setup: Eff

**Implementation instructions.** OUTCOME: Record evidence, operational handoff and reviewer sign-off for Effective-dated US sales/use and India GST/TDS setup: Effective-dated US sales/use and India GST/TDS setup
STORY: Effective-dated US sales/use and India GST/TDS setup
SCOPE: Model jurisdiction, registrations, nexus/place of supply, HSN/SAC, exemptions, rate and withholding versions; TaxTrace; use accountant-approved fixtures only, keep filing provider disabled.
TASK INSTRUCTIONS: Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers.

DEPENDENCIES: N-SEED
DONE WHEN: Task-specific artifact or code is reviewed; applicable story checks pass: US vs India invoice line tax tests; effective date boundary and exemption; invalid registration blocks filing/posting per policy; no guessed rates.
PLANNED PREDECESSOR: N-TAX-T04

REVISED STORY GATES: N-SEED
HANDOFF: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
LEARNING: Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R18 — Outward supply reporting, invoice attributes, e-invoice linkage where applicable.
R35 — Confirm GST registration, returns, place-of-supply and e-invoicing applicability with CA.
R36 — Find applicable state sales/use tax or Arizona TPT guidance; review nexus and taxability with CPA.
R29 — Retrieve notified Income-tax Act/Rules and applicable Form 130 certificate; CA validates year, thresholds and forms.
REFERENCE URLS:
https://tutorial.gst.gov.in/userguide/returns/Creation_of_Outward_Supplies_Return_in_GSTR-1.htm
https://www.gst.gov.in/
https://azdor.gov/
https://www.incometax.gov.in/iec/foportal/

V4.1 TASK UPDATE — Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Done when.** Evidence for Record evidence, operational handoff and reviewer sign-off for Effective-dated US sales/use and India GST/TDS setup: Effective-dated US sales/use and India GST/TDS setup; applicable cases: US vs India invoice line tax tests; effective date boundary and exemption; invalid registration blocks filing/posting per policy; no guessed rates.
Apply story integration scope: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Attach reference section/effective date (where statutory), expected vs actual, PR or design evidence.

Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.

**Reading and expected knowledge.** Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R18 — Outward supply reporting, invoice attributes, e-invoice linkage where applicable.
R35 — Confirm GST registration, returns, place-of-supply and e-invoicing applicability with CA.
R36 — Find applicable state sales/use tax or Arizona TPT guidance; review nexus and taxability with CPA.
R29 — Retrieve notified Income-tax Act/Rules and applicable Form 130 certificate; CA validates year, thresholds and forms.

**Cross-module handoff.** Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.

Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
V4.1 owner: Books Finance. Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.

**Claude prompt.** Claude Code — N-TAX-T05 / Record evidence, operational handoff and reviewer sign-off for Effective-dated US sales/use and India GST/TDS setup: Effective-dated US sales/use and India GST/TDS setup. Produce/update the intent, spec, ADR, prompt dictionary or runbook relevant to this task; include exact references, decision owner and unresolved blockers. Use this scope: Model jurisdiction, registrations, nexus/place of supply, HSN/SAC, exemptions, rate and withholding versions; TaxTrace; use accountant-approved fixtures only, keep filing provider disabled. For this task, demonstrate: US vs India invoice line tax tests; effective date boundary and exemption; invalid registration blocks filing/posting per policy; no guessed rates.. Work only in verified DEV/scratch. Inspect actual schema, SQL bodies, grants, RLS, API and React components before changing; classify REUSE/EXTEND/NEW. Use synthetic US/India data, preserve codes and current working functionality. Do not run production changes, live payment, destructive SQL or unapproved statutory filings. Attach PR, test evidence and rollback/recovery notes. Return changed files, exact reuse decisions, checks run, expected/actual results and blockers. Do not mark complete if evidence is missing.
Read V4 Functional Specification: US and India finance & tax; Critical 2026 transition; V4 Blueprint Country Compliance.; Record decision, source section, effective date, inputs/outputs and implementation handoff; no unsupported statutory claim.
R18 — Outward supply reporting, invoice attributes, e-invoice linkage where applicable.
R35 — Confirm GST registration, returns, place-of-supply and e-invoicing applicability with CA.
R36 — Find applicable state sales/use tax or Arizona TPT guidance; review nexus and taxability with CPA.
R29 — Retrieve notified Income-tax Act/Rules and applicable Form 130 certificate; CA validates year, thresholds and forms.
https://tutorial.gst.gov.in/userguide/returns/Creation_of_Outward_Supplies_Return_in_GSTR-1.htm
https://www.gst.gov.in/
https://azdor.gov/
https://www.incometax.gov.in/iec/foportal/
Respect updated story dependencies and handoff: Use Books ownership; publish approved schema/API/UI changes and tests to sprint integration; do not write another module’s tables directly.
Branch feat/s2/books/n-tax; merge via PR into integration/pi1-s2.

V4.1 OVERRIDES earlier architecture/branch/environment instructions. Branch feat/s2/books/n-tax → integration/pi1-s2. Story prerequisites: N-SEED.
Record service/contract version, ownership, PR, acceptance evidence, open gaps and reviewer sign-off for the task.
Parent service scope: V4.1: independently deployable services in a monorepo; owner-only writes, versioned API/events, scoped workload identity + delegated actor, tenant/entity policy at each service. Existing Supabase schemas stay initially; no cross-owner direct writes. DEV+TEST (disposable), UAT/QA, PROD. Preserve existing role identifiers and draft grants.
Owner: Books Finance. Data boundary: mfin party, AR/AP, contracts/projects and transaction tax. Candidate API: /v1/invoices; /v1/vendor-bills; /v1/projects.
Specific work: Implement this existing story within its owning service. Reuse validated tables/functions, document external dependencies and use owner APIs instead of direct writes.
Task-specific evidence for the following parent acceptance (where applicable): Applicable service contract, negative authorization and independent build/health checks pass; existing business acceptance remains required.
