# MFin Program Charter and Locked Decisions

Version 1.0, 2026-10-21. Source of truth for every build prompt. Change only by written approval from the product owner; record the change in section 9.

## 1. What MFin is

A multi-tenant finance application for companies that want to track money in, money out, invoices and bills, keep a correct General Ledger, and prove their bank balance every month, without needing an accountant to operate it. It must be safe enough that a finance controller and an auditor can rely on it, and simple enough that a startup founder can use it on a phone.

**Design principles (apply to every screen and function)**
1. **One source of truth.** The posted General Ledger (`mfin.journal_entry` + `journal_entry_line`) is the only authoritative record of money. Everything else (receipts, bills, reconciliation, dashboards) points to it.
2. **Posted is immutable.** Corrections are reversals or new journals, never edits.
3. **Money changes only through authorized backend functions.** The browser never writes financial tables directly.
4. **Separation of duties.** Prepare and approve are different people, enforced in the database.
5. **Plain language first.** Screens say "Money In", "Get paid", "Pay a bill", "Check the bank"; accounting terms appear in tooltips and reports.
6. **Tenant isolation everywhere.** Organization and legal entity are enforced in every function and policy, not only in navigation.
7. **Additive change.** New capability adds tables, functions and screens; it does not alter existing posting logic.
8. **Expandable by configuration.** Chart-of-accounts templates, tax regimes, code lists and import presets are data, so new industries and countries are added without code changes.

## 2. Who uses it (personas)

| Persona | Typical title | What they need | Role (today / to add) |
|---|---|---|---|
| Owner-operator | Founder, small business owner | Set up the company, see cash, send invoices, pay bills, know if the bank matches | `MFIN_ADMIN` today; `OWNER` role to add (admin minus approval of own work) |
| Bookkeeper / Accountant | Accountant, AR/AP clerk | Record receipts and payments, import statements, run matching, prepare the reconciliation | `AR_ADMIN`, `AP_ADMIN` today; `ACCOUNTANT` role to add |
| Controller / Approver | Finance manager, CFO, outside CPA | Approve reconciliations and adjustments, close periods, sign reports | `FINAD` today; `CONTROLLER` role to add with APPROVE |
| Auditor / Investor | External auditor, board member | Read-only access to reports, certificates and audit trail; export | `AUDITOR` role to add (READ + DOWNLOAD only) |
| Platform admin | Druthion staff | Provision organizations, roles, interfaces | Existing Admin Hub roles; no finance approval rights |

## 3. What exists today (verified in the live database on 2026-10-21, read-only)

**Schema `mfin`:** 47 tables, 1 view. 130+ functions, all `fn_mfin_*`, security-definer, guarded by interface code + privilege. RLS on every table; browser role has SELECT only.

**Registered MFin screens (45 interfaces, 7 modules).** Codes follow `MFIN_<MODULE>_<NAME>`:

| Module | Interfaces |
|---|---|
| Dashboard | `MFIN_DASHBOARD` |
| Money In | Customer, Customer Invoice, Payment, Receipt, Collections (`MFIN_MI_*`) |
| Money Out | Vendor, Vendor Invoice, Payment, Receipt, Expense (`MFIN_MO_*`) |
| Accounting | Journal Entries, Posting Batches, General Ledger, Bank Statements (`MFIN_ACC_*`) |
| Reporting | Trial Balance, Balance Sheet, Income Statement, AR Aging, AP Aging, Project Margin (`MFIN_RPT_*`) |
| Documents | Document Vault |
| Administration | Legal Entities, Currencies, Accounting Books, Fiscal & Periods, Chart of Accounts, Document Numbering, Payment Terms, Products & Services, Projects, Locations, Code Lists, Tax Regimes/Jurisdictions/Categories/Rates, Bank Accounts, Import (`MFIN_ADM_*`) |

**Roles for MFin:** `MFIN_ADMIN` (platform-protected), `FINAD`, `AR_ADMIN`, `AP_ADMIN`. No accountant, controller, owner or auditor role exists yet.

**Privilege codes:** READ, CREATE, UPDATE, DELETE, APPROVE, PUBLISH, DOWNLOAD, FULL_ACCESS. No IMPORT or EXPORT.

**Key existing capabilities to reuse, never rebuild:** organization setup and defaults (`fn_mfin_setup_organization`, `fn_mfin_provision_organization_defaults`, `fn_mfin_setup_status`), out-of-the-box chart/currency/tax/code-list templates (`fn_mfin_oob_*_spec`), fiscal year generation and period lifecycle (open, soft-close, close, reopen), document numbering, AR and AP invoices, credit notes, receipts, payments, allocation, voids with reversal journals, manual journals, opening balances, posting batches, general ledger, reports (`fn_mfin_run_report`), dashboards (`fn_mfin_dashboard_summary`, `fn_mfin_collections_summary`), import framework with dry run (`fn_mfin_import_run`, `fn_mfin_import_open_documents`, `fn_mfin_import_bank_accounts`, `fn_mfin_import_bank_statement`), encrypted bank accounts with reveal logging, bank statements and lines.

