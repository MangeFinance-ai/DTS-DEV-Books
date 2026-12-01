# Sprint 6 recon (read from the migrations and code; no code written, nothing run, G1)

WHERE THINGS LIVE (none of it under vendor/**)
- Expense: src/features/mfin/screens/ExpenseScreen.tsx (118 lines) is a READ-ONLY list. There is NO expense table: listExpenses -> mfin-ledger.gateway -> fn_mfin_list_expenses (20260930232000), which aggregates AP invoice lines by expense account. Interface MFIN_MO_EXPENSE.
- Vendor Invoice: MoneyWorkspace.tsx (direction 'out') + InvoiceFormModal (create) + InvoiceDetailScreen + VendorBillPrint. Vendor: src/features/parties (PartyScreen, PartyFormPage, /mfin/admin/vendors/*).
- vendor/** holds only ported pieces: money-in/{Payments, CreateInvoiceFlow (UNMOUNTED), forms/*}, money-out/forms/VendorAllocateForm, components/ui, lib. So Sprint 6 screens can be written under src/features/mfin/screens without touching a port-identical file (D5 stands).

POSTING (fn_mfin_post_document(kind, id), 20260930231000; the only definition)
- Kinds that exist: AR_INVOICE, AP_INVOICE, AR_RECEIPT, AP_PAYMENT. Hard-coded in the function: there is NO posting-template TABLE to configure.
- AP bill: Dr each line's expenseOrAssetAccountId, Dr 1300 input tax (when any), Cr vendor.payable_account_id. Posts AUTOMATICALLY at COMMIT (deferred constraint trigger).
- Paid company expense (Dr expense / Cr bank, no AP left) = NO kind. Today a paid expense is two documents: an AP bill, then an AP_PAYMENT allocated to it (leaves no AP balance, but is not one step and needs a bank/cash account on the payment).
- Employee-paid expense (Dr expense / Cr reimbursement payable) = NO kind and no "employee payable" concept; the only credit account is the vendor's own payable_account_id. An employee could be a vendor whose payable account is a reimbursement-payable account: a convention, not a feature.
- => G2 stands: two of the four Sprint 6 paths have no posting template. Per the build rule they stay DISABLED and listed, not invented.

CREATE TODAY (AP)
- fn_mfin_create_ap_invoice(p_header, p_lines) = idempotent wrapper (requestId -> document_request) over _core (20261007210000). Header keys: legalEntityId, vendorId, accountingBookId, accountingPeriodId, paymentTermId, vendorInvoiceNumber, invoiceDate, dueDate, transactionCurrencyCode (+requestId). Line keys: description, quantity, unitPrice, taxAmount, projectId, expenseOrAssetAccountId. Inserts DRAFT, then the deferred trigger posts. Every FK tenant-checked; foreign currency refused; unknown keys refused.
- Privilege MFIN_MO_INVOICE CREATE. Duplicate guard today: unique (legal_entity_id, vendor_id, vendor_invoice_number) (20260914100000).

AN 'OTHER' VENDOR WITH EXISTING COLUMNS
- mfin.vendor has vendor_code (unique per ORGANIZATION, case/space-normalised: vendor_org_code_norm_uq), vendor_name, legal_name, legal_entity_id, payable_account_id, payment_term_id, default_currency_code, w9_status, is_1099, status. One flagged row per entity is possible (distinct codes, e.g. OTHER-<entity>), but there is NO flag column: only a naming convention. (is_demo exists but means something else.)
- No payee-snapshot column on ap_invoice: only vendor_invoice_number and line descriptions. A per-bill payee name needs a column (migration) or a description convention (display only, weak).
- CONFLICT: the unique index (entity, vendor, vendor_invoice_number) would refuse two different merchants' bills that share a supplier invoice number once both sit under the one 'Other' vendor. The Sprint 6 duplicate rule (vendor + normalised number + currency) cannot be reused as is for 'Other'.

AP NUMBER
- document_sequence supports AP_INVOICE (key: org, entity, document type, fiscal year; prefix, suffix, padding, reset YEARLY|NEVER). 20260923110000 seeds the prefix 'BILL-'. 'AP-2026-000001' is that same series reconfigured (prefix AP, YEARLY, padding 6): CONFIG on the Document Numbering screen, no code. The number is issued at create into internal_document_number. The Sprint 2 peek is AR only; an AP peek would be a second function of the same shape.
