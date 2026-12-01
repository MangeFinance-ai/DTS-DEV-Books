# MFin Build Prompts

Paste in order. Each prompt is self-contained apart from the Session Preamble (P0), which goes first in every session. Text inside the fenced blocks is what you paste. Text outside is for you.

---

## P0. Session Preamble (paste first, every session)

**Purpose:** gives Claude Code the rules, the conventions and the stop-for-approval behaviour. **Prerequisites:** none.

```
You are working on MFin, the finance application inside the DruthionOne platform (Supabase project "DruthionOne", schema mfin; Admin Hub in schema admin). Act as Principal Financial Systems Architect, PostgreSQL/Supabase Architect, Security Architect and Frontend Architect. Treat the file 01_Program_Charter_and_Locked_Decisions.md in the repository root (docs/mfin-playbook/) as the source of truth; if it is missing, ask me to add it before doing anything else.

Hard rules for this session:
1. Production is off limits. Work only on the Supabase development branch named in docs/mfin-playbook/ENV.md and on a Git feature branch. If ENV.md is missing or the branch cannot be confirmed as isolated from production, STOP and tell me.
2. Never create, post, edit or delete journal entries from reconciliation, matching, dashboard, import-preview or report code. New postings go only through the existing posting functions, into an OPEN period.
3. Reuse before you build. Before creating any table, function, screen or role, list the existing object you considered and say why it does not fit.
4. Every write path: security-definer function in schema mfin named fn_mfin_<area>_<verb>, fixed search_path (mfin, admin, pg_temp), guard with mfin.fn_mfin_write_org(<INTERFACE_CODE>, <PRIVILEGE>), tenant assertion, idempotency, advisory lock where two users could collide, append-only event row. Browser role keeps SELECT only.
5. Every new screen is registered in admin.application_interface with code MFIN_<MODULE>_<NAME>, mapped in role_interface_privilege, admins provisioned by the existing mechanism, direct URL protected by the backend. A screen without registration is not done.
6. Errors return a stable code (MFIN-<AREA>-nnn or RCN-nnn), a plain message, a corrective action and a correlation ID. Technical detail goes to logs only. Never expose bank numbers, tokens or infrastructure detail.
7. Maker-checker: wherever an approval exists, the approver must differ from the submitter, enforced in the database, including for administrators.
8. Use the synthetic organization "Meridian Test Co" for all data. Never touch organization 178 or any real customer data.
9. Before any migration or code change, show me the plan (objects, files, rollback) and WAIT for my "approved". After finishing, give the report in this exact shape: Reused / Created or changed / Tests (table: test, expected, actual, pass-fail) / Gate status / Open questions / Confirmation production unchanged.
10. If you need a decision, quote the relevant line from the Charter's Locked Decisions table (L1 to L20). If it is not covered, ask me one question and wait.

Confirm you have read docs/mfin-playbook/01_Program_Charter_and_Locked_Decisions.md and ENV.md, then wait for the next prompt.
```

**Passing response:** it confirms both files were read, names the dev branch, and waits.

---

## P1. Audit and Conventions File

**Purpose:** map what exists in the repository and the dev database so every later prompt extends instead of duplicates; write a `CLAUDE.md` so the conventions persist. **Prerequisites:** P0. Repository cloned; `docs/mfin-playbook/` contains files 00 to 03 and `ENV.md` (dev branch id, project ref, Git branch name).

```
Task P1: Read-only audit and conventions file. No schema or code changes in this task.

1. Repository: identify the frontend framework, design system, routing, API/RPC layer (direct Supabase RPC, REST, or both), existing MFin screens and their files, existing test setup, lint/format rules, how Admin Hub registration is done today (migration, seed script or function), and how administrator provisioning/role sync runs.
2. Database (dev branch, SELECT only): confirm schema mfin tables, functions, views, triggers, RLS policies and grants. Confirm the 45 MFin interfaces, the 4 MFin roles, the 8 privilege codes. Confirm the bank tables (bank_account, bank_statement, bank_statement_line) and that no bank_reconciliation* objects exist.
3. Verify the Charter's gap list G1 to G9 against what you find and add anything new.
4. Write docs/mfin-playbook/INVENTORY.md: tables (purpose, key columns), functions grouped by area, screens with file paths and interface codes, roles and privilege mappings, API conventions, test commands.
5. Write or update CLAUDE.md at the repository root with: the hard rules from the Session Preamble, naming conventions (fn_mfin_*, MFIN_<MODULE>_<NAME>, RCN-/MFIN- error codes), the RLS pattern (two restrictive policies + privilege-gated permissive SELECT, browser SELECT only), the report shape, and "never post journals outside posting functions".
6. Report: Reused (n/a) / Created (INVENTORY.md, CLAUDE.md) / Findings / Gate / Open questions / Production unchanged.
```

**Passing report:** INVENTORY.md and CLAUDE.md exist; the API layer is identified by name; gaps G1 to G9 each marked confirmed, not reproduced, or new. **Gate P1:** no database objects created; no screens changed.

---

## P2. Platform Foundations

**Purpose:** the shared plumbing every later phase needs: error catalogue, audit events, new roles, import privilege, book type normalization, the G1 fix, and the synthetic test organization. **Prerequisites:** P1 gate passed.