**Known defects and gaps found in the audit (fix list for P2):**
- G1. ~~Adjustment journals cannot be posted into a soft-closed period through the standard writers~~ — **re-verified 2026-10-22, read-only against production: already correct, no fix needed.** `fn_mfin_create_manual_journal_core` reads `isAdjustment` from its payload, passes it to `fn_mfin_write_journal(..., p_is_adjustment)`, which sets `journal_entry.is_adjustment`; the `trg_mfin_guard_journal_period` trigger already allows `is_adjustment = true` entries into a `SOFT_CLOSED` period and blocks everything else. The full path — payload key to trigger check — is consistent end to end. P2 will not touch this; L20 is superseded by this finding.
- G2. No immutability triggers on posted journal lines (protection is by grants only).
- G3. `fn_mfin_bank_book_balance` ignores accounting book and ACTIVE flags.
- G4. Bank-table RLS policies are granted to role `public` instead of `authenticated` (works, inconsistent).
- G5. `bank_statement.opening_balance/closing_balance` are nullable; reconciliation requires them.
- G6. `accounting_book.book_type` is free text (PRIMARY ×3, LEDGER ×1, "DTS LLC" ×1).
- G7. No deposit/transfer function: money parked in Undeposited Funds cannot be moved to a bank GL account.
- G8. No shared business-error catalogue or correlation IDs.
- G9. `account_period_balance` has no writer (0 rows).

**Not verified (prompts must verify first):** the repository (no folder was connected during the audit), the REST/API layer if any, the UI framework and design system, the `v_bank_account` view, the October 8 catalogue.

## 4. Resolving the four reference documents

You supplied four design documents (two reconciliation specifications, one privacy-first live-feed variant, one payroll prompt used as a style reference). Where they disagree with each other or with the live database, this charter decides:

| Topic | Documents said | Locked |
|---|---|---|
| Interface code | `MFIN_ACCOUNT_BANK_RECON` | **`MFIN_ACC_BANK_RECON`** (matches the live `MFIN_ACC_*` convention; treat the other as an alias in documents only) |
| Auto-confirm default | One said HIGH only; one said configurable with HIGH_ONLY default; the earlier design said MEDIUM | **`auto_confirm_level` = NONE / HIGH_ONLY / HIGH_AND_MEDIUM, default HIGH_ONLY.** Medium becomes auto only by an authorized configuration change, logged. |
| Materialized view | One wanted a restricted reporting MV; one said not needed in V1 | **Not in V1.** Normal views only. Revisit after profiling with a documented refresh and access model. |
| Bank data persistence | Privacy-first document: do not persist raw feed lines; keep minimal evidence | **V1 persists statement lines** (the existing `bank_statement_line` design) because they are the audit evidence and imports are the V1 source. Raw files are not stored; only a checksum. Account numbers stay encrypted (existing). **Direct bank feeds are V2**, built with the provider adapter, keyed-digest transaction identity and minimal persistence from that document. |
| Journal Batch | Reuse `posting_batch`; add submit/review | **Reuse `posting_batch` read-only.** Batches are system-created per book, day and module by the posting functions, so "create a batch and include journals" does not fit the model. Add a separate append-only `posting_batch_review` (reviewed_by/at, outcome, note) rather than altering `posting_batch`. No reposting ever. |
| Reconciliation tables | Four tables | **Four tables** (`bank_reconciliation`, `_match`, `_adjustment`, `_event`); exceptions live on the match row. |
| Two `bank_statement` columns | "Verify if genuinely required" | **Required for V1 imports:** `source_file_sha256`, `import_job_id`. |
| Error catalogue | RCN-001 … RCN-010 | **Adopted as a platform capability** (`MFIN-` prefix per module, `RCN-` for reconciliation) with correlation IDs. |
| Period close vs approval | Approval must not close the period; a missing reconciliation must not block invoicing | **Adopted.** Reconciliation status is a readiness warning on period close, never a hard block on day-to-day transactions. |
| Roles | Accountant / Controller / MFin Admin | **Add `ACCOUNTANT`, `CONTROLLER`, `OWNER`, `AUDITOR`** through Admin Hub; keep existing four. Admins get every privilege on new interfaces automatically, but maker-checker still applies to them. |
| Payroll document | Style and Admin Hub registration rules | **Adopted as the registration standard** (section 6). Payroll itself is a separate program, not in this playbook. |

