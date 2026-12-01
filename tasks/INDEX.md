# Story index — DTS-DEV-Books

23 stories · 115 points (≈ 690 hours) · 98 tasks. Sorted by execution order. Packets are in `tasks/S<sprint>/<KEY>.md`.

Start with the lowest order number whose dependencies are Done. ↗ marks a dependency owned by another squad: build against its contract and mock, never its code.

| Order | Key | Sprint | Pts | Title | Service | Depends on |
|---|---|---|---|---|---|---|
| 2 | `STRY0010022` | S1 | 2 | Accounting enablement: AR/AP to GL | ledger | — |
| 7 | `STRY0020009` | S1 | 2 | AR invoice ADLC pilot G1–G3 | books | `STRY0010021` ↗, `STRY0010022` |
| 8 | `STRY0020042` | S1 | 1 | AR-01 shared contact model — database validation | books | `STRY0010021` ↗ |
| 12 | `STRY0020041` | S1 | 3 | Money In and Money Out shared prototype | books | `STRY0020009` |
| 19 | `STRY0020069` | S1 | 3 | AR invoice UI, templates and allocation foundation | books | `STRY0010022`, `STRY0020009`, `STRY0020042`, `STRY0020041` |
| 34 | `STRY0020070` | S1 | 3 | AP, inventory and order-management foundation | books | `STRY0020042`, `STRY0020041`, `STRY0020068` ↗ |
| 37 | `STRY0020017` | S1 | 3 | Payroll home and setup UI consolidation review | books | `STRY0020071` ↗ |
| 45 | `STRY0010024` | S2 | 3 | Retrieve and persist authorized FX rates | ledger | `STRY0020068` ↗ |
| 59 | `N-LEAD` | S2 | 5 | Lead to customer and contract handoff | books | `STRY0020042`, `N-SCOPE` ↗, `STRY0020086-S2` ↗, `STRY0020067-S2` ↗ |
| 62 | `N-GL` | S2 | 8 | Shared accounting engine and posting integrity | ledger | `STRY0010022`, `N-SCOPE` ↗, `STRY0020086-S2` ↗, `N-SEED` ↗, `N-CICD` ↗ |
| 63 | `N-TAX` | S2 | 5 | Effective-dated US sales/use and India GST/TDS setup | books | `N-SEED` ↗ |
| 66 | `STRY0020047` | S2 | 3 | Reconciliation, close and report UI | ledger | `STRY0020086` ↗, `STRY0020068` ↗, `N-GL` |
| 67 | `STRY0020069-S2` | S2 | 6 | AR invoice UI, templates and allocation foundation — Sprint 2 integration & evidence | books | `STRY0020069`, `N-GL`, `N-TAX` |
| 68 | `STRY0020070-S2` | S2 | 8 | AP, inventory and order-management foundation — Sprint 2 integration & evidence | books | `STRY0020070`, `N-GL`, `N-TAX` |
| 69 | `N-AP` | S2 | 5 | Procure-to-pay and expense lifecycle | books | `STRY0020070`, `N-GL`, `N-TAX`, `STRY0020070-S2` |
| 70 | `N-AR` | S2 | 5 | Order-to-cash and customer payment allocation | books | `STRY0020042`, `STRY0020069`, `N-LEAD`, `N-GL`, `N-TAX`, `STRY0020069-S2` |
| 87 | `N-REPORT` | S4 | 8 | Financial statements and close workbench | reporting | `N-GL`, `N-OPEN` ↗, `STRY0020047`, `N-AP`, `N-AR`, `N-INVENTORY` ↗, `N-PAY` ↗, `N-OUTBOX` ↗ |
| 90 | `N-TELEMETRY` | S4 | 5 | Privacy-aware product intelligence | reporting | `STRY0020036` ↗, `N-LICENSE` ↗ |
| 91 | `N-FX` | S4 | 8 | Multi-entity FX and consolidation | ledger | `STRY0010024`, `N-GL`, `N-REPORT` |
| 93 | `N-KPI` | S4 | 5 | Role dashboards and industry KPI catalog | reporting | `STRY0020019-S2` ↗, `N-TIME` ↗, `N-LMS` ↗, `N-EXIT` ↗, `N-REPORT`, `N-FX` |
| 94 | `N-BANK` | S5 | 8 | Connected banking adapter and authorized account linking | banking | `STRY0020011` ↗, `STRY0020011-S2` ↗, `N-GL`, `N-OUTBOX` ↗ |
| 97 | `N-PAYMENT` | S5 | 8 | Payment execution and bank detail controls | banking | `N-SCOPE` ↗, `N-AP`, `N-PAY` ↗, `N-BANK` |
| 98 | `N-RECON` | S5 | 8 | Automatic bank reconciliation and exceptions | banking | `N-AP`, `N-AR`, `N-PAY` ↗, `N-FX`, `N-BANK`, `N-PAYMENT` |