```
Task P2: Platform foundations on the dev branch. Show the plan and wait for "approved" before migrating.

A. Error catalogue (reuse if one exists): table or enum-backed registry mfin.business_error (code, area, message_template, corrective_action, http_status). Seed RCN-001 to RCN-010 from the Charter and MFIN-SETUP-, MFIN-AR-, MFIN-AP-, MFIN-GL-, MFIN-IMP- codes you find necessary while reading existing functions. Add a helper mfin.fn_mfin_raise(code, params jsonb) that raises with the code, message, action and a correlation id, and a lightweight mfin.operation_log for the technical detail (no bank payloads, no PII).

B. Audit events: if the platform already has an append-only audit table that MFin can use (check admin.*), document how; otherwise create mfin.audit_event (organization_id, entity_type, entity_id, action, actor, at, before/after jsonb limited to non-sensitive fields, correlation_id) with INSERT-only triggers that reject UPDATE and DELETE for every role including service_role.

C. Roles (Admin Hub, existing conventions, idempotent): ACCOUNTANT, CONTROLLER, OWNER, AUDITOR for application MFin, org-assignable. Map privileges on all 45 existing interfaces per the matrix in docs/mfin-playbook/03_Role_Journeys_and_UAT.md section 2. MFIN_ADMIN keeps everything. Run the existing provisioning/sync and prove an existing org and a new org both receive the grants.

D. Privilege IMPORT: add one row to admin.privilege (code IMPORT) if absent. Grant IMPORT on MFIN_ADM_IMPORT to MFIN_ADMIN, OWNER, ACCOUNTANT. Treat DOWNLOAD as the export privilege everywhere; do not add EXPORT.

E. Book types: migrate accounting_book.book_type values to a controlled list (PRIMARY, SECONDARY, TAX, CONSOLIDATION) with a CHECK, mapping existing values (PRIMARY stays; LEDGER and "DTS LLC" become PRIMARY only if they are the sole active book of their entity, else SECONDARY) and record the mapping in the migration. Add a partial unique index: one active PRIMARY book per legal entity.

F. Fix G1: make fn_mfin_period_for_date (and any writer that uses it) accept SOFT_CLOSED when the caller passes is_adjustment = true, consistent with the trigger. CLOSED, LOCKED, FUTURE_OPEN, NOT_OPEN remain blocked. Add tests.

G. Posted-journal immutability (G2): BEFORE UPDATE/DELETE triggers on journal_entry and journal_entry_line that reject changes to posted rows except the whitelisted reversal_journal_entry_id back-link and updated_* columns written by the existing void/reverse functions. Prove existing void, reverse, allocation and period-close tests still pass.

H. Synthetic organization: SQL fixture scripts (apply + teardown) that create "Meridian Test Co": one legal entity (INR, India), one PRIMARY book, fiscal calendar for 2026 with periods, default chart of accounts from fn_mfin_oob_account_spec, bank GL 1010 flagged reconciliation_required, one ORGANIZATION bank account mapped to 1010, 5 customers, 5 vendors, 10 products/services, users for each role (owner, accountant, controller, auditor) in a way the existing auth model supports.

Tests: migrations apply and roll back; existing Money In, Money Out, GL, period and import tests pass; role grants verified for both orgs; error helper returns code+action+correlation id; audit table rejects update/delete; soft-closed adjustment posts, closed-period adjustment is rejected; posted journal line update is rejected.

Report in the standard shape.
```

**Passing report:** all eight parts present; the test table shows existing regression suites passing; the fixture apply/teardown scripts exist under `supabase/fixtures/meridian/`. **Gate P2:** no FAIL rows; `IMPORT` privilege exists; four new roles visible in Admin Hub for the test org.

---

## P3. Company Setup Wizard (onboarding journey)

**Purpose:** a guided, plain-language setup so a non-accountant can go from empty organization to ready-to-transact in under 30 minutes, on top of the existing setup functions. **Prerequisites:** P2.

```
Task P3: Company Setup Wizard. Reuse fn_mfin_setup_organization, fn_mfin_provision_organization_defaults, fn_mfin_setup_status, fn_mfin_ensure_fiscal_years, fn_mfin_oob_* specs, fn_mfin_post_opening_balances, bank account functions and the import framework. Do not add new posting logic.

Screen: register MFIN_ADM_SETUP "Getting Started" under module MFIN_ADMIN, route /mfin/administration/getting-started, display_order 5. Also show a persistent "Setup n of 9 complete" card on MFIN_DASHBOARD until done.

Steps (each step shows: what it is in plain words, why it matters, a sensible default, Skip-for-now where safe, and a green check when complete; progress comes from fn_mfin_setup_status extended as needed):
1. Company and legal entity (name, country, functional currency, registration/tax numbers). One entity by default; "Add another company" later.
2. Financial year (start month; default from country) → generates fiscal calendar and periods; first period opens automatically.
3. Industry template → chart of accounts from the OOB spec plus an industry overlay (services, trading, SaaS, non-profit, construction, clinic). Overlays are data rows, not code. Show accounts in plain names with the code in small text.
4. Tax setup → regime/jurisdictions/categories/rates from the country default (India GST, US sales tax, UK VAT, none). Skippable.
5. Bank and cash accounts → create physical bank accounts (encrypted number, last 4 shown), each mapped to its own bank GL account (auto-create a child of 1010 per bank account, flagged reconciliation_required), plus petty cash. Explain that reconciliation needs one GL account per bank account.
6. Opening balances (as of go-live date) → a simple grid (bank balances, customer balances owed to you, vendor balances you owe, loans, equity) that posts one balanced opening journal through fn_mfin_post_opening_balances, with "Difference goes to Opening Balance Equity" shown live. Optional "Import from your old system" link to the Import Center (P9).
7. Customers and vendors → add a few manually or import later.
8. Products and services with prices and tax category.
9. People and roles → invite users, pick role (Owner, Accountant, Controller, Auditor) with a one-line description of each; warn when only one person exists ("You need a second person to approve reconciliations").

Rules: every step is idempotent and resumable; nothing is posted except the opening journal in step 6, which requires an OPEN period; the wizard never bypasses privileges; mobile layout is one step per screen.

Tests: fresh synthetic org completes all 9 steps; re-running a step does not duplicate data; opening journal balances; skipping tax leaves invoices working with zero tax; a user without MFIN_ADM_* privileges cannot open the wizard by URL; status card disappears when complete; Lighthouse mobile accessibility ≥ 90 on the wizard route.

Report in the standard shape, including screenshots (desktop and 360 px) saved under docs/mfin-playbook/screens/P3/.
```

