import { dbFrom, dbRpc } from '../../../lib/db'
import { arLine } from './mfin-invoice.gateway'
import { InvoiceUpdateError, toInvoiceUpdateError } from './mfin-invoice-terms'
import { HELD_LABEL, isHeld } from './mfin-held-status'
import type { InvoiceSubmitLine } from '../screens/InvoiceFormModal'

/**
 * HELD customer invoices (Sprint 7.5, owner rule): an invoice created in the builder stays EDITABLE until its FIRST PAYMENT is recorded.
 * Recording the payment posts it to the ledger and locks it, on the server, inside the allocation itself (migration 20261109130000). After
 * that the only corrections are a credit note or a void. There is no time-based rule and no other rule, and NO SCREEN POSTS AN INVOICE:
 * there is no post action. `fn_mfin_post_ar_invoice` still exists in the database; nothing here calls it.
 *
 * ⚠️ WHAT "HELD" MEANS EVERYWHERE IN THE UI: `posting_hold` is true AND `status_code` is 'DRAFT'. A held invoice that was voided keeps
 *    `posting_hold = true` but is VOID: it reads as void, is never counted as held, and offers no Edit. A posted invoice (a journal entry exists)
 *    is never held, whatever the flag says. `isHeld` is the only place this is decided.
 *
 * ⚠️ THE SERVER DECIDES. Who may edit, which date has an open period, whether a payment can post the invoice (a closed period, a missing
 *    control or tax account) are the database's. This file sends what the screen collected and hands back the server's own sentence when it
 *    refuses, verbatim.
 *
 * ⚠️ EVERYTHING BELOW IS BEHIND A CAPABILITY PROBE (mfin-capabilities.ts). With none of migrations 20261109101000..130000 applied no screen
 *    calls any of it and the app behaves as it did before Sprint 7.5.
 */

export { HELD_LABEL, isHeld } // decided in ./mfin-held-status.ts (dependency-free, for the list reads); re-exported for the screens

/** The banner on the page of a held invoice. */
export const HELD_BANNER = 'Not in the ledger yet. You can edit it until the first payment is recorded. Recording the payment posts it and locks it.'
/** Said next to the existing Record payment action of a held invoice. */
export const PAYMENT_NOTE = 'Recording the payment posts this invoice to the ledger and locks it.'
/** Said on the page of an invoice that is in the ledger (posted), and by the Edit route in place of the server's sentence. */
export const IN_LEDGER_NOTICE = 'This invoice is in the ledger, so it cannot be edited. Issue a credit note, or void it.'
/** The server's refusal of a credit note against a held invoice (migration 20261109130000); also the reason on the disabled action. */
export const CREDIT_REFUSAL = 'This invoice is not in the ledger yet. Edit it or void it instead.'
/** Said on the Edit screen, in place of any per-field note. */
export const EDIT_NOTICE = 'You can change hours, rate, service period, description, tax, invoice date and payment terms. The due date follows from them. You cannot change the customer or legal entity. To change them, void this invoice and create a new one.'
/**
 * Said above the preview on the Edit screen. The preview is built from the form's UNSAVED values and carries no addresses or bank details, so
 * it is never offered as a print or a download: the saved invoice's own print page is (it reads the stored invoice, and a held invoice prints
 * there as a normal one).
 */
export const EDIT_PREVIEW_NOTE = 'This preview shows your changes before they are saved. To print or download the invoice, save it and open its print page.'
/** Said when the capability probe could not be answered. Save stays off: guessing "this database cannot hold invoices" would post the invoice at once. */
export const PROBE_FAILED_NOTE = 'Could not check what this database supports, so saving is switched off: a save made now could post the invoice to the ledger at once instead of keeping it editable.'
/** The server's refusal of an edit of an invoice that was posted in the meantime (migration 20261109120000). Shown to the person as IN_LEDGER_NOTICE. */
const SERVER_POSTED_REFUSAL = 'This invoice has been posted and can no longer be edited.'
/** Why Edit is refused before any form is shown. A posted invoice gets the owner's sentence; the others keep the server's own words. */
export const EDIT_REFUSAL = {
  posted: IN_LEDGER_NOTICE,
  notDraft: 'This invoice was not saved as a draft, so it cannot be edited here.',
  void: (number: string) => `Invoice ${number} is void and cannot be edited.`,
} as const
/**
 * Why Void is blocked, in the WORDS OF THE EXISTING RULE (fn_mfin_void_ar_invoice, 20260930233000). Used for a customer invoice only when the
 * capability probe found `posting_hold`; without it the page keeps the wording it always had.
 */