## 5. Locked decisions (answer Claude Code's questions from here)

| ID | Decision |
|---|---|
| L1 | Development only on a Supabase dev branch plus a Git feature branch. Production and organization 178 are never written. |
| L2 | All tests use the synthetic organization "Meridian Test Co" (one entity, INR or USD per fixture) created by P2. |
| L3 | Matching target is always `journal_entry_line.id` on the bank GL account. Receipts and payments are enrichment. |
| L4 | GL pool = posted bank-GL lines dated on or before period end, any age, not yet confirmed. Bank pool = this statement plus unmatched lines from earlier statements of the same account. |
| L5 | Amount tolerance 0.00. One bank line to one GL line in V1. One-to-many stays an exception. |
| L6 | Rules R1 (reference + amount, ±10 days) HIGH, R2 (amount + same date) HIGH, R3 (amount, ±2 days) MEDIUM, R4 (description or unique amount) LOW suggestion. Unique both ways or not confirmed. |
| L7 | Reconciliation never posts. Fees, interest and corrections are journals raised in the normal journal screen and linked. NSF: void the receipt first, then match the reversal line. |
| L8 | Adjustment approval approves the link to an already-posted journal, nothing more. |
| L9 | Difference = statement closing + unmatched GL − unmatched bank − GL closing = 0.00 exactly. Zero difference alone never passes; undocumented bank lines block submit. |
| L10 | Lifecycle DRAFT → SUBMITTED → APPROVED, with REJECT back to DRAFT. Approver ≠ submitter, enforced in the database, even for admins. |
| L11 | A bank account is reconcilable only if its GL account has `reconciliation_required = true` and `control_account = false`, and the entity has exactly one eligible active book (book_type PRIMARY after P2 normalizes types). |
| L12 | Currency: bank account currency must equal the book's functional currency in V1. |
| L13 | Certificate renders from an immutable approved snapshot (jsonb + sha256). Hash the canonical snapshot, not the PDF bytes. |
| L14 | Export = privilege DOWNLOAD on the interface. Import = new privilege code `IMPORT` (added once in `admin.privilege` by P2) granted on the target interface plus `MFIN_ADM_IMPORT`. |
| L15 | Every new screen is registered in `admin.application_interface` under the right module, admins receive all privileges by the existing provisioning mechanism, direct-URL access is backend-enforced. Not done = not finished. |
| L16 | Every write function: security definer, fixed search_path, interface+privilege guard, tenant assertion, idempotency key, advisory lock where concurrent, append-only event. |
| L17 | UI: existing MFin design system; responsive at 360 px width; no decorative buttons; disabled actions show the reason and the fix; every amount shows the entity currency. |
| L18 | Reports export to Excel (xlsx) and CSV through DOWNLOAD; exports carry organization, entity, period, generated-by and generated-at in the header. |
| L19 | Migration imports always run dry-run first, then commit; every import is a job with row-level results; imported trial balance must agree before go-live is marked complete. |
| L20 | Fix G1 (soft-closed adjustments) in P2 so that adjustments flagged `is_adjustment` can post into SOFT_CLOSED through all writers; CLOSED and LOCKED stay blocked. |

## 6. Admin Hub registration standard (Definition of Done for any screen)

1. Owning application MFin; module chosen from the seven existing modules (or a new module only with approval).
2. Interface registered with code, name, route, type PAGE, display order, status.
3. Supported privileges mapped in `role_interface_privilege` for `MFIN_ADMIN` (all), and for `ACCOUNTANT`, `CONTROLLER`, `OWNER`, `AUDITOR` per the matrix in file 03.
4. Existing administrator provisioning / role sync run; verified for an existing organization and a newly provisioned one.
5. Sidebar shows it only to users with READ; direct URL without READ returns a readable "not authorized" page; backend functions reject calls without the privilege.
6. Registration is idempotent (re-running creates no duplicates).

## 7. Non-negotiable controls

- No journal creation inside reconciliation, matching, dashboards or imports except through the existing posting functions with an eligible OPEN period.
- No self-approval anywhere approval exists.
- No raw bank files, credentials or full account numbers stored, logged or sent to any AI service.
- No frontend DML grants on financial tables.
- No production change without the P11 release checklist signed.

## 8. Out of scope for this program

Live bank feeds (V2), multi-currency reconciliation, one-to-many matching, sub-ledger vs control account reconciliation, TDS/GST automation, payroll (separate program), materialized views, AI-assisted matching, outbound payments (paying bills from inside MFin), two-way sync integrations (V2; V1 is import/export files only).

## 9. Change log

| Date | Change | Approved by |
|---|---|---|
| 2026-10-21 | Version 1.0 | |