**Gate P3:** an operator using only the wizard produces a company that can issue an invoice and record a receipt (verified in P4).

---

## P4. Money In for non-accountants

**Purpose:** audit the existing AR screens and make them usable by an owner on a phone, without changing posting rules. **Prerequisites:** P3.

```
Task P4: Money In audit and polish. Existing interfaces: MFIN_MI_CUSTOMER, MFIN_MI_INVOICE, MFIN_MI_PAYMENT, MFIN_MI_RECEIPT, MFIN_MI_COLLECTIONS. Existing functions: create/void AR invoice and credit note, create/void receipt, allocate/unallocate receipt, collections summary, document numbering. Do not change posting logic or amounts.

1. Audit each screen against: plain-language labels ("Invoice", "Record money received", "Who still owes you"), mobile layout at 360 px, empty/loading/error states, inline validation beside fields, unsaved-changes warning, currency shown on every amount, no dead buttons, disabled actions show reason + fix, keyboard and screen-reader basics. Produce a findings table (screen, issue, severity, fix).
2. Fix the findings. Add: invoice PDF (A4, entity branding from settings), "Send" via email using the platform's existing mail mechanism if present (else "Download" only, say so), payment-received flow that defaults the deposit account to the entity's main bank GL and explains "pick the account the money actually arrived in; this is what bank reconciliation checks", partial receipt against several invoices with live unallocated remaining in the receipt currency, credit note and void with reason, customer statement export (xlsx/CSV via DOWNLOAD).
3. Collections view: who owes what, overdue buckets, one-tap reminder (if mail exists), promise-to-pay note.
4. Register any new screen (e.g. MFIN_MI_STATEMENT) per the Admin Hub standard; map privileges for the five roles.
5. Tests: existing AR suites pass; invoice → receipt → allocation on the synthetic org; void creates a reversal journal and never edits the original; a receipt posted to Undeposited Funds is flagged "not reconcilable until deposited" with a link to the (future) deposit function and a written explanation; AUDITOR can read and download but not create; mobile screenshots.

Report in the standard shape.
```

**Gate P4:** findings table shows every High/Medium item fixed; regression suites pass; screenshots exist.

---

## P5. Money Out for non-accountants

**Purpose:** same treatment for AP and expenses. **Prerequisites:** P4.

```
Task P5: Money Out audit and polish. Existing interfaces: MFIN_MO_VENDOR, MFIN_MO_INVOICE (bills), MFIN_MO_PAYMENT, MFIN_MO_RECEIPT (refunds), MFIN_MO_EXPENSE. Existing functions: create/void AP invoice and credit note, create/void payment, allocate/unallocate, expenses list. Do not change posting logic.

1. Same audit table and fixes as P4, with labels "Bill", "Pay a bill", "Record an expense", "Who you owe".
2. Add: bill capture from a photo/PDF stored in the Document Vault (no OCR in V1; attach and type), due-date reminders, payment run preview (select bills, pick bank GL account, see total; recording only, no outbound payment), vendor statement export, expense categories mapped to accounts with plain names.
3. Deposit/transfer (fixes G7): add fn_mfin_create_bank_transfer that posts a balanced two-line journal between two cash/bank GL accounts of the same entity and book (including Undeposited Funds → bank), through fn_mfin_write_journal, with a screen MFIN_ACC_TRANSFER "Move money between accounts" under MFIN_ACCOUNTING. Each side becomes a reconcilable bank line. Register and map privileges.
4. Tests: existing AP suites pass; bill → payment → allocation; void reversal; transfer posts exactly one journal with two lines and both appear on their bank GL accounts; AUDITOR read-only; mobile screenshots.

Report in the standard shape.
```

**Gate P5:** transfer works and is visible on both bank GL accounts; regression passes.

---

## P6. Journal Batch Review

**Purpose:** a review and sign-off over the system-created posting batches, with no reposting. **Prerequisites:** P5.

```
Task P6: Journal Batch review. Existing: MFIN_ACC_BATCH screen, posting_batch (one per book/day/module, status_code POSTED), journal_entry.posting_batch_id, fn_mfin_list_posting_batches, fn_mfin_get_posting_batch.

1. Do not alter posting_batch. Create mfin.posting_batch_review (append-only): batch_id, organization_id, outcome (REVIEWED / FLAGGED), note, reviewed_by, reviewed_at. Reviewer must hold APPROVE on MFIN_ACC_BATCH and must not be the creator of every journal in the batch (record which rule applied).
2. Extend the batch screen: list with journal count, total debit, total credit, difference (must be 0.00), period status, review status; detail drawer listing journals with source document links; "Mark reviewed" / "Flag" with note. Flagged batches show on the dashboard for the Controller. Corrections happen through the normal journal/reversal flow and are linked by a later review note.
3. Add a view v_posting_batch_totals for the list.
4. Tests: totals equal the sum of lines; difference 0.00 for all existing batches; review cannot be edited or deleted; reviewer ≠ sole journal creator; no journal row changes during review.

Report in the standard shape.
```

