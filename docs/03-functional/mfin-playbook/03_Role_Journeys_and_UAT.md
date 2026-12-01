# MFin Role Journeys, Access Matrix and UAT

Use this file to (a) give Claude Code the privilege matrix in P2 and P7D, (b) run human acceptance testing after each gate, and (c) explain the product to a new company.

## 1. One company's journey, start to finish

"Meridian Test Co" is a services company in India (INR). Day 0 to month-end:

| Day | Who | What they do in MFin | What the system does |
|---|---|---|---|
| 0 | Owner | Signs up; runs Getting Started (P3): company, financial year April to March, Services template, GST, HDFC current account mapped to its own bank GL, petty cash, opening balances as of 1 Jul, invites Priya (Accountant) and Ravi (Controller), adds an Auditor login for the CPA | Creates entity, book, periods, chart, tax, bank accounts; posts one opening journal; grants roles |
| 1 | Owner | Migrates customers, vendors, open invoices and bills from Tally via Import Center (P9); Compare step shows zero difference | Import jobs with row results; documents posted into the open period |
| 2 to 28 | Accountant | Issues invoices, records receipts into the HDFC bank GL, records bills and payments, records a bank transfer from Undeposited Funds, posts a journal for a bank fee when it appears | Each document posts one balanced journal; receipts/payments carry the bank GL account |
| 30 | Accountant | Downloads the July statement from the bank portal, imports it (P7C) with opening and closing balances | Statement + lines stored with checksum; no journals |
| 30 | Accountant | Starts reconciliation; runs Match automatically (HIGH only); confirms the one Medium suggestion; explains the five bank-only lines; records the fee/charge/interest journals and links them; voids the bounced receipt; submits | Matches, exceptions, adjustments, events; difference 0.00; gates pass |
| 31 | Controller | Reviews the proof and exceptions, approves the adjustments, approves the reconciliation (or sends it back with a note) | Snapshot and hash stored; statement marked reconciled; dashboard tile turns green |
| 31 | Controller | Reviews posting batches for July, soft-closes July | Batch review rows; period SOFT_CLOSED; adjustments still allowed |
| Monthly | Owner | Looks at the dashboard on the phone: cash today, who owes, what is due, bank check status | Reads only |
| Quarterly | Auditor | Opens reports and the reconciliation certificates, exports Excel | Read and download only |

## 2. Role to interface privilege matrix (used by P2 and every registration)

Privileges: R READ, C CREATE, U UPDATE, D DELETE, A APPROVE, P PUBLISH, DL DOWNLOAD, I IMPORT (added by P2). `MFIN_ADMIN` holds everything; the existing `FINAD`, `AR_ADMIN`, `AP_ADMIN` keep their current grants and additionally receive CONTROLLER-equivalent, AR-only and AP-only grants on new screens respectively.

| Interface group | OWNER | ACCOUNTANT | CONTROLLER | AUDITOR |
|---|---|---|---|---|
| Dashboard | R | R | R | R |
| Getting Started (`MFIN_ADM_SETUP`) | R C U | R | R | — |
| Administration (entities, books, periods, COA, tax, numbering, terms, items, projects, locations, code lists, bank accounts) | R C U | R | R C U (periods A) | R |
| Import (`MFIN_ADM_IMPORT`) | R I DL | R I DL | R DL | — |
| Money In (customers, invoices, receipts, payments, collections, statements) | R C U DL | R C U DL | R DL | R DL |
| Money Out (vendors, bills, payments, refunds, expenses, transfer) | R C U DL | R C U DL | R DL | R DL |
| Journal Entries | R C DL | R C DL | R C DL | R DL |
| Posting Batches (review) | R | R | R A | R |
| Bank Statements | R C DL | R C DL | R DL | R DL |
| Bank Reconciliation (`MFIN_ACC_BANK_RECON`) | R C U DL | R C U DL | R A DL | R DL |
| General Ledger, all Reports | R DL | R DL | R DL | R DL |
| Document Vault | R C U DL | R C U DL | R DL | R DL |

Notes: DELETE is not granted to any business role on financial documents (voids are UPDATE through functions). An OWNER who also holds APPROVE (small companies) still cannot approve what they prepared or submitted; the database enforces it, and the wizard warns when only one person exists.

