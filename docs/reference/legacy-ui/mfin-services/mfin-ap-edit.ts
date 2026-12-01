import { dbFrom, dbRpc } from '../../../lib/db'

/**
 * Edit an UNPAID vendor bill in place (same record, same id): `fn_mfin_update_ap_invoice_unpaid` (migration 20261109160000, unapplied until the
 * owner applies it; the capability probe key is `apUpdate`). The server reverses the old journal, replaces the line and posts the corrected one.
 *
 * ⚠️ Only a bill the Quick expense form can represent is offered an edit: not void, nothing paid or credited, no tax, exactly ONE active line of
 * quantity 1. Anything else keeps today's Edit / Correct panel (vendor credit, void). The server re-checks all of it.
 */
export interface EditableBill {
  billId: string
  legalEntityId: string
  accountingBookId: string
  vendorId: string
  invoiceDate: string
  paymentTermId: string
  vendorInvoiceNumber: string
  description: string
  amount: string
  accountId: string
  projectId: string
}

const dec = (v: unknown): number => Number(String(v ?? '0'))

/** The bill, or null when it is not one the form can edit. A failed read throws: it never reads as "not editable". */
export async function readEditableBill(billId: string): Promise<EditableBill | null> {
  const { data: h, error } = await dbFrom('ap_invoice').select(
    'id, legal_entity_id, accounting_book_id, vendor_id, invoice_date, payment_term_id, vendor_invoice_number, status_code, tax_txn_amount, paid_txn_amount, credited_txn_amount',
  ).eq('id', billId).maybeSingle()
  if (error) throw new Error(error.message || 'The bill could not be read.')
  const b = h as unknown as Record<string, unknown> | null
  if (!b || b.status_code === 'VOID' || dec(b.paid_txn_amount) !== 0 || dec(b.credited_txn_amount) !== 0 || dec(b.tax_txn_amount) !== 0) return null
  const { data: l, error: lerr } = await dbFrom('ap_invoice_line').select(
    'description, quantity, unit_price, tax_amount, project_id, expense_or_asset_account_id, status',
  ).eq('ap_invoice_id', billId)
  if (lerr) throw new Error(lerr.message || 'The bill\'s line could not be read.')
  const lines = ((l ?? []) as unknown as Record<string, unknown>[]).filter((x) => x.status === 'ACTIVE')
  if (lines.length !== 1 || dec(lines[0].quantity) !== 1 || dec(lines[0].tax_amount) !== 0) return null
  const line = lines[0]
  if (!line.project_id || !line.expense_or_asset_account_id) return null
  return {
    billId, legalEntityId: String(b.legal_entity_id), accountingBookId: String(b.accounting_book_id), vendorId: String(b.vendor_id),
    invoiceDate: String(b.invoice_date), paymentTermId: String(b.payment_term_id), vendorInvoiceNumber: String(b.vendor_invoice_number ?? ''),
    description: String(line.description ?? ''), amount: String(line.unit_price ?? ''), accountId: String(line.expense_or_asset_account_id), projectId: String(line.project_id),
  }
}

export interface UnpaidBillUpdate {
  billId: string; vendorId: string; invoiceDate: string; paymentTermId: string; vendorInvoiceNumber: string
  line: { description: string; unitPrice: string; projectId: string; expenseOrAssetAccountId: string }
}

/** Sends exactly the keys the function accepts. The server's own refusal text is kept. */
export async function updateUnpaidApBill(u: UnpaidBillUpdate): Promise<void> {
  const { error } = await dbRpc('fn_mfin_update_ap_invoice_unpaid', {
    p_payload: {
      apInvoiceId: u.billId, vendorId: u.vendorId, invoiceDate: u.invoiceDate, paymentTermId: u.paymentTermId, vendorInvoiceNumber: u.vendorInvoiceNumber,
      lines: [{ description: u.line.description, quantity: '1', unitPrice: u.line.unitPrice, taxAmount: '0', projectId: u.line.projectId, expenseOrAssetAccountId: u.line.expenseOrAssetAccountId }],
    },
  })
  if (error) throw new Error((error.message ?? '').trim() || 'The server refused the change but did not say why. Nothing was saved.')
}