export const VOID_BLOCKED = {
  payments: (number: string) => `Invoice ${number} has payments applied. Remove them first (or issue a credit note instead).`,
  credits: (number: string) => `Invoice ${number} has credit notes. Void them first.`,
} as const

/** Strips the trailing zeros of a stored decimal AS TEXT ("10.000000" -> "10", "12.5000" -> "12.5"); no float. */
export function plainDecimal(text: string): string {
  return text.includes('.') ? text.replace(/0+$/, '').replace(/\.$/, '') : text
}

// ── Read for the Edit screen ─────────────────────────────────────────────────

export interface HeldInvoiceLine {
  description: string
  quantity: string
  unitPrice: string
  taxAmount: string
  projectId: string
  revenueAccountId: string
}

export interface HeldInvoiceForEdit {
  id: string
  invoiceNumber: string
  statusCode: string
  postingHold: boolean
  postedJournalEntryId: string | null
  customerId: string
  legalEntityId: string
  accountingBookId: string
  accountingPeriodId: string
  paymentTermId: string
  invoiceDate: string
  dueDate: string
  currencyCode: string | null
  /** `row_version`, only when the column exists and was asked for. */
  version: number | null
  /** The saved service period, only when the columns exist and were asked for. */
  servicePeriod: { start: string; end: string } | null
  lines: HeldInvoiceLine[]
}

const text = (v: unknown): string => (v === null || v === undefined ? '' : String(v))

/**
 * One invoice with its lines, as the Edit screen needs them. `null` = no such invoice (missing, or RLS hides it: one answer);
 * throws = the read failed (never shown as "not found").
 *
 * ⚠️ `posting_hold` is selected here because Edit only runs when the probe found it. The two optional column groups are asked for
 *    only when their probes passed: PostgREST rejects the whole query for one unknown column.
 */
export async function readHeldInvoiceForEdit(invoiceId: string, caps: { rowVersion: boolean; servicePeriod: boolean }): Promise<HeldInvoiceForEdit | null> {
  const columns = 'id, invoice_number, status_code, posting_hold, posted_journal_entry_id, customer_id, legal_entity_id, '
    + 'accounting_book_id, accounting_period_id, payment_term_id, invoice_date, due_date, transaction_currency_code'
    + (caps.rowVersion ? ', row_version' : '') + (caps.servicePeriod ? ', service_period_start, service_period_end' : '')
  const { data, error } = await dbFrom('ar_invoice').select(columns).eq('id', invoiceId).maybeSingle()
  if (error) throw new Error(error.message || 'The invoice could not be read.')
  if (!data) return null
  const h = data as unknown as Record<string, unknown>
  const { data: lineRows, error: lineError } = await dbFrom('ar_invoice_line')
    .select('line_number, description, quantity, unit_price, tax_amount, project_id, revenue_account_id, status')
    .eq('ar_invoice_id', invoiceId).order('line_number', { ascending: true })
  if (lineError) throw new Error(lineError.message || 'The invoice lines could not be read.')
  const lines = ((lineRows ?? []) as unknown as Record<string, unknown>[]).filter((l) => text(l.status) === 'ACTIVE')
  return {
    id: text(h.id),
    invoiceNumber: text(h.invoice_number),
    statusCode: text(h.status_code),
    postingHold: h.posting_hold === true,
    postedJournalEntryId: text(h.posted_journal_entry_id) || null,
    customerId: text(h.customer_id),
    legalEntityId: text(h.legal_entity_id),
    accountingBookId: text(h.accounting_book_id),
    accountingPeriodId: text(h.accounting_period_id),
    paymentTermId: text(h.payment_term_id),
    invoiceDate: text(h.invoice_date),
    dueDate: text(h.due_date),
    currencyCode: text(h.transaction_currency_code) || null,
    version: typeof h.row_version === 'number' ? h.row_version : null,
    servicePeriod: typeof h.service_period_start === 'string' && typeof h.service_period_end === 'string'
      ? { start: h.service_period_start, end: h.service_period_end } : null,
    lines: lines.map((l) => ({
      description: text(l.description), quantity: text(l.quantity), unitPrice: text(l.unit_price), taxAmount: text(l.tax_amount),
      projectId: text(l.project_id), revenueAccountId: text(l.revenue_account_id),
    })),
  }
}

