/**
 * The document LIFECYCLE: void, credit notes, removing a payment from an
 * invoice, and applying one payment to several invoices at once.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ THE RULE THIS FILE SERVES: A POSTED DOCUMENT IS NEVER EDITED.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Migration 20260930233000 is the whole contract. Every correction is a NEW
 * ledger event, dated when it happens:
 *
 *   · VOID an invoice or bill that has nothing applied to it, or a receipt /
 *     payment (its allocations are released first). The server posts a
 *     REVERSING journal; the original entry stays in the ledger.
 *   · CREDIT an invoice or bill by up to its outstanding balance. The credit
 *     note posts its own journal and is itself voidable.
 *   · UN-ALLOCATE one allocation. Allocations never post, so this has no
 *     ledger effect — it only moves the invoice's outstanding back up.
 *   · MULTI-ALLOCATE one receipt or payment across several invoices in ONE
 *     call, all or nothing, on the server.
 *
 * ⚠️ NOTHING HERE COMPUTES A BALANCE. The server decides every figure; the
 *    screen re-reads after each call. Amounts leave as the STRINGS the user
 *    typed, for the reason `mfin-settlement.gateway.ts` gives.
 *
 * ⚠️ THE SERVER'S OWN SENTENCE IS PRESERVED. "Invoice INV-2026-000004 has
 *    payments applied. Remove them first (or issue a credit note instead)." is
 *    the only thing that tells a user what to do next; it is not replaced by a
 *    generic failure.
 */

import { logSupabaseError } from '../../../lib/supabase-error'
import { dbFrom, dbRpc } from '../../../lib/db'

export type LifecycleDirection = 'in' | 'out'

export class LifecycleRpcError extends Error {
  readonly code: string | undefined
  constructor(message: string, code?: string) {
    super(message)
    this.name = 'LifecycleRpcError'
    this.code = code
  }
}

export function toLifecycleError(operation: string, error: unknown): LifecycleRpcError {
  logSupabaseError(operation, error)
  const e = error as { message?: string; code?: string }
  const message = e?.message?.trim()
  if (!message) {
    return new LifecycleRpcError('The server refused the request but did not say why. Nothing was changed.', e?.code)
  }
  if (e?.code === '42501' && !/permission to/i.test(message)) {
    return new LifecycleRpcError(`${message} — this action is not available to your session.`, e.code)
  }
  // PostgREST's "function not found" means the migration is not applied yet.
  if (e?.code === 'PGRST202') {
    return new LifecycleRpcError(
      'This action is not enabled on this database yet (a migration is not applied).',
      e.code,
    )
  }
  return new LifecycleRpcError(message, e?.code)
}

type Row = Record<string, string | number | null>

function text(value: string | number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value)
}

function money(value: string | number | null | undefined): string {
  const raw = text(value)
  return raw === '' ? '0' : raw
}

function requireText(value: string, what: string): string {
  const trimmed = value.trim()
  if (!trimmed) throw new LifecycleRpcError(`${what} is required.`)
  return trimmed
}

/** Exact decimal text, positive. Mirrors the server's own refusal wording. */
function positiveAmount(raw: string, what: string): string {
  const trimmed = raw.trim()
  if (!/^\d+(\.\d+)?$/.test(trimmed)) throw new LifecycleRpcError(`${what} must be a number, like 250 or 250.50.`)
  if (/^0+(\.0+)?$/.test(trimmed)) throw new LifecycleRpcError(`${what} must be more than zero.`)
  return trimmed
}

function nonNegativeAmount(raw: string, what: string): string {
  const trimmed = raw.trim() === '' ? '0' : raw.trim()
  if (!/^\d+(\.\d+)?$/.test(trimmed)) throw new LifecycleRpcError(`${what} must be a number, like 18 or 18.00.`)
  return trimmed
}

// ── Read model: everything the invoice drawer shows beyond the printable document ──

export interface CreditNoteRow {
  id: string
  number: string
  creditDate: string
  reason: string
  vendorCreditReference: string | null
  totalAmount: string
  statusCode: string
  voidReason: string | null
}

export interface InvoiceAllocationRow {
  id: string
  settlementId: string
  settlementNumber: string
  allocationDate: string
  amount: string
  status: string
}