**Gate P6:** no change to `posting_batch` or journals; review rows immutable.

---

## P7A. Reconciliation: database

**Purpose:** tables, constraints, triggers, security and the canonical GL view. **Prerequisites:** P6. Read the Charter decisions L3 to L13 before starting.

```
Task P7A: Bank Reconciliation database layer on the dev branch. Plan first, wait for "approved".

Verify first: bank_statement has no source_file_sha256/import_job_id; no bank_reconciliation* objects exist; account 1010 has reconciliation_required = true and control_account = false; the synthetic org has one PRIMARY book.

1. ALTER mfin.bank_statement ADD source_file_sha256 text, import_job_id uuid REFERENCES mfin.import_job(id); UNIQUE (bank_account_id, source_file_sha256) WHERE source_file_sha256 IS NOT NULL. Do not change bank_statement_line.

2. CREATE tables (all with id uuid default gen_random_uuid(), organization_id bigint FK admin.organization, created/updated audit columns, RLS as per convention, browser SELECT only):
   - mfin.bank_reconciliation: legal_entity_id, accounting_book_id, bank_account_id, statement_id, period_start, period_end, status CHECK IN ('DRAFT','SUBMITTED','APPROVED'), statement_opening, statement_closing, gl_closing, unmatched_gl_total, unmatched_bank_total, difference, auto_confirm_level CHECK IN ('NONE','HIGH_ONLY','HIGH_AND_MEDIUM') default 'HIGH_ONLY', prior_reconciliation_id, corrects_reconciliation_id, prepared_by, submitted_by/at, approved_by/at, rejected_by/at, rejection_note, version int default 1, snapshot jsonb, snapshot_sha256 text, notes.
   - mfin.bank_reconciliation_match: reconciliation_id, statement_line_id FK bank_statement_line, gl_line_id FK journal_entry_line (null only when status='EXCEPTION'), source_type CHECK IN ('RECEIPT','PAYMENT','JOURNAL'), source_id uuid, method CHECK IN ('AUTO','MANUAL'), rule_code CHECK IN ('R1','R2','R3','R4','MANUAL'), confidence CHECK IN ('HIGH','MEDIUM','LOW'), status CHECK IN ('SUGGESTED','CONFIRMED','EXCEPTION','REJECTED'), disposition CHECK IN ('TIMING','ADJUSTMENT_JOURNAL','NSF_REVERSAL','UNIDENTIFIED','DUPLICATE','ERROR_AT_SOURCE') null unless EXCEPTION, exception_note, assigned_to, confirmed_by/at, statement_amount, gl_amount.
   - mfin.bank_reconciliation_adjustment: reconciliation_id, statement_line_id, journal_entry_id FK journal_entry, description, amount, status CHECK IN ('PENDING','APPROVED'), raised_by, approved_by/at.
   - mfin.bank_reconciliation_event: reconciliation_id, action, actor, at, payload jsonb (no bank descriptions), correlation_id. INSERT only.

3. Integrity:
   - UNIQUE (statement_line_id) WHERE status='CONFIRMED'; UNIQUE (gl_line_id) WHERE status='CONFIRMED'; UNIQUE (statement_id) on bank_reconciliation WHERE status IN ('DRAFT','SUBMITTED','APPROVED'); UNIQUE (bank_account_id, period_end) WHERE status='APPROVED'; UNIQUE (journal_entry_id) on adjustment.
   - CHECK: CONFIRMED requires gl_line_id and statement_amount = gl_amount; EXCEPTION requires disposition and non-empty exception_note; approved_by <> submitted_by and approved_by <> prepared_by; APPROVED requires snapshot_sha256.
   - Triggers: tenant/entity/book alignment across statement line, GL line, bank account and reconciliation (reuse fn_mfin_assert_tenant_fk / fn_mfin_assert_entity_alignment); immutability for APPROVED reconciliations, CONFIRMED matches, approved adjustments, snapshots and events (reject UPDATE/DELETE for all roles including service_role); bank_statement and its lines become read-only once referenced by an APPROVED reconciliation; adjustment journal must be POSTED, same org/entity/book, and have at least one line on the bank account's GL account.

4. VIEW mfin.v_bank_gl_line (security_invoker): one row per posted, ACTIVE journal_entry_line whose account_id = an ORGANIZATION bank_account.gl_account_id in the same org, with signed_amount = debit - credit, posting_date = journal_date, journal_number, source_document_type/id, document_number and reference via LEFT JOIN to receipt (AR_RECEIPT) or payment (AP_PAYMENT), is_reversal flag (reversal_journal_entry_id back-link or source id with opposite sign). No grant to authenticated; used by security-definer functions only.

5. Fix G3 by adding fn_mfin_bank_gl_balance(bank_account_id, book_id, as_of) using the view; leave fn_mfin_bank_book_balance untouched and add a test that both agree on the fixture.

6. RLS: restrictive mfin_active_organization_only + must_change_password_guard; permissive SELECT gated by fn_mfin_privileged_orgs(ARRAY['MFIN_ACC_BANK_RECON'],'READ'). Normalize the bank tables' policy role from public to authenticated (G4) only if the existing tests still pass.

7. Tests: apply/rollback/reapply; each unique index rejects a duplicate; each check rejects its case; immutability triggers reject updates as service_role; view totals agree with the old balance function; existing bank import tests pass; Supabase security advisors show no new warnings.

Report in the standard shape, including the full DDL file paths and the rollback script path.
```