/**
 * Why this invoice cannot be edited, or null when it can. Checked before the form is shown, so a person is never given a form whose Save the
 * server would refuse; the server checks the same things again on Save. A posted invoice is told the owner's sentence (it is in the ledger:
 * credit note or void); void and never-held keep the server's own words.
 */
export function editRefusal(inv: Pick<HeldInvoiceForEdit, 'statusCode' | 'postingHold' | 'postedJournalEntryId' | 'invoiceNumber'>): string | null {
  // VOID first: the existing void posts a never-posted invoice before it reverses it, so a voided held invoice has a journal entry too and must not be told
  // "in the ledger, issue a credit note or void it".
  if (inv.statusCode === 'VOID') return EDIT_REFUSAL.void(inv.invoiceNumber)
  if (inv.postedJournalEntryId || inv.statusCode === 'POSTED') return EDIT_REFUSAL.posted
  if (!isHeld(inv.statusCode, inv.postingHold)) return EDIT_REFUSAL.notDraft
  return null
}

// ── Write: edit ──────────────────────────────────────────────────────────────

export interface HeldInvoiceEdit {
  invoiceId: string
  /** Sent only when the probe found `row_version` and the invoice was read with one. */
  expectedVersion?: number
  lines: InvoiceSubmitLine[]
  /** The invoice date, ONLY when the person changed it. The server derives the accounting period from the invoice's own book and this date, and refuses a date with no open period; no period is ever sent. */
  invoiceDate?: string
  /** The term. The due date is NOT a field of the edit: the server calculates it (invoice date + the term's due days) whenever the date or the term changes, and a typed one would be thrown away. */
  paymentTermId: string
  /** `undefined` leaves the saved period alone; `null` clears it; a value replaces it. Only ever set when the probe found the columns. */
  servicePeriod?: { start: string; end: string } | null
}

/**
 * `fn_mfin_update_ar_invoice_draft`. ⚠️ ONLY THE EDITABLE KEYS ARE EVER SENT: the invoice id, lines, invoice date (only when changed), payment
 * term, the service period and (when known) the version. THERE IS NO DUE DATE KEY: the server calculates it (trigger
 * trg_mfin_ar_invoice_header_guard, 20260930239000) and the function refuses a `dueDate` key rather than ignore it. Customer, legal entity, accounting book, currency, accounting period
 * and number are not keys of that function and are not built into this payload, so no screen state can reach them. The number is kept by the server.
 */
export async function updateHeldInvoice(edit: HeldInvoiceEdit): Promise<{ invoiceNumber: string; version: number | null }> {
  const payload: Record<string, unknown> = {
    arInvoiceId: edit.invoiceId,
    lines: edit.lines.map((l, i) => arLine({
      description: l.description, quantity: l.quantity, unitPrice: l.unitPrice, taxAmount: l.taxAmount,
      projectId: l.projectId, revenueAccountId: l.accountId,
    }, i)),
    paymentTermId: edit.paymentTermId,
  }
  if (edit.invoiceDate) payload.invoiceDate = edit.invoiceDate
  if (edit.expectedVersion !== undefined) payload.expectedVersion = edit.expectedVersion
  if (edit.servicePeriod !== undefined) {
    payload.servicePeriodStart = edit.servicePeriod?.start ?? ''
    payload.servicePeriodEnd = edit.servicePeriod?.end ?? ''
  }
  const { data, error } = await dbRpc('fn_mfin_update_ar_invoice_draft', { p_payload: payload })
  if (error) {
    // A payment may have posted the invoice while the form was open: say it in the owner's words (the server's older sentence says the same thing).
    if ((error.message ?? '').includes(SERVER_POSTED_REFUSAL)) throw new InvoiceUpdateError(IN_LEDGER_NOTICE, false)
    throw toInvoiceUpdateError(error)
  }
  const r = (data ?? {}) as { invoiceNumber?: unknown; rowVersion?: unknown }
  return { invoiceNumber: text(r.invoiceNumber), version: typeof r.rowVersion === 'number' ? r.rowVersion : null }
}