## 3. Per-role journeys (what each person sees and does)

**Owner (not an accountant).** Dashboard first. Cards: Cash today, Money coming in, Money going out, Bank check. Taps "Invoice" to bill a customer in under a minute; taps "Record money received" when paid; sees the bank check tile turn amber when a statement is due and green when approved. Never sees the words debit or credit on the main screens.

**Accountant.** Money In and Money Out lists with filters; Bank Statements import; Bank Reconciliation workspace; Journal Entries for corrections; Import Center for bulk work. Exports anything to Excel. Cannot approve.

**Controller.** Approvals inbox (reconciliations, adjustments, flagged batches), period management (soft-close, close, reopen with reason), all reports, audit trail. Can send a reconciliation back with a note. Cannot approve own submissions.

**Auditor.** Read-only everything, plus Download. Lands on Reports and Certificates. Every certificate shows the hash and the approver.

## 4. UAT scripts (run after P7E, again after P9 and P11)

Pass = actual equals expected. Record tester, date and screenshot per step.

### 4.1 Owner script (setup and daily use)
1. Complete Getting Started on an empty org in under 30 minutes without help → all nine steps green, dashboard shows Cash today equal to the opening bank balance.
2. Re-open Getting Started and re-save step 5 → no duplicate bank account.
3. Create an invoice for 1,18,000 INR including 18% GST on the phone → PDF downloads; AR aging shows it.
4. Record money received 1,18,000 into HDFC → receipt posted; Cash today increases by 1,18,000.
5. Try to open Bank Reconciliation approve action → not visible; direct URL to approve shows "someone else must approve".
6. Export the customer list → xlsx opens with header block and currency.

### 4.2 Accountant script (July reconciliation on the fixture)
1. Import `july_statement.csv` with opening 86,45,046.53 and closing 90,25,600.16 (fixture uses the FloQast numbers as INR) → 14 lines; no journal created (journal count unchanged).
2. Import the same file again → rejected RCN-012 duplicate file.
3. Start reconciliation → DRAFT; the pool shows 15 records including the May cheque CHK 10203.
4. Match automatically (High only) → 8 confirmed, 1 Medium suggestion (CHK 10455 vs BK-77118, "same amount, 1 day apart"), 5 bank lines unmatched, 6 records outstanding.
5. Confirm the Medium suggestion → 9 confirmed; Difference shows 0.00; Submit still disabled with reason "5 bank lines need an explanation".
6. Explain BK-77147 (9,500 unidentified) → disposition "I don't know what this is", note required.
7. BK-77198 (NSF −4,150): void the related receipt from the link → reversal journal appears in Your records; match it to the bank line.
8. BK-77210, 77211, 77212 (charge, fee, interest): "Record it now" → manual journal prefilled; post; return; link each; adjustments show "waiting for approval".
9. Submit → blocked: adjustments pending (RCN-007). Ask Controller to approve adjustments; submit again → SUBMITTED.
10. Try to confirm or unconfirm a match now → disabled, "Reconciliation is waiting for approval".

### 4.3 Controller script
1. Open approvals → July reconciliation listed with preparer Priya.
2. Approve the three adjustments → chips turn approved.
3. Send back with note "check BK-77147 with sales" → status Sent back; Priya sees the note; events show both actions.
4. After Priya resubmits unchanged → Approve → APPROVED; certificate shows hash; statement status Reconciled; dashboard tile green.
5. Try to edit anything on the approved reconciliation → not possible; direct function call returns immutability error.
6. Log in as a user holding both Accountant and Controller roles, prepare and submit a reconciliation, try to approve it → RCN-008.
7. Review July posting batches → totals balance; mark reviewed; soft-close July → adjustments still postable, invoices not.

### 4.4 Auditor script
1. Open Reports → Trial Balance exports; debits equal credits.
2. Open Bank Reconciliation → list visible; open July certificate → hash and approver visible; Download PDF and Excel.
3. Attempt to start a reconciliation or import → actions absent; direct URL → authorized-only page.
4. Audit trail report for July shows start, auto-match (rule and level), confirmations, exceptions, adjustment links and approvals with actors and timestamps.