**Gate P7A:** every test row PASS; rollback tested; advisors clean.

---

## P7B. Reconciliation: matching engine and balance proof

**Purpose:** the database functions that do the work. **Prerequisites:** P7A.

```
Task P7B: Reconciliation functions on the dev branch. Plan, wait for "approved", then build. All functions follow rule 4 of the preamble, guard with MFIN_ACC_BANK_RECON and the privilege shown, write an event row, and never touch journal tables.

Functions:
1. fn_mfin_recon_start(p jsonb {statementId}) CREATE → DRAFT reconciliation. Validates: bank account ORGANIZATION and ACTIVE; GL account reconciliation_required and not control (RCN-003); exactly one active PRIMARY book for the entity (RCN-001); bank currency = book functional currency (RCN-011, add to catalogue); statement opening and closing not null and opening + Σ line amounts = closing to the cent (RCN-004); opening = last APPROVED closing for this bank account, or if none exists, requires {attestOpening:true, attestNote} and records it (RCN-002). Sets prior_reconciliation_id. Idempotent on statementId while DRAFT.
2. fn_mfin_recon_pool(p {reconciliationId, side, filters}) READ → statement side: lines of this statement plus unmatched lines of earlier statements for the same bank account; GL side: v_bank_gl_line rows for this bank account with posting_date <= period_end not in any CONFIRMED match, any age. Each row carries current match status and confidence.
3. fn_mfin_recon_auto_match(p {reconciliationId, autoConfirmLevel?}) UPDATE → deterministic engine:
   - normalize_reference(text): lowercase; split tokens; keep tokens containing a digit; strip a leading alphabetic prefix and leading zeros; keep length >= 4; return set. Document that PAY000123 and INV000123 both yield 123 only if that is >= 4 chars (it is not), so they do not collide; add tests for collisions.
   - Pool per the rules above, same bank account, same sign, exact amount.
   - R1 HIGH: shared normalized token (GL reference/document number/description vs bank reference/description) + |date diff| <= 10.
   - R2 HIGH: same date. R3 MEDIUM: |date diff| <= 2. R4 LOW: description word overlap >= 1 significant word, any date, or sole exact-amount candidate.
   - Run in order; each rule's matches leave the pool; a pair is made only if unique both ways; otherwise all candidates are written as SUGGESTED LOW.
   - Write SUGGESTED rows for every rule hit; set CONFIRMED only when confidence is covered by the effective auto_confirm_level (parameter, else reconciliation default HIGH_ONLY). Record method AUTO, rule_code, confidence, confirmed_by = caller.
   - Advisory lock on bank account; re-runs are idempotent (existing CONFIRMED untouched, stale SUGGESTED recomputed).
4. fn_mfin_recon_confirm(p {reconciliationId, version, matchId | statementLineId+glLineId}) UPDATE → manual or accept suggestion; DRAFT only; unique indexes arbitrate races; RCN-009 on duplicate.
5. fn_mfin_recon_unconfirm(p {reconciliationId, version, matchId}) UPDATE → DRAFT only; writes event; cannot touch AUTO matches after submit.
6. fn_mfin_recon_exception(p {reconciliationId, version, statementLineId, disposition, note, assignedTo?}) UPDATE → EXCEPTION row; disposition from the list; note mandatory.
7. fn_mfin_recon_adjustment_link(p {reconciliationId, version, statementLineId, journalEntryId, description}) UPDATE → validates the journal per P7A trigger rules and that no receipt/payment with the same bank account, amount and date already covers the bank line (RCN-007 "would duplicate"); PENDING.
8. fn_mfin_recon_adjustment_approve(p {adjustmentId}) APPROVE → approver ≠ raised_by.
9. fn_mfin_recon_summary(p {reconciliationId}) READ → statement closing C, GL closing G (fn_mfin_bank_gl_balance at period_end), unmatched GL U_gl (positive = deposits in transit, negative = outstanding payments), unmatched bank U_st, Difference = C + U_gl − U_st − G, counts by status/confidence, gate results (list of RCN codes failing), bank-side and book-side presentation like a standard reconciliation statement.
10. fn_mfin_recon_submit(p {reconciliationId, version}) UPDATE → all gates: difference 0.00; every statement line in the pool is CONFIRMED or EXCEPTION with disposition; every adjustment APPROVED; statement arithmetic; opening continuity; book/currency checks re-run. DRAFT → SUBMITTED; freezes matches; writes totals on the header.
11. fn_mfin_recon_reject(p {reconciliationId, version, note}) APPROVE → SUBMITTED → DRAFT with note; approver ≠ submitter.
12. fn_mfin_recon_approve(p {reconciliationId, version}) APPROVE → approver ≠ submitter and ≠ prepared_by (RCN-008); recompute summary and all gates; build canonical snapshot jsonb (sorted keys: header totals, every confirmed match with ids and amounts, exceptions, adjustments, actors, timestamps) and sha256; SUBMITTED → APPROVED; sets bank_statement.status = RECONCILED.
13. fn_mfin_recon_certificate(p {reconciliationId}) READ → returns the stored snapshot and recomputed hash; raises if they differ.

Fixture: load docs/mfin-playbook/fixtures/recon_july_august.sql (FloQast-derived synthetic data for Meridian Test Co: July statement 14 lines, 15 GL lines including a May cheque; August statement; August journals for fee, charge, interest; one NSF void). If the file is missing, generate it from 03_Role_Journeys_and_UAT.md section 5 and save it.

Tests (all in SQL, run as the accountant and controller test users):
- July auto-match with HIGH_ONLY: 8 CONFIRMED (3 R1, 5 R2), 1 SUGGESTED MEDIUM (R3, CHK 10455), 0 false matches; with HIGH_AND_MEDIUM: 9 CONFIRMED.
- Ambiguity: add two GL lines of equal amount and date; neither confirms.
- Reference collision test: PAY000123 vs INV000123 do not match on reference.
- July summary: C 9,025,600.16, U_gl 144,155.87, U_st 6,827.18, G 9,162,928.85, difference 0.00 after R3 is manually confirmed.
- Submit blocked while 5 bank lines lack dispositions (RCN-006); passes after dispositions; approve by controller succeeds; approve by accountant fails (RCN-008); self-approval by a user holding both roles fails.
- August: carry-forward of July's unmatched bank lines; after linking the three August journals and the NSF reversal, difference 0.00; without carry-forward the difference would be 6,827.18 (assert the engine includes them).
- Period-only pool would miss the May cheque (assert included).
- Concurrency: two sessions confirm the same GL line; one fails with RCN-009.
- Zero journal rows created or changed by any function (count before/after).
- Certificate hash matches; tampering a snapshot byte (in a test transaction as service_role) is rejected by the trigger.
- Existing bank import tests pass.

Report in the standard shape with the full test table.
```

