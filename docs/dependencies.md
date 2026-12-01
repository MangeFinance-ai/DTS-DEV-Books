# Dependencies on other squads — DTS-DEV-Books

Each row is a story outside this squad that one of ours needs. Until it is Done, build against its contract and a mock (contract-first). Core publishes the contracts.

| Upstream story | Title | Owner | Sprint | Needed by (our stories) |
|---|---|---|---|---|
| `STRY0010021` | Validate development schema and sanitized baseline | Core (master repo) | S1 | `STRY0020009`, `STRY0020042` |
| `STRY0020036` | Protect employee personal data and export paths | DTS-DEV-People | S1 | `N-TELEMETRY` |
| `STRY0020086` | Registry-driven access management UI and ACLs | DTS-DEV-Platform | S1 | `STRY0020047` |
| `STRY0020011` | Integration registry and API inventory | Core (master repo) | S1 | `N-BANK` |
| `N-SCOPE` | Assignment-bound entity scope and policy resolver | DTS-DEV-Platform | S1 | `N-LEAD`, `N-GL`, `N-PAYMENT` |
| `N-LICENSE` | License capacity and entitlement setup | DTS-DEV-Platform | S1 | `N-TELEMETRY` |
| `STRY0020068` | Books setup guide and country tax configuration | DTS-DEV-Platform | S1 | `STRY0020070`, `STRY0010024`, `STRY0020047` |
| `STRY0020071` | Payroll home, run stages and first-run configuration | DTS-DEV-Payroll | S1 | `STRY0020017` |
| `N-CICD` | Automated environment promotion pipeline | Core (master repo) | S2 | `N-GL` |
| `STRY0020086-S2` | Registry-driven access management UI and ACLs — Sprint 2 integration & evidence | DTS-DEV-Platform | S2 | `N-LEAD`, `N-GL` |
| `STRY0020011-S2` | Integration registry and API inventory — Sprint 2 integration & evidence | Core (master repo) | S2 | `N-BANK` |
| `STRY0020067-S2` | Organization creation and setup entry points — Sprint 2 integration & evidence | DTS-DEV-Platform | S2 | `N-LEAD` |
| `N-SEED` | COA, accounting books, calendars and seed packs | DTS-DEV-Platform | S2 | `N-GL`, `N-TAX` |
| `STRY0020019-S2` | ATS functional spec, architecture and known fixes — Sprint 2 integration & evidence | DTS-DEV-People | S2 | `N-KPI` |
| `N-OPEN` | Opening balances and migration imports | DTS-DEV-Platform | S2 | `N-REPORT` |
| `N-INVENTORY` | Inventory, stock movement and COGS foundation | DTS-DEV-AI | S2 | `N-REPORT` |
| `N-TIME` | Leave, time and payroll/billing handoff | DTS-DEV-People | S3 | `N-KPI` |
| `N-LMS` | Learning catalog, enrollment and compliance training | DTS-DEV-People | S3 | `N-KPI` |
| `N-OUTBOX` | Durable event outbox and n8n runtime | Core (master repo) | S3 | `N-REPORT`, `N-BANK` |
| `N-PAY` | Gross-to-net, payroll approval and ledger posting | DTS-DEV-Payroll | S3 | `N-REPORT`, `N-PAYMENT`, `N-RECON` |
| `N-EXIT` | Offboarding, settlement and alumni | DTS-DEV-People | S3 | `N-KPI` |
