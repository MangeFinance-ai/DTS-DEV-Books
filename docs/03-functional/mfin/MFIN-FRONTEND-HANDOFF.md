# MFIN front end: handoff for the next iteration

Branch: `MFIN-Reconciliation`. Every commit below is pushed there.
Live database: `<PROD_PROJECT_REF_REDACTED>`. Nothing in this iteration wrote to it.

## What is built and tested

| Item | Commit | What it does | Tests |
|---|---|---|---|
| B1 recon workspace | `480a5a6`, `0901c5d` | Start, workspace, match, exception, pre-start item, submit, approve, reject | 19 |
| B1 extensions | `e4e50cb` | Reconciliations list on the start screen; certificate at `/:id/certificate` with a browser-side hash comparison | 11 (with B3) |
| B3 report and export | `e4e50cb` | Report at `/mfin/accounting/bank-reconciliation/report`; CSV export through `fn_mfin_report_export`, shown only with DOWNLOAD | 11 (with B1 ext.) |
| B6 document vault | `8ff2b99` | Upload (storage then `fn_mfin_document_register`), download as a 5-minute signed link, per-grant wiring | 15 service + 22 screen |
| CSV module | `e4e50cb` | Pure `toCsv` and `parseCsv` (any delimiter), formula-injection neutralised | 13 |
| B2 statement import | this commit | `/mfin/accounting/bank-statements/import`: choose account, upload a CSV or paste rows (also markdown tables and tab text), auto-mapped columns, first-10-row preview, running-balance check, server dry run, confirm, import. Indian-style amounts (`10,18,681.06`) and dates (`1 Apr 2021`) | 32 module + 5 service + 22 screen + 4 routing |
| First manual run fixes | this commit | (1) `bank_reconciliation` was missing from the table registry in `src/lib/db.ts`, so the list read `admin.bank_reconciliation` and failed with "not found in the schema cache" — the table exists in `mfin`. (2) Bank Reconciliation now has a **Waiting for approval** section; approval needs APPROVE, which only CONTROLLER holds, and never the preparer or submitter. (3) Document Vault upload now collects the required **document type** (it sent none and the database refuses that), plus date, folder and an optional bank statement / reconciliation to attach to; new folders; uploader shown by name; list shows type and folder. (4) Import skips footer lines such as `Closing Balance :` instead of reporting a bad date. (5) Demo files in `docs/samples/`. | all tests green (182 files, 2995) |

Last run: `tsc -b` clean except the known `auth-middleware` errors. `src/features/mfin` folder: 1966 passing, 0 failing. eslint clean on the new files.
| Journal Batch review (JB-01) | this commit | **Front end built; the SQL is PROPOSED and NOT applied.** Posting Batches gains a **Difference** and a **Review** column and a per-row **Review** panel: journal count, debit, credit, difference, journals that do not balance, bank GL opening / activity / closing, each accounting period with its own totals, review history, and **Mark reviewed** / **Flag batch** (APPROVE only; flagging needs a note; the preparer cannot review their own batch). A review posts nothing; correction is a reversal or adjusting journal, then a new review. Review state is derived (no review = Not reviewed; latest row = Reviewed or Flagged); `posting_batch.status_code` stays POSTED and nothing new is stored. Until the SQL is applied the panel says the review is not available and the two new columns show a dash. SQL: `supabase/ats-adoption/mfin_jb_01_batch_review_PROPOSED.sql` (+ rollback, VERIFY, LOCAL_TEST) | 12 panel + 1 list + 5 ledger gateway + 5 golive gateway; SQL run locally against stubs |

## Not built in this iteration

- **B4 vendor statement and B5 customer statement.** Not built. Unblocked: their registry keys are declared by the approved migrations. The RPCs are `fn_mfin_vendor_statement` and `fn_mfin_customer_statement`.
- **Import is not undoable.** No un-import function exists in the database. The wizard compensates: a server dry run of exactly the rows shown, then an explicit confirmation, and any change discards both.
- **PDF statements are not read.** A PDF is refused with guidance. The fallback is the AI helper on the import page: the user pastes the rows it returns.

## Blockers

1. **RESOLVED 2026-10-24 (owner approved option A).** The three proposed files are copied byte-for-byte into `supabase/migrations/20261025170100_mfin_c10_document_vault.sql`, `20261024100100_mfin_vendor_statement.sql` and `20261024100200_mfin_customer_statement.sql`, with rollbacks in `supabase/rollbacks/`. They are listed in the guard's allow-list with a comment, and the registry count moved from 42 to 43. The owner still applies them in the Supabase SQL Editor; nothing was run against the live database.
2. **`page-hosts.test.tsx` count.** Currently 43 total, 38 hosted here, and passing. B4 (vendor and customer statement screens) can now proceed; its registry keys are already declared, so the total stays 43 unless new keys are added.

## Known gaps that need a decision

- `fn_mfin_document_register` may require `legalEntityId`. The upload sends none. If the first real upload is refused, the screen says so, and the object is left in storage (there is no DELETE policy on the bucket).
- Uploads filed with no folder are sent as `folderId: null`.
- `fn_mfin_report_export` is called with report key `bank-reconciliations`, taken from an earlier reading of the function. Confirm on the first export.
- The report screen has no bank-account filter. The RPC accepts `bankAccountId`; the UI does not offer it yet, because the bank-account row field names were not confirmed.
- The certificate's hash comparison trusts both hashes as returned. It does not recompute the snapshot in the browser.

## Verification checklist for the owner (user-side, not run by me)