**Gate P7B:** every test PASS, including the zero-journal-rows assertion and the two self-approval tests.

---

## P7C. Reconciliation: API layer

**Purpose:** expose the functions through the application's existing API conventions, add the import endpoint with checksum, and document contracts. **Prerequisites:** P7B. Skip the REST parts if P1 found the frontend calls Supabase RPC directly; still produce the contract document.

```
Task P7C: Reconciliation API. Follow the API conventions recorded in INVENTORY.md.

1. Statement import endpoint/action: accepts CSV or OFX, parses in the application layer (date, description, reference, money in, money out, running balance; OFX FITID becomes reference), computes SHA-256 of the raw bytes, requires stated opening and closing balances (from the file header when present, else form fields), calls fn_mfin_import_bank_statement in dry-run then commit, stores the checksum and import_job_id on the statement, rejects a repeat file (RCN-012 duplicate file, add to catalogue). The raw file is not stored; the parsed rows are not logged.
2. Thin operations mapping 1:1 to the P7B functions: start, pool, auto-match, confirm, unconfirm, exception, adjustment link/approve, summary, submit, reject, approve, certificate (JSON + PDF). PDF renders only from the certificate snapshot: entity, bank (last 4), period, bank-side and book-side statement, matched count/total, outstanding items, exceptions table, adjustments table, prepared/submitted/approved names and timestamps, snapshot hash in the footer.
3. Error mapping: database RCN-/MFIN- codes pass through with message, action and correlation id; nothing else leaks.
4. OpenAPI (if REST) or a typed client module (if RPC) checked into the repo; a Postman/HTTP test file that runs the July flow end to end against the dev branch.
5. Tests: import happy path; duplicate file; missing balances; each endpoint rejects the wrong role; certificate PDF regenerated twice shows identical content and the same hash; no endpoint creates journals.

Report in the standard shape.
```

**Gate P7C:** contract document exists; HTTP test file passes; duplicate-file rejection proven.

---

## P7D. Reconciliation: screens

**Purpose:** the user experience, for accountants and for owners who are not accountants. **Prerequisites:** P7C.

