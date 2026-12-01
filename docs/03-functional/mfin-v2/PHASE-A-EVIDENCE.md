# Phase A evidence (mfin-v2)

One row per criterion: the test that proves it. Paths are relative to `src/features/mfin/` unless they start with `e2e/`.
"Doubled" means the loader or service is a test double, so the row proves the UI and mapping logic, not the live database (G1).

| # | Criterion | Proof (file > test) | Status |
|---|---|---|---|
| a1 | November 8, 2026 shows the November period at first load, never March | `screens/invoice-builder.test.tsx` > "FIRST LOAD: a November 8, 2026 invoice resolves to the November period, never March" (March is not even offered) | proven (doubled options) |
| a2 | ...and after changing the date | same file > "(a) AFTER CHANGING THE DATE the period follows it: ..."; also "creates a September 2026 invoice ... entity first / date first" | proven (doubled options) |
| a3 | The November-to-March report itself | not reproduced (G24); whether the live periods are dated correctly needs `diagnose-periods.sql` | needs my data |
| b | Default invoice date is the local calendar date, TZ=America/Phoenix, 23:30 on a month end | same file > "defaults the invoice date to the LOCAL calendar day, at 23:30 on a month end". Run with `TZ=America/Phoenix` and `TZ=UTC`: both pass. Under Phoenix `toISOString()` of that instant is 2026-11-01, so a UTC-based default would fail it | proven |
| c1 | Only the selected customer's projects, compatible with the legal entity | `services/mfin-invoice-project-defaults.test.ts` > eligibleProjects (3 tests); `screens/invoice-builder.test.tsx` > "offers only the chosen customer's projects and selects the only one" | proven |
| c2 | Only ACTIVE projects | `services/mfin-invoice-options-projects.test.ts` > "drops inactive projects and carries the project's own billing settings" (doubled gateway) | proven (doubled) |
| c3 | A project with no legal entity: explicit, tested | `services/mfin-invoice-project-defaults.test.ts` > "a project with NO legal entity is offered under every entity"; builder > "(c) Apple sees JadeSNOW; a project with no legal entity is offered under any entity" | proven. Rule recorded in D16 |
| c4 | Apple shows JadeSNOW | builder > "(c) Apple sees JadeSNOW ..." | proven (fixture named Apple, not the live row) |
| d1 | A project fills currency, rate, payment terms | builder > "JadeSNOW fills the rate 45, the payment term and the USD book; 100 hours come to $4,500.00" | proven (doubled options) |
| d2 | ...item, description, revenue account | **cannot**: `mfin.project` has no such column. Builder > "(d) a project supplies currency, rate and terms and INVENTS no item, description or revenue account" pins that nothing is invented | blocked: needs my approval (G19) |
| e1 | USD project, INR-only book: pick a compatible book first | builder > "JadeSNOW fills ... the USD book" (the USD book is selected over INR); `services/mfin-invoice-project-defaults.test.ts` > bookForCurrency | proven |
| e2 | FX if a source exists | none exists: `fn_mfin_create_ar_invoice` writes `exchange_rate = 1, source 'SAME_CURRENCY'` (migration 20260914100000, L460-470) and no rate table was found | not applicable (G22) |
| e3 | Otherwise block, naming project, currency and book, keeping the data | builder > "an INR-only book never silently produces an INR invoice ... it blocks, in words" and "(e) the block keeps everything the user entered" | proven |
| f1 | The book auto-selects when exactly one is valid | builder > "(f) the book auto-selects when the entity has exactly one ..." and "(f) several books: nothing is chosen for the user". "Valid" = belongs to the entity and is active; an open period for the date is NOT part of it | proven (partly: see note) |
| f2 | Service month sets the service period and line description, not the invoice date or the accounting period | builder > "(f) the SERVICE MONTH sets the line description and the service period, never the invoice date or the period"; `services/mfin-invoice-project-defaults.test.ts` > service month | proven for the form and preview. The period is NOT saved (G20) |
| g1 | Each create entry point renders exactly one component | `screens/invoice-create-routes.test.ts` (3 tests); `screens/invoice-create-entry-point.test.tsx` > "the list action navigates to the Invoice Builder instead of opening a dialog" | proven |
| g2 | Fails if an AR entry point reaches the modal | `screens/invoice-create-routes.test.ts` > "the AP modal is mounted in ONE place, and only for direction 'out'" (mutation check: appending `<InvoiceFormModal />` to PartyScreen.tsx makes 2 of its 3 tests fail; reverted) | proven |

Note on f1: the criterion says "valid". The code treats a book as valid when it belongs to the entity and is active. It does not check that the book has an OPEN period covering the invoice date, because periods are entity-scoped here, not book-scoped (the loader joins a period to its calendar's entity).

## Other evidence
- Print: `e2e/invoice-print-evidence.spec.ts` (light and dark, 40 lines, header band repeats on every page). With the PREVIOUS sheet the same spec fails: header text rgb(115,130,140) on rgb(249,250,251), contrast 3.8, and the header row is missing from the PDF text. PNGs: `docs/mfin-v2/screenshots/invoice-40-lines-{screen,print}-*.png`.
- Financial controls (read-only): `screens/legal-entity-financial-controls.test.tsx` (5), `services/mfin-legal-entity-controls.test.ts` (1).
- Golden vectors: `services/mfin-invoice-project-defaults.test.ts` (TypeScript, 5 rows incl. 100 x 45 = 4500.00 and 176 x 62 = 10912.00); `docs/mfin-v2/golden-vectors.sql` is the SQL twin and has NOT been run (G1).

## Open items, one line each
- G17 [code, closed in Chromium] print defect reproduced and fixed; Safari/Firefox not tested.
- G18 [needs my approval] `customer_facing` flag on bank accounts (a Sprint 4 migration); first run `diagnose-bank.sql` [needs my data].
- G19 [needs my approval] the project has no service item, revenue account, description, tax or default book.
- G20 [needs my approval] the service period is not saved (the create contract has no field).
- G21 [code, partly closed] Financial controls done; PERIOD_CLOSED wording and a read-only period field remain; start / books-open / closed-through values [needs my data] (`diagnose-periods.sql`).
- G22 [needs my approval] no FX source exists; a mismatch blocks. Building one is a Sprint 2+ decision.
- G23 [code, closed] project rate, currency, term and customer now reach the form (doubled loader test; the live row is unverified, G1).