### 4.5 August carry-forward (Accountant then Controller)
1. Import `august_statement.csv` → start → pool includes July's five unmatched bank lines and July's six outstanding records.
2. Match automatically → the five July outstanding cheques/deposits match August bank lines; the three August journals match July's fee/charge/interest lines (Medium or manual, by date gap).
3. Remaining: BK-77147 (unidentified) carried, CHK 10203 (May cheque) still outstanding → Difference 0.00 only when both are shown as outstanding; submit requires the unidentified line's disposition again or its resolution.
4. Controller approves August → opening continuity check uses July's approved closing.

## 5. Synthetic fixture definition (P7B generates `recon_july_august.sql` from this)

Entity Meridian Test Co, book PRIMARY, currency INR (amounts taken from the FloQast template without conversion), bank account "HDFC Current ****4471" mapped to GL 1010-01.

**GL bank lines (posted journals, signed; positive = money in):**

| Ref | Date | Amount |
|---|---|---|
| JOU00002701 receipt | 2026-07-02 | 412,800.00 |
| CHK 10455 payment | 2026-07-06 | −1,284,500.00 |
| JOU00002718 receipt | 2026-07-09 | 688,415.22 |
| WIRE 88190 payment | 2026-07-13 | −310,000.00 |
| JOU00002740 receipt | 2026-07-17 | 355,192.40 |
| CHK 10470 payment | 2026-07-20 | −74,318.90 |
| JOU00002762 receipt | 2026-07-24 | 501,733.18 |
| WIRE 88215 payment | 2026-07-27 | −45,000.00 |
| JOU00002790 receipt | 2026-07-31 | 129,404.55 |
| CHK 10482 payment | 2026-07-28 | −48,250.00 (outstanding) |
| CHK 10488 payment | 2026-07-30 | −12,940.55 (outstanding) |
| WIRE 88231 payment | 2026-07-31 | −96,000.00 (outstanding) |
| CHK 10203 payment | 2026-05-12 | −1,875.00 (prior period, outstanding) |
| JOU00002786 receipt | 2026-07-31 | 214,806.32 (deposit in transit) |
| DEP 4471 receipt | 2026-07-30 | 88,415.10 (deposit in transit) |

GL closing at 31 Jul: 9,162,928.85 (set the opening journal so this holds).

**July statement (opening 8,645,046.53, closing 9,025,600.16):** BK-77101 07-02 412,800.00; BK-77118 07-07 −1,284,500.00; BK-77129 07-09 688,415.22; BK-77140 07-13 −310,000.00 "WIRE OUT REF 88190"; BK-77152 07-17 355,192.40; BK-77147 07-15 9,500.00 "ACH CREDIT - UNIDENTIFIED"; BK-77166 07-21 −74,318.90 "CHECK 10470 PAID"; BK-77177 07-24 501,733.18; BK-77189 07-28 −45,000.00 "WIRE 88215"; BK-77198 07-29 −4,150.00 "ACH RETURN - NSF"; BK-77203 07-31 129,404.55; BK-77210 07-31 −285.00 "SERVICE CHARGE"; BK-77211 07-31 −180.00 "WIRE FEE"; BK-77212 07-31 1,942.18 "INTEREST EARNED".

Expected July result: 9 matches (3 R1 by reference, 5 R2 same date, 1 R3 one day apart), outstanding GL 144,155.87, bank-only 6,827.18, difference 0.00.

**August:** statement lines clearing CHK 10482, CHK 10488, WIRE 88231, JOU00002786, DEP 4471 on 3 to 5 Aug; journals dated 3 Aug for −285.00 (bank charges expense), −180.00 (bank charges), +1,942.18 (interest income); NSF: a receipt of 4,150.00 dated 25 Jul voided on 29 Jul producing a reversal line of −4,150.00. Expected: difference 0.00 with carry-forward, 6,827.18 without.

## 6. Exit criteria for the whole program

- All gates P1 to P11 recorded as PASS in `reports/`.
- UAT scripts 4.1 to 4.5 PASS with two different human testers for preparer and approver roles.
- Dashboard-equals-report test passes; trial balance balances; cash flow ties to bank GL.
- Security suite: every cross-tenant and wrong-role attempt rejected; advisors clean; no sensitive values in logs.
- Pilot organization's first real reconciliation approved by its Controller with difference 0.00.