```
Task P7D: Reconciliation screens. Register MFIN_ACC_BANK_RECON "Bank Reconciliation" under MFIN_ACCOUNTING, route /mfin/accounting/bank-reconciliation, display_order 45 (after Bank Statements). Privileges: MFIN_ADMIN all; OWNER READ/CREATE/UPDATE/DOWNLOAD; ACCOUNTANT READ/CREATE/UPDATE/DOWNLOAD; CONTROLLER READ/APPROVE/DOWNLOAD; AUDITOR READ/DOWNLOAD. Also add a "Check the bank" tile on MFIN_DASHBOARD showing each bank account's last approved period, current difference if a draft exists, and a one-tap "Start" (hidden without CREATE).

Screen 1 Overview (/bank-reconciliation): bank account selector (entity-scoped, last 4 only), cards: Bank closing, Book balance, Difference, Items to look at; list of reconciliations (period, status chip, prepared by, approved by); actions Import statement, Start, Resume; status badges Draft / Waiting for approval / Approved / Sent back. Empty state explains in two sentences what reconciliation is and why it matters.

Screen 2 Workspace (/bank-reconciliation/:id): sticky summary bar: Statement closing | Book balance | Outstanding (yours) | Not in your books (bank's) | Difference with a green/red state; primary button "Match automatically" (shows the level in effect and the count it will confirm before running); two panels: Bank lines (date, description, reference, in/out, status chip) and Your records (date, document number, type with link to the receipt/payment/journal, amount, status chip); filters: unmatched only, suggestions, exceptions, prior period; selecting one of each enables "Match these"; a suggestion row shows confidence (High/Medium/Low) with a one-line reason ("same reference 10470, 1 day apart") and Confirm / Not a match; each bank line without a match has "Explain this" opening the exception drawer.

Screen 3 Exceptions and adjustments (tab in workspace): list with disposition, note, owner, linked journal; drawer offers the six dispositions in plain words ("Timing: it will show up next month", "Bank fee or interest: record it, then link the journal", "Payment bounced: void the receipt", "I don't know what this is", "Duplicate", "Mistake at source"); "Record it now" deep-links to the manual journal screen prefilled with date, amount, bank GL account and memo, then returns to link; adjustments need Controller approval, shown as a chip.

Screen 4 Submit and approve (tab): the balance proof laid out bank-side and book-side; gate checklist with green/red and the fix for each red (RCN code → plain text → action link); Submit (Accountant), Approve / Send back with note (Controller), each disabled with a visible reason when not allowed, including "You prepared this, so someone else must approve it".

Screen 5 Certificate (/bank-reconciliation/:id/certificate): read-only, printable, Download PDF, Download Excel (matches, outstanding, exceptions sheets), hash shown; auditors land here from the list.

Rules: mobile 360 px: panels stack, summary bar collapses to Difference + expand; no action is rendered without its privilege; every amount shows currency; all actions optimistic-lock on version and show "Someone else changed this, refresh" on conflict; no bank line description is sent to analytics or logs.

Tests: Playwright flows for accountant (import → start → auto-match → confirm R3 → exceptions → link journals → submit) and controller (review → send back → approve) on the fixture; role-based rendering tests for all five roles; direct URL without READ shows the authorized-only page; axe accessibility checks pass; screenshots at desktop and 360 px under docs/mfin-playbook/screens/P7D/.

Report in the standard shape.
```

**Gate P7D:** both Playwright journeys pass; screenshots exist; registration verified for an existing org and a new org.

---

## P7E. Reconciliation: UAT and sign-off

**Purpose:** run the human scripts from file 03 against the dev branch, record results, and get sign-off. **Prerequisites:** P7D.

```
Task P7E: Reconciliation UAT support. Reset the fixture. Produce a UAT workbook (xlsx) with one sheet per role script from docs/mfin-playbook/03_Role_Journeys_and_UAT.md section 4 (Owner, Accountant, Controller, Auditor), columns: step, expected, actual, pass/fail, tester, date, screenshot path. Pre-fill "expected" from the script. Provide reset instructions (apply fixture again) and a one-page "known limitations" sheet (one-to-many deposits, foreign currency, live feeds).

Then run the automated regression (P2 to P7D suites) and attach the results. Do not change code in this task except to fix defects found by UAT, each with its own test, and re-run the suites.

Report in the standard shape plus the path of the UAT workbook.
```

**Gate P7E:** UAT workbook shows every step PASS for all four roles, signed by at least two different people (preparer and approver). This is the gate for calling reconciliation done.

---

## P8. Dashboards, Reports and Excel export

**Purpose:** one-glance understanding of the business for owners, auditor-grade reports for controllers, Excel everywhere. **Prerequisites:** P7E.

```
Task P8: Dashboards and reports. Existing: MFIN_DASHBOARD with fn_mfin_dashboard_summary, six MFIN_RPT_* reports via fn_mfin_run_report, fn_mfin_general_ledger, fn_mfin_collections_summary. Reuse; do not duplicate calculations in the frontend.

1. Owner dashboard (MFIN_DASHBOARD): cards Cash today (sum of bank GL balances with per-account drill), Money coming in (open AR, overdue), Money going out (open AP, due this week), This month in vs out, Bank check status per account (from reconciliation), Setup progress (until done). Each card is a drill-down to the existing list screen with filters applied. Plain labels; accounting term in tooltip.
2. Controller dashboard tab: period status by entity, unreviewed batches, reconciliations waiting for approval, adjustments pending, exceptions open > 30 days, last 6 months in/out chart (one chart, no decoration).
3. Reports: keep the six; add Cash Flow (direct method from bank GL lines), General Ledger detail, Bank Reconciliation Status (per account per period), Audit Trail (events by entity/date/actor), Customer and Vendor statements. Every report: entity + period + as-of filters, consistent column order, totals row, and Export to Excel and CSV via DOWNLOAD using one shared exporter (header block: organization, entity, report, period, generated by, generated at, currency; number formats; frozen header row; file name <report>_<entity>_<period>.xlsx). Register new reports as MFIN_RPT_* interfaces and map privileges (AUDITOR read+download).
4. Views for reporting may be normal SQL views only (no materialized views in this program).
5. Tests: dashboard numbers equal report numbers for the same period (write a test that compares them); trial balance debits = credits; balance sheet balances; cash flow ties to bank GL movement; exports open in Excel/LibreOffice and match screen totals; AUDITOR can export, cannot create; mobile layout screenshots.

Report in the standard shape.
```

**Gate P8:** the dashboard-equals-report test passes; every report exports.

---

## P9. Import Center and migration presets

**Purpose:** let a company move from QuickBooks, Tally, NetSuite, Bill.com, Xero or a spreadsheet into MFin safely, and let accountants bulk-load data later. **Prerequisites:** P8.

