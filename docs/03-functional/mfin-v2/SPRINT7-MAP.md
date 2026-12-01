# Sprint 7 recon (read from the code; nothing run against a database, G1)

SCREENS AND ROUTES BEFORE THIS SPRINT
- Customer: sidebar entry Money In > Customer = /mfin/money-in/customers (registry key mfin.money_in.customers, MoneyInCustomerPage) -> screens/PartyScreen.tsx with CUSTOMER_CONFIG (interface MFIN_MI_CUSTOMER).
- Vendor: Money Out > Vendor = /mfin/money-out/vendors (mfin.money_out.vendors, MoneyOutVendorPage) -> the same PartyScreen with VENDOR_CONFIG (MFIN_MO_VENDOR).
- The "drawer" was a read-only dialog (MfinConfirmDialog) opened by the row's View button, body = PartyDetail (a <dl> of facts, a Create invoice button, and for customers the CustomerProjectsSection). Edit / New use PartyFormModal inside PartyScreen.
- Admin create/edit pages exist and stay: /mfin/admin/{customers,vendors}/new and /:id/edit (parties/pages/PartyFormPage -> PartyForm; guard code CUSTOMERS / VENDORS).
- PartyScreen.tsx is 1,146 lines (over the 700 rule): it only shrank this sprint.

vendor/** (port-identical; not touched)
- Only ported forms live there (money-in/{Payments, CreateInvoiceFlow (unmounted), forms/*}, money-out/forms/VendorAllocateForm, components/ui, lib). Neither the Customer nor the Vendor screens are under it, so nothing had to be mounted unmodified: the new page REUSES PartyFormModal (exported, body unchanged) for editing.

EXISTING READS FOUND
- The party itself: useMfinData().getCustomer(id) / getVendor(id) (mfin-party.gateway, RLS-gated).
- Projects by customer: listCustomerProjects(customerId) (mfin-recurring.gateway) via CustomerProjectsSection; the Projects master is /mfin/administration/projects.
- Invoices / bills by party: NONE filtered (listArInvoices / listApInvoices read the whole ledger, unpaginated). Receipts: listReceipts(direction, query) pages the ledger; no customer filter. Payments by vendor: no filter either.
  => four small filtered reads were added in services/mfin-party-activity.ts (ar_invoice, ap_invoice, receipt, payment, by customer_id / vendor_id, newest first, RLS decides the rows).
- Audit / activity for a party: NONE in this code (no audit read by customer or vendor). So no Activity tab (G33).
- Labels for term, entity, account: useReferenceLabels (already used by the old dialog).

ROUTING DECISION
- Path match in MfinRoutes (/mfin/money-in/customers/:id and /mfin/money-out/vendors/:id), page wraps itself in MfinRequireInterface READ: the invoice-detail pattern. NO registry row, NO migration, no sidebar change (the baseline test passes). The bare list paths are not matched (an id segment is required).