export interface InvoiceLifecycle {
  id: string
  direction: LifecycleDirection
  statusCode: string
  /**
   * Sprint 7.5: `posting_hold`, read only when the caller asked for it (the capability probe found the column) and only on a
   * customer invoice. A HELD invoice is `postingHold && statusCode === 'DRAFT'` (see `isHeld`); a voided one keeps the flag but is VOID.
   */
  postingHold?: boolean
  totalAmount: string
  paidAmount: string
  creditedAmount: string
  outstandingAmount: string
  voidedAt: string | null
  voidReason: string | null
  creditNotes: CreditNoteRow[]
  allocations: InvoiceAllocationRow[]
}

const SHAPE = {
  in: {
    invoiceTable: 'ar_invoice', creditTable: 'ar_credit_note', creditParent: 'ar_invoice_id',
    allocationTable: 'receipt_allocation', allocationParent: 'receipt_id', allocationInvoice: 'ar_invoice_id',
    settlementTable: 'receipt', settlementNumber: 'receipt_number',
  },
  out: {
    invoiceTable: 'ap_invoice', creditTable: 'ap_credit_note', creditParent: 'ap_invoice_id',
    allocationTable: 'payment_allocation', allocationParent: 'payment_id', allocationInvoice: 'ap_invoice_id',
    settlementTable: 'payment', settlementNumber: 'payment_number',
  },
} as const

/**
 * The lifecycle facts of one invoice or bill: paid / credited / outstanding as
 * the server holds them, its credit notes, and the payments applied to it.
 *
 * ⚠️ RLS-scoped reads, never tenant-filtered here — the same rule as every
 *    other canonical read in this folder.
 */
export async function loadInvoiceLifecycle(
  direction: LifecycleDirection, invoiceId: string, options: { withHold?: boolean } = {},
): Promise<InvoiceLifecycle | null> {
  const shape = SHAPE[direction]
  // ⚠️ `posting_hold` only when asked (and only for a customer invoice): PostgREST rejects the whole query for one unknown column.
  const withHold = options.withHold === true && direction === 'in'
  const { data: header, error } = await dbFrom(shape.invoiceTable)
    .select('id, status_code, total_txn_amount, paid_txn_amount, credited_txn_amount, outstanding_txn_amount, voided_at, void_reason'
      + (withHold ? ', posting_hold' : ''))
    .eq('id', invoiceId).maybeSingle()
  if (error) throw toLifecycleError('loadInvoiceLifecycle', error)
  if (!header) return null
  const h = header as unknown as Row

  const creditColumns = 'id, credit_note_number, credit_date, reason, total_txn_amount, status_code, void_reason'
    + (direction === 'out' ? ', vendor_credit_reference' : '')
  const [credits, allocations] = await Promise.all([
    dbFrom(shape.creditTable).select(creditColumns).eq(shape.creditParent, invoiceId)
      .order('credit_date', { ascending: true }),
    dbFrom(shape.allocationTable)
      .select(`id, ${shape.allocationParent}, allocated_txn_amount, allocation_date, status`)
      .eq(shape.allocationInvoice, invoiceId).order('allocation_date', { ascending: true }),
  ])
  if (credits.error) throw toLifecycleError('loadInvoiceLifecycle.credits', credits.error)
  if (allocations.error) throw toLifecycleError('loadInvoiceLifecycle.allocations', allocations.error)

  const allocationRows = (allocations.data ?? []) as unknown as Row[]
  const settlementIds = [...new Set(allocationRows.map(r => text(r[shape.allocationParent])))].filter(Boolean)
  const numbers = new Map<string, string>()
  if (settlementIds.length > 0) {
    const { data, error: numberError } = await dbFrom(shape.settlementTable)
      .select(`id, ${shape.settlementNumber}`).in('id', settlementIds)
    if (numberError) throw toLifecycleError('loadInvoiceLifecycle.settlements', numberError)
    for (const r of (data ?? []) as unknown as Row[]) numbers.set(text(r.id), text(r[shape.settlementNumber]))
  }

  return {
    id: text(h.id),
    direction,
    statusCode: text(h.status_code),
    ...(withHold ? { postingHold: (h as Record<string, unknown>).posting_hold === true } : {}),
    totalAmount: money(h.total_txn_amount),
    paidAmount: money(h.paid_txn_amount),
    creditedAmount: money(h.credited_txn_amount),
    outstandingAmount: money(h.outstanding_txn_amount),
    voidedAt: text(h.voided_at) || null,
    voidReason: text(h.void_reason) || null,
    creditNotes: ((credits.data ?? []) as unknown as Row[]).map(r => ({
      id: text(r.id),
      number: text(r.credit_note_number),
      creditDate: text(r.credit_date),
      reason: text(r.reason),
      vendorCreditReference: text(r.vendor_credit_reference) || null,
      totalAmount: money(r.total_txn_amount),
      statusCode: text(r.status_code),
      voidReason: text(r.void_reason) || null,
    })),
    allocations: allocationRows.map(r => {
      const settlementId = text(r[shape.allocationParent])
      return {
        id: text(r.id),
        settlementId,
        // The uuid when the number could not be read — never blank.
        settlementNumber: numbers.get(settlementId) || settlementId,
        allocationDate: text(r.allocation_date),
        amount: money(r.allocated_txn_amount),
        status: text(r.status),
      }
    }),
  }
}