```
Task P9: Import Center. Existing: MFIN_ADM_IMPORT screen, import_job/import_row, fn_mfin_import_run (entities), fn_mfin_import_open_documents, fn_mfin_import_bank_accounts, fn_mfin_import_bank_statement, fn_mfin_import_field_spec, fn_mfin_post_opening_balances. Reuse the framework; extend the entity list only where missing.

1. Import Center UX (extend MFIN_ADM_IMPORT): choose what to import (Customers, Vendors, Chart of accounts, Products/services, Open customer invoices, Open vendor bills, Opening balances / trial balance, Bank statement, Journals), choose source preset (Generic CSV, QuickBooks Online export, QuickBooks Desktop IIF/CSV, Tally (Day Book / Ledger / Masters XML or CSV export), NetSuite saved-search CSV, Xero CSV, Bill.com CSV), download the MFin template for that entity, upload, map columns (presets prefill; user confirms), dry-run with row-level results (valid / rejected / warning and the reason), then Commit. Requires privilege IMPORT. Every run is an import_job with rows; results exportable.
2. Presets are data: mfin.import_preset (source_system, entity_code, mapping jsonb, transforms jsonb such as date format, debit/credit columns, sign conventions, account-code crosswalk) seeded for the sources above using their documented export column names; where a source's export format is uncertain, mark the preset "community" and show that label. Users can save their own mappings per organization.
3. Migration wizard (a guided sequence inside the Import Center): 1 masters → 2 chart of accounts crosswalk (map old account codes to MFin accounts; unmapped go to a review list) → 3 open invoices and bills (post via existing functions into the go-live period) → 4 opening trial balance as of go-live (one balanced journal through fn_mfin_post_opening_balances; shows difference live) → 5 first bank statement → 6 "Compare": imported trial balance vs the source totals the user types in, and open AR/AP totals vs source; shows differences by account; go-live is marked complete only when differences are zero or explicitly accepted with a note by a Controller.
4. Export side: every list screen gets Export (DOWNLOAD) using the shared exporter from P8, so data can leave MFin as easily as it arrives.
5. Security: file parsing in the application layer with size and type limits; no file retained after the job; row payloads stored in import_row are limited to the mapped business fields.
6. Tests: each preset imports its sample file into the synthetic org with zero rejected rows; dry-run writes nothing; commit is idempotent on re-upload of the same file (job-level checksum); opening journal balances; the Compare step detects a deliberately wrong source total; IMPORT privilege enforced; AUDITOR cannot import.

Report in the standard shape, with the list of presets and their confidence (documented / community).
```

**Gate P9:** at least Generic CSV, QuickBooks Online and Tally presets pass end to end; Compare step works.

---

## P10. Mobile and accessibility pass

**Purpose:** make the whole MFin usable on a phone and by assistive technology. **Prerequisites:** P9.

```
Task P10: Mobile and accessibility pass across all MFin routes. Do not change business logic.

1. Audit every registered MFin route at 360×740 and 768 px: navigation (collapsible sidebar / bottom bar), tables become cards or horizontally scroll with a frozen first column, forms are single column with large touch targets, numeric keyboards for amounts, date pickers usable by touch, modals become full-screen sheets, sticky primary action.
2. Accessibility: axe and Lighthouse ≥ 90 on every route; focus order, labels, contrast, error announcements, keyboard operation of the matching workspace (select bank line, select record, confirm).
3. Performance budget: first contentful paint < 2.5 s on a throttled mobile profile for Dashboard, Invoices, Reconciliation workspace; paginate lists over 200 rows.
4. Produce the findings table, fix, re-measure, and save before/after screenshots under docs/mfin-playbook/screens/P10/.

Report in the standard shape with the per-route scores table.
```

**Gate P10:** all routes ≥ 90; no route fails keyboard operation.

---

## P11. Security review and controlled release

**Purpose:** prove the controls, then release in a controlled way. **Prerequisites:** P10 and a named release approver.

```
Task P11: Security review and release preparation. No production changes in this task until the checklist is signed; then execute only the "Release steps" exactly.

A. Security review on the dev branch: Supabase security and performance advisors (zero unexplained critical); RLS test suite that, as each of the five roles and as anon, attempts SELECT/INSERT/UPDATE/DELETE on every mfin table and every new function, cross-organization and cross-entity, expecting rejections; verify no browser DML grants; verify service_role cannot alter approved reconciliations, snapshots, events or posted journals; verify no bank numbers, tokens or file contents appear in logs or error responses (grep the log sink); dependency audit of the frontend/backend packages; secrets scan of the repository.
B. Release checklist (docs/mfin-playbook/RELEASE_<date>.md): ordered migration list with checksums, rollback scripts tested on a fresh branch restore, feature flags (reconciliation, import center, new dashboard) default OFF, smoke-test script, owner and approver names, go/no-go record.
C. Release steps (only after the checklist is signed): merge migrations to production with flags OFF; run read-only smoke checks (counts unchanged on existing tables, new tables empty, functions present); turn the reconciliation flag ON for the pilot organization only; run the pilot's first reconciliation on a real statement with a Controller present; collect results; turn on for others by explicit approval.
D. Final report: everything in the standard shape plus the signed checklist path, migration ids applied, flag states per organization, and the rollback command sequence.
```

**Gate P11:** signed checklist; production smoke checks pass; pilot reconciliation approved by a real Controller.

---

## Appendix: the report shape (copy when asking for a re-report)

```
## Reused
## Created or changed
## Tests
| test | expected | actual | pass/fail |
## Gate status
## Open questions
## Confirmation: production unchanged
```
