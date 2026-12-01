# Sprint 2 map (read from the migrations; nothing here was run, G1)

NUMBERING (reuse; stop-condition NOT hit: the logic exists)
- Table mfin.document_sequence (org, legal entity, document_type_code, fiscal_year_id; prefix, suffix, padding_length, reset_frequency, next_number, status). Defined 20260914100000.
- mfin.fn_mfin_issue_document_number(org, entity, 'AR_INVOICE', fiscal_year) (20260914100000 L200): one UPDATE ... RETURNING next_number-1 (row lock), assembly prefix[-YYYY]-padded+suffix. Fails closed: no sequence, inactive, reset not YEARLY/NEVER.
- It is called INSIDE fn_mfin_create_ar_invoice_core (20261007210000 L497), so the number is issued when the DRAFT is created, not at issue. A rejected payload never reaches it (validations run first). The fiscal year is the chosen accounting PERIOD's.
- Manual AR numbers: not allowed (header keys are fixed; no number key). AP keeps the vendor's own number separately.

CREATE
- fn_mfin_create_ar_invoice(p_header, p_lines) (20260930239000 L698) = idempotent wrapper over _core: requestId -> mfin.document_request (fn_mfin_request_claim/complete): a repeat returns the first id. client_request_id therefore EXISTS.
- _core (20261007210000 L411): always status DRAFT, posted_journal_entry_id null. Header keys allowed: legalEntityId, customerId, accountingBookId, accountingPeriodId, paymentTermId, invoiceDate, dueDate, transactionCurrencyCode. Line keys: description, quantity, unitPrice, taxAmount, projectId, revenueAccountId. Every FK checked by fn_mfin_assert_tenant_fk against the caller's organization. Totals computed server-side (line_amount = quantity x unit_price). Foreign currency refused.

UPDATE (G9)
- fn_mfin_update_ar_invoice(id, patch) (20260914100000 L685): patch keys dueDate, paymentTermId ONLY; allowed only while posted_journal_entry_id is null (any DRAFT); needs MFIN_MI_INVOICE UPDATE. No version check.

COLUMNS
- row_version: NOT on ar_invoice (only on import/fiscal tables). expected_version: does not exist.
- service period: NOT on ar_invoice. recurring_invoice_proposal has service_period_start/end (recurring only).
- The render model (live function, snapshot supabase/ats-adoption/live-snapshots/fn_mfin_build_ar_invoice_render_model.live.sql) takes the service period from p_options and DEFAULTS to the invoice's ACCOUNTING PERIOD dates. The print page passes {} so every printed invoice shows its accounting period as "Service Period" (a finding: it is not the service month).

SPRINT 2 CONSEQUENCES
- Peek: new read-only function; the assembly is repeated (the applied issue function cannot be edited). SQL test compares peek with issue.
- Service period: two nullable columns + a wrapper that keeps the applied _core untouched. Print passes the saved period as render options.
- Idempotency exists (nothing added). expected_version and row_version are missing: added (additive).
- No Docker or psql here: every SQL test is UNVERIFIED.