// ── Writes ────────────────────────────────────────────────────────────────────

export interface VoidInput {
  reason: string
  /** ISO date; the server defaults to today when omitted. */
  voidDate?: string
}

export interface CreditNoteLineInput {
  description: string
  amount: string
  taxAmount?: string
}

export interface CreditNoteInput {
  reason: string
  creditDate?: string
  /** AP only: the vendor's own credit memo number. */
  vendorCreditReference?: string
  lines: CreditNoteLineInput[]
}

export interface AllocationItemInput {
  invoiceId: string
  allocationAmount: string
}

export interface MfinLifecycleGateway {
  voidInvoice(direction: LifecycleDirection, invoiceId: string, input: VoidInput): Promise<void>
  voidSettlement(direction: LifecycleDirection, settlementId: string, input: VoidInput): Promise<void>
  createCreditNote(direction: LifecycleDirection, invoiceId: string, input: CreditNoteInput): Promise<string>
  voidCreditNote(direction: LifecycleDirection, creditNoteId: string, input: VoidInput): Promise<void>
  /** Posts a DRAFT credit note to the ledger (20261109100000). Posting twice is impossible: the server refuses an issued one. */
  issueCreditNote(direction: LifecycleDirection, creditNoteId: string): Promise<void>
  unallocate(direction: LifecycleDirection, allocationId: string): Promise<void>
  allocateMany(
    direction: LifecycleDirection,
    settlementId: string,
    allocationDate: string,
    items: AllocationItemInput[],
  ): Promise<void>
}

/**
 * ⚠️ Payload keys are written out, never spread: `fn_mfin_assert_payload_keys`
 *    REFUSES an unknown key, so an accidental extra property is a failed call.
 */
function voidPayload(idKey: string, id: string, input: VoidInput): Record<string, string> {
  const payload: Record<string, string> = {
    [idKey]: requireText(id, 'The document'),
    reason: requireText(input.reason, 'A reason'),
  }
  if (input.voidDate && input.voidDate.trim()) payload.voidDate = input.voidDate.trim()
  return payload
}