- C1: grant ACCOUNTANT to Arjun Reddy in Admin Hub, or use Riley Testadmin as preparer.
- C2: happy path: start, auto-match, match the rest, submit, approve, open the certificate, export CSV.
- C3: negative tests: a viewer without UPDATE sees no write controls; a preparer cannot approve their own reconciliation; a document upload without CREATE is refused by the server.
- C4: Amazon organization 180.

## Prompt for Claude Code

Paste this into Claude Code from the repository root, on branch `MFIN-Reconciliation`:

> Read `CLAUDE.md`, `docs/mfin/MFIN-PORT.md`, `docs/STYLING.md` and `docs/mfin/MFIN-FRONTEND-HANDOFF.md`. Work on branch `MFIN-Reconciliation`; run `git pull --rebase` first and confirm the tree is clean.
>
> 1. Run `npx tsc -b`. The only acceptable errors are in `src/integrations/supabase/auth-middleware.ts`. Run `node node_modules/vitest/vitest.mjs run src/features/mfin`. Expect 1 known failure (the navigation-registration guard, blocker 1). Record the baseline before changing anything.
> 2. Build B4 and B5: a gateway for `fn_mfin_vendor_statement` and `fn_mfin_customer_statement` (read their argument names and return shape from the live function first, read-only SQL), and one screen with a vendor and a customer variant, hosted by pages for the already-declared keys `mfin.money_out.vendor_statement` and `mfin.money_in.customer_statement`. Layout: opening balance, one line per transaction with a running balance, and an aging summary. Failed reads must show an error, never an empty statement.
> 3. Registry keys for B4/B5 are already declared by the approved migrations. Update the `page-hosts.test.tsx` counts only if the totals change, with a comment saying why.
> 4. Do not apply SQL, call any live RPC, upload, export or import against the live project. Those need the owner's explicit per-action approval.
> 5. Do not edit `src/features/mfin/vendor/**`, the `mfin.css` import order, or any already-applied migration. Do not weaken a guard test.
> 6. Re-run tsc, the touched suites, and eslint on new files. Commit with the Co-Authored-By and Claude-Session trailers, `git pull --rebase`, `git push origin MFIN-Reconciliation`. Report the commit SHA and test counts.

## Questions for the owner

1. ~~Registry provenance~~ Answered: approved, option A.
2. Does `fn_mfin_document_register` need `legalEntityId`? Which legal entity should uploads use when there is more than one?
3. For uploads, should a document type be asked for on the form (a code list), or left blank?
4. Confirm the export report key `bank-reconciliations` on the first export run.
5. Should the report screen add the bank-account filter? If so, which bank-account field should label the options?
6. B2 answered 2026-10-24: CSV from net banking first; paste rows as the AI fallback; preview the first 10 rows with fields. Open: send one real CSV (account details blanked) so the column names can be confirmed.
7. For B4/B5: which party statement columns (dates, opening balance, aging buckets) do the accountants expect?

## Live database state, checked read-only on 2026-10-24

- Applied already (so the three files in `supabase/migrations/20261024100*` need no re-run): the Document Vault tables, bucket and functions (ledger codes C10, C10b), `fn_mfin_vendor_statement` and `fn_mfin_customer_statement`, the reconciliation functions and tables.
- Test data: organizations **180 Amazon** and **221 Zappos (Test)** each have bank account `BANK-1010-TEST`, a February 2026 statement (4 lines: 2 match the books, 2 are deliberate exceptions) and posted journals. Only **221** has both a preparer (Riley Testadmin, MFIN_ADMIN) and an approver (Priya Sharma, CONTROLLER). Organization 180 has no approver. Organizations 178, 179, 181, 220 and 224 have no bank account, so the import screen has nothing to import into there until one is created.
- A bank statement line already in a statement for the same account is refused as a duplicate, so importing the same file twice is refused the second time.

## Journal Batch review (JB-01) — what to do, in order

1. **Nothing changes on screen until the owner approves and applies the SQL.** The proposed file replaces two existing functions (`fn_mfin_review_posting_batch`, `fn_mfin_posting_batch_json`, each guarded by an md5 check that refuses if either changed) and adds one (`fn_mfin_batch_review_summary`). It creates no table, changes no grant, and posts, edits or reverses no journal. Apply it in the Supabase SQL Editor, then run `mfin_jb_01_batch_review_VERIFY.sql`.
2. **Approve rights.** APPROVE on `MFIN_ACC_BATCH` is held only by CONTROLLER (Priya Sharma in organization 221). Riley Testadmin (MFIN_ADMIN) holds FULL_ACCESS, which never includes APPROVE, so Riley can open the panel but not review. No grant migration is needed.
3. **To see a review end to end in organization 221:** Riley creates a manual journal (a batch for that day appears); sign in as Priya, open Posting Batches, **Review**, check the totals, **Mark reviewed**. A batch whose journals were all created by Priya cannot be reviewed by Priya.
4. **Rules the server enforces** (the panel only mirrors them): REVIEWED needs at least one journal, every journal balanced and a zero batch difference; FLAGGED is always allowed but needs a note; a second REVIEWED in a row is refused; the reviewer must not be the sole creator of the batch's journals.
5. **Multi-period batches** are listed period by period with their own totals, flagged as mixed, and never split or re-dated. Today none exist.
6. **Bank GL figures.** Opening = ledger position before the batch's earliest journal date; closing = opening plus this batch's activity. Other batches posted the same day are not in closing. Totals add only bank accounts in the book's functional currency.
7. **Not built, by design:** a "Submitted" state (posting is automatic, so there is nothing to submit), a stored "Closed" state (the panel shows the review state and, separately, whether the periods are closed), and atomic posting of several draft journals (an accounting-engine change; reported, not added).
