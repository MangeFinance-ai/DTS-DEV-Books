# MFIN go-live runbook

How a customer moves onto MFIN, and how the books are run once they are there.
Everything described here is enforced by the database (migrations
`20260930230500` → `20260930236000`); the screens only offer it.

## 0. Database prerequisites

Applied in order, each followed by its probe (every row must say PASS):

| Migration | Probe | Gives |
|---|---|---|
| `20260930230500_mfin_tenant_default_data` | `mfin_tenant_default_data_verify.sql` | chart, books, fiscal years, numbering per organization |
| `20260930231000_mfin_gl_posting` | `mfin_gl_posting_verify.sql` | every document posts a balanced journal at commit |
| `20260930232000_mfin_reporting_and_dashboard` | `mfin_reporting_verify.sql` | trial balance, P&L, balance sheet, ageing, dashboard |
| `20260930233000_mfin_document_lifecycle` | `mfin_document_lifecycle_verify.sql` | void, credit notes, un-allocate, multi-allocation |
| `20260930234000_mfin_import` | `mfin_import_verify.sql` | server-checked import with history |
| `20260930235000_mfin_security_hardening` | `mfin_security_verify.sql` | MFIN entitlement on every policy and routine |
| `20260930236000_mfin_go_live` | `mfin_go_live_verify.sql` | period close, manual journals, opening balances, open items |

Each migration has a rollback in `supabase/rollbacks/`; roll back newest first.

## 1. Cut-over (once per customer)

Pick the **cut-over date**: the last day in the old system, normally a month end.
MFIN starts the day after.

1. **Chart additions** — *Administration → Import → Account*. Only accounts the
   standard chart lacks.
2. **Customers, vendors, projects** — *Import*, in that order.
3. **Opening trial balance** — *Import → Opening balances*. As of the cut-over
   date; a CSV/Excel with `Account, Debit, Credit`. **Leave out** receivables
   (1100), payables (2000), undeposited funds (1040) and suspense (2990): they are
   control accounts and are refused. The difference posts to **3900 Opening
   Balance Equity**. Fiscal years before MFIN setup are created automatically.
4. **Open items** — *Import → Open Customer Invoices* and *Open Vendor Bills*.
   One row per unpaid invoice/bill, for the amount **still outstanding**. Each
   posts against 3900, never revenue or expense (that was recognised in the old
   system). Dates before the first period are carried into it, with the
   original date in the description.
5. **Tie out** — the Opening balances panel must say **Tied out — 3900 is zero**.
   If it does not, the 3900 balance is exactly the open items missing (or extra)
   against the old system's receivables and payables.
6. **Close the cut-over month** — *Fiscal & Periods*, the period's **Close**.
   Nothing can post into it afterwards.

A wrong opening balance is corrected by **Reverse** on *Journal Entries* and
posting again (only one live opening balance per book). A wrong open item is
voided like any invoice.

Sample files that tie out: `docs/import-samples/opening-trial-balance.csv`,
`open-invoices.csv`, `open-bills.csv` (see that folder's README).

## 2. Running the books

- **Corrections** — an invoice or bill with nothing applied: **Void** (reason
  required). With payments applied, or partly wrong: **Credit note**. A receipt
  or payment: un-allocate, then void. Nothing posted is ever edited or deleted.
- **Manual journals** — *Journal Entries → New journal*: accruals,
  reclassifications, depreciation. Balanced, postable accounts only, never a
  control account, never into a closed period. Numbered `MJ-YYYY-NNNNNN`,
  posted on save. Corrected with **Reverse** (reason and date recorded, `-REV`).
- **Month end** — post the accruals, check the trial balance and ageing, then
  **Close** the period. Closing refuses a period with unposted documents.
  **Reopen** needs a reason; both are recorded in `mfin.period_status_event`.
  A closed period's dates cannot be changed.

## 3. Who can do what

| Operation | Interface | Privilege |
|---|---|---|
| Import, opening balances | `MFIN_ADM_IMPORT` | CREATE |
| Close / reopen a period | `MFIN_ADM_PERIOD` | UPDATE |
| Manual journal, reverse | `MFIN_ACC_JOURNAL` | CREATE |
| Void / credit note | the document's interface | UPDATE / CREATE |

Grants come from `role_interface_privilege`; the organization must also be
entitled to MFIN (`20260930235000`).
