# MFIN v2 map (Sprint 0). One line per item: path, purpose. Base: nov-release (see DECISIONS.md D1).

Routes (registered by supabase/migrations/20260912100000_register_full_mfin_navigation.sql; resolved by src/features/mfin/MfinRoutes.tsx)
- Customer: /mfin/money-in/customers -> pages/MoneyInCustomerPage.tsx -> screens/PartyScreen.tsx (+ vendor/screens/money-in/forms/CustomerForm.tsx)
- Customer Invoice: /mfin/money-in/invoices (list) -> pages/MoneyInInvoicePage.tsx; new -> pages/InvoiceBuilderPage.tsx
- Customer Invoice detail: /mfin/money-in/invoices/<uuid> (and /money-out/) -> pages/InvoiceDetailPage.tsx -> screens/InvoiceDetailScreen.tsx (was a drawer, Sprint 1.4); print: /mfin/money-in/invoices/<uuid>/print (MfinRoutes.tsx)
- Payment /mfin/money-in/payments; Receipt /mfin/money-in/receipts; Collections /mfin/money-in/collections; Recurring /mfin/money-in/recurring-invoices
- Vendor /mfin/money-out/vendors; Vendor Invoice /mfin/money-out/invoices; Payment /payments; Receipt /receipts; Expense /expenses (screens/ExpenseScreen.tsx)
- Component keys are a frozen allowlist: mfin-component-registry.ts (CLAUDE.md rule 5); drift guard: mfin-navigation-registration.test.ts

Invoice create / save / post
- services/mfin-invoice.gateway.ts: createArInvoice / createApInvoice -> RPC mfin.fn_mfin_create_ar_invoice / _ap_invoice (core: fn_mfin_create_ar_invoice_core)
- screens/InvoiceFormModal.tsx (useInvoiceDraft, 700+ lines, do not grow); screens/InvoiceBuilderScreen.tsx is the existing full-page builder
- Post: mfin.fn_mfin_post_document; void: fn_mfin_void_ar_invoice; settlement: fn_mfin_recompute_ar_invoice_settlement
- Credit notes: mfin.fn_mfin_create_ar_credit_note / _ap_; UI in screens/InvoiceDetailScreen.tsx via services/mfin-lifecycle.gateway.ts

Projects, defaults, rates
- Projects master: pages/AdminProjectsPage.tsx -> screens/ProjectFormScreen.tsx; table mfin.project
- mfin.project stores customer_id, legal_entity_id, billing_type_code, customer_bill_rate, billing_model, project_type, parent_project_id, lifecycle_status_code
- Payment term / billing currency on project: not confirmed (see GAPS G3)
- Project-to-customer link: mfin.project.customer_id (FK), read in 20261014233128_wfo_functions_use_mfin_project_2.sql
- Bill-rate data: mfin.project.customer_bill_rate (>= 0, 20260930239000); wfo.wfo_employee_project.bill_rate is WFO, out of scope

Accounting configuration, numbering, periods
- Books / legal entities / payment terms / service items / document numbering: pages/Admin*Page.tsx over services/mfin-master-data.gateway.ts
- Numbering: mfin.document_sequence + mfin.fn_mfin_issue_document_number (20260914100000_mfin_invoice_write_contract.sql:200)
- Periods: mfin.fn_mfin_period_for_date (20260930233000), fn_mfin_guard_period_status, close/soft_close/reopen_period; books_closed_through is not touched
- Posting date guard: 20261025171500_mfin_c14b7a_posting_date.sql (posting_date >= invoice_date); header guard: trg_mfin_ar_invoice_header_guard (239000)

Print, PDF, templates
- Print page: pages/InvoicePrintPage.tsx + screens/InvoicePrintScreen.tsx + services/mfin-invoice-print-page.ts / mfin-invoice-print.ts
- PDF: invoice/InvoiceDocument.tsx (@react-pdf), invoice/render-pdf.ts, invoice/InvoiceExportPanel.tsx (nested print/export), invoice/invoice-view.ts (view-model)
- Templates/options: services/mfin-invoice-options.ts, mfin-invoice-render.ts, mfin-invoice-templates.test.ts; layouts classic/modern/minimal

Shared shell
- Header: components/MfinLayout.tsx (topbar org label .mfin-topbar-org, title attr set); components/layout/AdminHeaderBar.tsx + UserMenu.tsx (.context-switcher-*)
- Vendor, bill and expense screens do NOT sit under vendor/**: Money Out list/forms are screens/MoneyWorkspace.tsx + ExpenseScreen.tsx; vendor/** holds only a few ported forms (port-identical rule applies)

Invoice create entry points (Phase A, Step 0; each one and the component it renders)
- Money In list "Create invoice" (MoneyWorkspace.tsx CreateButton) -> /mfin/money-in/invoices/new -> pages/InvoiceBuilderPage -> screens/InvoiceBuilderScreen (customer invoices only)
- Customer screen "New invoice" (PartyScreen.tsx ~L1150) and ?customer=<id> deep link -> the same /new route, same builder
- Money Out "Add vendor bill" (MoneyWorkspace.tsx) -> screens/InvoiceFormModal (vendor bills only; the number is the vendor's own, the account is expense)
- Both components share ONE hook, useInvoiceDraft (InvoiceFormModal.tsx), so a form fix lands in both. They are disjoint by direction (AR builder, AP modal), not two ways to create the same thing
- vendor/screens/money-in/CreateInvoiceFlow.tsx is NOT mounted anywhere (comments only) and is port-identical, so it is left alone
- Customer Edit card: InvoiceBuilderScreen.tsx (Edit link to /mfin/admin/customers/<id>/edit). Not removed in Phase A (task B3)
- Project filter and defaults: services/mfin-invoice-project-defaults.ts (pure) + screens/invoice-project-actions.ts; mfin.project columns read: customer_id, legal_entity_id, billing_type_code, payment_term_id, billing_currency_code, customer_bill_rate
