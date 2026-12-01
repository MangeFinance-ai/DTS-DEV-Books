import { dbFrom, dbRpc } from '../../../lib/db'
import { createMfinMasterDataGateway } from './mfin-master-data.gateway'

/**
 * Change the PAYMENT TERM of an UNPOSTED customer invoice: `fn_mfin_update_ar_invoice` (20260914100000).
 *
 * ⚠️ THE DUE DATE IS NEVER SENT. The function still accepts a `dueDate` key, but the live header guard (trg_mfin_ar_invoice_header_guard)
 *    recomputes due_date = invoice date + the term's due days on every change of date or term, so a typed date is silently thrown away.
 *    The only way to change a due date is to change the term (or the invoice date), and this file sends the term.
 * ⚠️ WHAT THIS FILE SENDS: `paymentTermId` and (once 20261108120000 is applied) `expectedVersion`. The function refuses any other key, and
 *    it refuses a POSTED invoice ("This invoice has been posted and can no longer be edited."). Lines, hours and rates cannot be changed
 *    through it.
 * ⚠️ `expectedVersion` is sent ONLY when the capability probe says `row_version` exists; an older database
 *    refuses the unknown key.
 */
export interface PaymentTermChoice { id: string; label: string; dueDays: number | null }

export async function listPaymentTerms(organizationId: number): Promise<PaymentTermChoice[]> {
  const page = await createMfinMasterDataGateway(organizationId).listMasterData('payment-term', { page: 1, pageSize: 200, search: '' })
  return page.rows.filter((r) => r.active).map((r) => ({
    id: r.id, label: r.code && r.name ? `${r.code} — ${r.name}` : r.name || r.code,
    dueDays: typeof r.extra.dueDays === 'number' ? r.extra.dueDays : null,
  }))
}

export interface InvoiceTermsState { dueDate: string | null; paymentTermId: string | null; version: number | null }

/** The current due date, term and (when the column exists) version, read fresh when the editor opens. */
export async function readInvoiceTerms(invoiceId: string, withVersion: boolean): Promise<InvoiceTermsState> {
  const { data, error } = await dbFrom('ar_invoice').select(withVersion ? 'due_date, payment_term_id, row_version' : 'due_date, payment_term_id')
    .eq('id', invoiceId).maybeSingle()
  if (error) throw new Error(error.message || 'The invoice could not be read.')
  const r = (data ?? {}) as unknown as Record<string, unknown>
  return {
    dueDate: typeof r.due_date === 'string' ? r.due_date : null,
    paymentTermId: typeof r.payment_term_id === 'string' ? r.payment_term_id : null,
    version: typeof r.row_version === 'number' ? r.row_version : null,
  }
}

export class InvoiceUpdateError extends Error {
  /** The optimistic-lock refusal: someone else changed the invoice since it was read. */
  readonly conflict: boolean
  constructor(message: string, conflict: boolean) { super(message); this.name = 'InvoiceUpdateError'; this.conflict = conflict }
}

export async function updateInvoiceTerms(
  invoiceId: string, patch: { paymentTermId?: string; expectedVersion?: number },
): Promise<void> {
  // Keys written out one by one: the function refuses an unknown key.
  const p: Record<string, string | number> = {}
  if (patch.paymentTermId) p.paymentTermId = patch.paymentTermId
  if (patch.expectedVersion !== undefined) p.expectedVersion = patch.expectedVersion
  const { error } = await dbRpc('fn_mfin_update_ar_invoice', { p_invoice_id: invoiceId, p_patch: p })
  if (error) throw toInvoiceUpdateError(error)
}

/**
 * What a refused update says, as an error. The optimistic-lock refusal (40001, "VERSION_CONFLICT: ...") is told apart so a screen can
 * offer to reload; every other refusal keeps the server's own sentence. Shared by the due-date editor and the held-invoice edit.
 */
export function toInvoiceUpdateError(error: unknown): InvoiceUpdateError {
  const e = error as { message?: string; code?: string }
  const message = (e.message ?? '').trim()
  if (e.code === '40001' || /^VERSION_CONFLICT/.test(message)) {
    // The server's sentence says what to do ("Reload it and try again."); only its prefix is dropped.
    return new InvoiceUpdateError(message.replace(/^VERSION_CONFLICT:\s*/, '') || 'This invoice was changed by someone else. Reload it and try again.', true)
  }
  return new InvoiceUpdateError(message || 'The server refused the change but did not say why. Nothing was saved.', false)
}