export function createMfinLifecycleGateway(): MfinLifecycleGateway {
  return {
    async voidInvoice(direction, invoiceId, input) {
      const fn = direction === 'in' ? 'fn_mfin_void_ar_invoice' : 'fn_mfin_void_ap_invoice'
      const key = direction === 'in' ? 'arInvoiceId' : 'apInvoiceId'
      const { error } = await dbRpc(fn, { p_payload: voidPayload(key, invoiceId, input) })
      if (error) throw toLifecycleError(fn, error)
    },

    async voidSettlement(direction, settlementId, input) {
      const fn = direction === 'in' ? 'fn_mfin_void_receipt' : 'fn_mfin_void_payment'
      const key = direction === 'in' ? 'receiptId' : 'paymentId'
      const { error } = await dbRpc(fn, { p_payload: voidPayload(key, settlementId, input) })
      if (error) throw toLifecycleError(fn, error)
    },

    async createCreditNote(direction, invoiceId, input) {
      if (input.lines.length === 0) throw new LifecycleRpcError('A credit note needs at least one line.')
      const header: Record<string, string> = {
        [direction === 'in' ? 'arInvoiceId' : 'apInvoiceId']: requireText(invoiceId, 'The invoice'),
        reason: requireText(input.reason, 'A reason'),
      }
      if (input.creditDate && input.creditDate.trim()) header.creditDate = input.creditDate.trim()
      if (direction === 'out' && input.vendorCreditReference && input.vendorCreditReference.trim()) {
        header.vendorCreditReference = input.vendorCreditReference.trim()
      }
      const lines = input.lines.map((line, i) => ({
        description: requireText(line.description, `Line ${i + 1}'s description`),
        amount: nonNegativeAmount(line.amount, `Line ${i + 1}'s amount`),
        taxAmount: nonNegativeAmount(line.taxAmount ?? '0', `Line ${i + 1}'s tax`),
      }))
      const fn = direction === 'in' ? 'fn_mfin_create_ar_credit_note' : 'fn_mfin_create_ap_credit_note'
      const { data, error } = await dbRpc(fn, { p_header: header, p_lines: lines })
      if (error) throw toLifecycleError(fn, error)
      if (typeof data !== 'string' || data === '') {
        throw new LifecycleRpcError('The credit note was saved but the server did not return its id. Reload to see it.')
      }
      return data
    },

    async voidCreditNote(direction, creditNoteId, input) {
      const payload = voidPayload('creditNoteId', creditNoteId, input)
      const { error } = await dbRpc('fn_mfin_void_credit_note', {
        p_payload: { kind: direction === 'in' ? 'AR' : 'AP', ...payload },
      })
      if (error) throw toLifecycleError('fn_mfin_void_credit_note', error)
    },

    async issueCreditNote(direction, creditNoteId) {
      const { error } = await dbRpc('fn_mfin_issue_credit_note', {
        p_payload: { kind: direction === 'in' ? 'AR' : 'AP', creditNoteId: requireText(creditNoteId, 'The credit note') },
      })
      if (error) throw toLifecycleError('fn_mfin_issue_credit_note', error)
    },

    async unallocate(direction, allocationId) {
      const fn = direction === 'in' ? 'fn_mfin_unallocate_receipt' : 'fn_mfin_unallocate_payment'
      const { error } = await dbRpc(fn, { p_payload: { allocationId: requireText(allocationId, 'The allocation') } })
      if (error) throw toLifecycleError(fn, error)
    },

    async allocateMany(direction, settlementId, allocationDate, items) {
      if (items.length === 0) throw new LifecycleRpcError('Choose at least one invoice to apply this to.')
      const invoiceKey = direction === 'in' ? 'arInvoiceId' : 'apInvoiceId'
      const payload = {
        [direction === 'in' ? 'receiptId' : 'paymentId']: requireText(settlementId, 'The settlement'),
        allocationDate: requireText(allocationDate, 'The allocation date'),
        allocations: items.map((item, i) => ({
          [invoiceKey]: requireText(item.invoiceId, `Row ${i + 1}'s invoice`),
          allocationAmount: positiveAmount(item.allocationAmount, `Row ${i + 1}'s amount`),
        })),
      }
      const fn = direction === 'in' ? 'fn_mfin_allocate_receipt_many' : 'fn_mfin_allocate_payment_many'
      // ⚠️ ONE CALL. The server applies every row inside one transaction and
      //    refuses the whole batch if any row is refused.
      const { error } = await dbRpc(fn, { p_payload: payload })
      if (error) throw toLifecycleError(fn, error)
    },
  }
}

export const mfinLifecycleGateway: MfinLifecycleGateway = createMfinLifecycleGateway()

/**
 * Void the ticked invoices of one direction in ONE call (mfin.fn_mfin_void_invoices,
 * supabase/ats-adoption/20261111092000_bulk_selected_decisions_PROPOSED.sql). The wrapper calls fn_mfin_void_ar_invoice /
 * fn_mfin_void_ap_invoice once per id with the same payload keys voidInvoice sends, so every rule of the single void applies;
 * if one is refused, none is voided.
 */
export async function voidSelectedInvoices(direction: LifecycleDirection, invoiceIds: string[], input: VoidInput): Promise<number> {
  if (invoiceIds.length === 0) throw new LifecycleRpcError('Select at least one invoice.')
  const payload: Record<string, unknown> = { direction, invoiceIds, reason: requireText(input.reason, 'A reason') }
  if (input.voidDate && input.voidDate.trim()) payload.voidDate = input.voidDate.trim()
  const { data, error } = await dbRpc('fn_mfin_void_invoices', { p_payload: payload })
  if (error) throw toLifecycleError('fn_mfin_void_invoices', error)
  return Number((data as { voided?: number } | null)?.voided ?? invoiceIds.length)
}
