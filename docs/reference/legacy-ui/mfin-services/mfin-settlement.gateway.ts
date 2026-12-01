/**
 * The real settlement write path: the Stage 2C.1 RPC boundary.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ THIS IS THE ONLY WAY A CLIENT CAN WRITE A PAYMENT, RECEIPT OR ALLOCATION.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Migration 20260915090000 revoked direct INSERT, UPDATE and DELETE on
 * `payment`, `payment_allocation`, `receipt` and `receipt_allocation` from
 * `authenticated`, and 20260916100000 deliberately did NOT restore them — it
 * added four SECURITY DEFINER RPCs beside that state. A
 * `.from('payment').insert(...)` raises 42501, loudly, which is the contract
 * holding rather than a bug to work around.
 *
 * The four functions own — and this client therefore must NOT send, compute or
 * second-guess:
 *
 *   · `organization_id`            from `fn_caller_organization_id()`
 *   · the payment / receipt number issued from `document_sequence`
 *   · `functional_currency_code`   derived from the accounting book
 *   · `exchange_rate`, `exchange_rate_date`, `exchange_rate_source`
 *   · `functional_amount`          equal to the transaction amount by construction
 *   · `status_code` / `status`     server-owned; a payload naming one is REFUSED
 *   · `posted_journal_entry_id`, `created_by`, `updated_by`
 *   · `allocated_func_amount`      equal to the txn amount under the same guard
 *   · the invoice's `paid_txn_amount` / `outstanding_txn_amount`, recomputed
 *     from the allocation rows inside the server's own row locks
 *
 * ⚠️ THE SERVER REFUSES UNKNOWN KEYS RATHER THAN IGNORING THEM. Every payload
 *    below is built EXPLICITLY, key by key — never by spreading a form object.
 *    A spread is how an extra field arrives, and an extra field is a failed
 *    save, not a harmless extra.
 *
 * ⚠️ AMOUNTS CROSS AS STRINGS. See `mfin-settlement-contracts.ts`; the reasoning
 *    is `mfin-invoice.gateway.ts`'s, measured rather than assumed.
 */

import { logSupabaseError } from '../../../lib/supabase-error'
import { normalizeName } from './text-normalize'
import { isUuid } from './mfin-invoice.gateway'
import {
  settlementAmount,
  type ApPaymentInvoiceCandidate,
  type ApPaymentListRow,
  type ArReceiptInvoiceCandidate,
  type ArReceiptListRow,
  type SettlementAllocationRow,
  type CanonicalAllocationResult,
  type CanonicalPaymentAllocationInput,
  type CanonicalPaymentCreateInput,
  type CanonicalReceiptAllocationInput,
  type CanonicalReceiptCreateInput,
} from './mfin-settlement-contracts'
import { dbFrom, dbRpc } from '../../../lib/db'


/**
 * An error carrying what the database actually said.
 *
 * ⚠️ The server's messages are written to be read by a person — *"That is more
 *    than this bill has outstanding. Bill total 100.0000, already paid 60.0000,
 *    outstanding 40.0000."*, *"No AP_PAYMENT numbering sequence is configured for
 *    this legal entity and fiscal year."*, *"The selected vendor belongs to a
 *    different organization."* Collapsing those into "Something went wrong"
 *    throws away the only thing that tells the user what to change, and the
 *    numbering message in particular names an administrator action nothing else
 *    in the product would reveal.
 */
export class SettlementRpcError extends Error {
  readonly code: string | undefined
  readonly details: string | undefined
  constructor(message: string, code?: string, details?: string) {
    super(message)
    this.name = 'SettlementRpcError'
    this.code = code
    this.details = details
  }
}

/**
 * Turns a PostgREST error into something a person can act on.
 *
 * ⚠️ The server's own `message` is preserved verbatim and leads. The one case
 *    that gets a suffix is a bare 42501 that is NOT one of the contract's own
 *    permission sentences: that means the RPC itself is unreachable — a
 *    deployment problem rather than anything the user typed — and saying so is
 *    more useful than repeating "permission denied for function".
 */
function toSettlementError(operation: string, error: unknown): SettlementRpcError {
  logSupabaseError(operation, error)
  const e = error as { message?: string; code?: string; details?: string; hint?: string }
  const message = e?.message?.trim()
  if (!message) {
    return new SettlementRpcError(
      'The server refused the request but did not say why. Nothing was saved.',
      e?.code,
    )
  }
  if (e?.code === '42501' && !/permission to/i.test(message)) {
    return new SettlementRpcError(
      `${message} — the settlement write path is not reachable for this session.`,
      e.code,
      e.details,
    )
  }
  return new SettlementRpcError(message, e?.code, e?.details)
}

function required(value: string | null | undefined, field: string): string {
  const trimmed = (value ?? '').trim()
  if (trimmed === '') throw new SettlementRpcError(`${field} is required.`)
  return trimmed
}

/** Wraps the contract's amount validator so callers see one error type. */
function amount(raw: string, field: string): string {
  try {
    return settlementAmount(raw, field)
  } catch (err) {
    throw new SettlementRpcError(err instanceof Error ? err.message : `${field} is invalid.`)
  }
}

// ── Payload builders ─────────────────────────────────────────────────────────
//
// ⚠️ Explicit, key by key. The key names are read from migration 20260916100000's
//    `fn_mfin_assert_payload_keys` arrays, not inferred from the column names —
//    the payload is camelCase and the columns are snake_case, and only the
//    former is the contract.

function paymentPayload(input: CanonicalPaymentCreateInput): Record<string, string> {
  const payload: Record<string, string> = {
    legalEntityId: required(input.legalEntityId, 'Legal entity'),
    vendorId: required(input.vendorId, 'Vendor'),
    accountingBookId: required(input.accountingBookId, 'Accounting book'),
    accountingPeriodId: required(input.accountingPeriodId, 'Accounting period'),
    paymentDate: required(input.paymentDate, 'Payment date'),
    transactionAmount: amount(input.transactionAmount, 'The payment amount'),
    paymentMethodCode: required(input.paymentMethodCode, 'Payment method'),
    bankOrCashAccountId: required(input.bankOrCashAccountId, 'Bank or cash account'),
  }
  // ⚠️ Added only when set, like the invoice header does it. An absent key lets
  //    the server derive the currency from the book; an empty string would be
  //    read as `nullif(…,'')` = null and behave the same, but saying nothing is
  //    clearer than saying nothing loudly.
  const currency = (input.transactionCurrencyCode ?? '').trim()
  if (currency) payload.transactionCurrencyCode = currency
  const reference = normalizeName(input.referenceNumber)
  if (reference) payload.referenceNumber = reference
  // The form's once-minted key: a retry returns the same document (239000).
  if (input.requestId && isUuid(input.requestId)) payload.requestId = input.requestId
  return payload
}

function receiptPayload(input: CanonicalReceiptCreateInput): Record<string, string> {
  const payload: Record<string, string> = {
    legalEntityId: required(input.legalEntityId, 'Legal entity'),
    customerId: required(input.customerId, 'Customer'),
    accountingBookId: required(input.accountingBookId, 'Accounting book'),
    accountingPeriodId: required(input.accountingPeriodId, 'Accounting period'),
    receiptDate: required(input.receiptDate, 'Receipt date'),
    transactionAmount: amount(input.transactionAmount, 'The receipt amount'),
    paymentMethodCode: required(input.paymentMethodCode, 'Payment method'),
    bankOrCashAccountId: required(input.bankOrCashAccountId, 'Bank or cash account'),
  }
  const currency = (input.transactionCurrencyCode ?? '').trim()
  if (currency) payload.transactionCurrencyCode = currency
  const reference = normalizeName(input.referenceNumber)
  if (reference) payload.referenceNumber = reference
  // The form's once-minted key: a retry returns the same document (239000).
  if (input.requestId && isUuid(input.requestId)) payload.requestId = input.requestId
  return payload
}

// ── Response validation ──────────────────────────────────────────────────────

/**
 * ⚠️ THE RESPONSE IS CHECKED, NOT CAST.
 *
 *    `data as CanonicalAllocationResult` would make a deployment mismatch —
 *    an older RPC returning a different key set — look like a successful
 *    allocation with `undefined` balances, which the screen would then render
 *    as blank. A missing key means the server did something other than what
 *    this client asked for, and that is worth saying out loud.
 */
function readAllocationResult(
  data: unknown,
  invoiceKey: 'apInvoiceId' | 'arInvoiceId',
  parentKey: 'paymentId' | 'receiptId',
  appliedKey: 'paymentApplied' | 'receiptApplied',
  unappliedKey: 'paymentUnapplied' | 'receiptUnapplied',
): CanonicalAllocationResult {
  if (!data || typeof data !== 'object') {
    throw new SettlementRpcError('The allocation succeeded but the server returned nothing to confirm it.')
  }
  const row = data as Record<string, unknown>
  const text = (key: string): string => {
    const value = row[key]
    if (value === null || value === undefined || value === '') {
      throw new SettlementRpcError(
        `The allocation response is missing "${key}". The deployed function does not match this client.`,
      )
    }
    return String(value)
  }
  return {
    allocationId: text('allocationId'),
    invoiceId: text(invoiceKey),
    invoicePaid: text('invoicePaid'),
    invoiceOutstanding: text('invoiceOutstanding'),
    parentId: text(parentKey),
    parentApplied: text(appliedKey),
    parentUnapplied: text(unappliedKey),
  }
}

// ── The AP allocation candidate read ─────────────────────────────────────────
//
// ⚠️ A SECOND, NARROWER READ — not a widening of the Stage 2B list.
//
//    The allocation invariants the server enforces compare `legal_entity_id`,
//    `accounting_book_id` and both currency codes between the payment and the
//    invoice. `CanonicalInvoiceRow` carries none of those: it is the grid's read
//    model. Adding them there would make every ledger page fetch three columns
//    no grid renders, to serve one modal.
//
// ⚠️ NO `organization_id` FILTER. Stage 2A's SELECT policy evaluates
//    `fn_has_interface_privilege_in_org(organization_id, …)` per row, so the
//    session already sees exactly the organizations it is granted in. A
//    client-side filter would add no security and become a second, weaker copy
//    of a rule the database owns — `mfin-invoice-list.gateway.ts` states the
//    same rule.

const AP_CANDIDATE_COLUMNS =
  'id, vendor_invoice_number, internal_document_number, vendor_id, legal_entity_id, '
  + 'accounting_book_id, accounting_period_id, transaction_currency_code, '
  + 'total_txn_amount, paid_txn_amount, outstanding_txn_amount, invoice_date, due_date, status'

// ⚠️ `invoice_number`, and there is no second number column. On AR the server
//    issues the only number the invoice has; `internal_document_number` is an AP
//    column and selecting it here would make PostgREST reject the whole query.
const AR_CANDIDATE_COLUMNS =
  'id, invoice_number, customer_id, legal_entity_id, '
  + 'accounting_book_id, accounting_period_id, transaction_currency_code, '
  + 'total_txn_amount, paid_txn_amount, outstanding_txn_amount, invoice_date, due_date, status'

const VENDOR_NAME_COLUMNS = 'id, vendor_code, vendor_name'
const CUSTOMER_NAME_COLUMNS = 'id, customer_code, customer_name'

// ── The settlement LIST read (Stage 2C.4) ────────────────────────────────────
//
// ⚠️ FLAT READS AND A CLIENT-SIDE JOIN, NOT A PostgREST EMBED.
//
//    `receipt_allocation(...)` embedded in the parent's select would be one
//    round trip instead of three, and it is exactly the kind of thing that
//    cannot be verified from here: this session has no route to the database
//    (§23), and an embed that names a relationship PostgREST does not expose
//    fails the WHOLE query. Every proven read in this repository — the invoice
//    ledger, the candidate reads above — is a flat select with an explicit
//    column list joined by an id map, so this one is too.
//
// ⚠️ NO `organization_id` FILTER, in either read. RLS owns tenant scoping and a
//    client-side filter would be a second, weaker answer to a question the
//    database already answers.

const AR_RECEIPT_LIST_COLUMNS =
  'id, receipt_number, customer_id, legal_entity_id, accounting_book_id, '
  + 'accounting_period_id, receipt_date, transaction_currency_code, transaction_amount, '
  + 'payment_method_code, bank_or_cash_account_id, reference_number, status_code, status'

const AP_PAYMENT_LIST_COLUMNS =
  'id, payment_number, vendor_id, legal_entity_id, accounting_book_id, '
  + 'accounting_period_id, payment_date, transaction_currency_code, transaction_amount, '
  + 'payment_method_code, bank_or_cash_account_id, reference_number, status_code, status'

const AR_ALLOCATION_COLUMNS =
  'id, receipt_id, ar_invoice_id, allocated_txn_amount, allocation_date, status'
const AP_ALLOCATION_COLUMNS =
  'id, payment_id, ap_invoice_id, allocated_txn_amount, allocation_date, status'

// ⚠️ The number columns differ by direction, as they do in the candidate reads:
//    `ar_invoice` has ONE number, `ap_invoice` has the vendor's and ours.
const AR_INVOICE_NUMBER_COLUMNS = 'id, invoice_number'
const AP_INVOICE_NUMBER_COLUMNS = 'id, vendor_invoice_number, internal_document_number'

type Row = Record<string, string | number | null>

function text(value: string | number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value)
}

/** A NOT NULL money column that came back empty means the schema moved. '0' keeps the list usable. */
function money(value: string | number | null | undefined): string {
  const raw = text(value)
  return raw === '' ? '0' : raw
}

export interface MfinSettlementGateway {
  /** @returns the new payment's uuid. The RPC returns that and nothing else. */
  createPayment(input: CanonicalPaymentCreateInput): Promise<string>
  allocatePayment(input: CanonicalPaymentAllocationInput): Promise<CanonicalAllocationResult>

  /**
   * ⚠️ Present because the server contract already exists and the two directions
   *    are mirrors — a gateway that knew only half of a symmetric contract would
   *    invite a second gateway later. Stage 2C.2 wires NO AR user interface.
   */
  createReceipt(input: CanonicalReceiptCreateInput): Promise<string>
  allocateReceipt(input: CanonicalReceiptAllocationInput): Promise<CanonicalAllocationResult>

  /** Open AP bills, with the columns the allocation invariants compare. */
  listApPaymentInvoiceCandidates(): Promise<ApPaymentInvoiceCandidate[]>
  /** Open AR invoices, the exact mirror. */
  listArReceiptInvoiceCandidates(): Promise<ArReceiptInvoiceCandidate[]>

  /**
   * Customer money received, each row carrying its own allocation rows.
   *
   * ⚠️ This is the read Stage 2C.2 and 2C.3 did NOT have, and its absence is
   *    what kept `parseKey`, `AllocationInput` and both prototype snapshot
   *    arrays alive — the payment grids were still in-memory rows with prefixed
   *    integer keys. See §64.2.
   */
  listArReceipts(): Promise<ArReceiptListRow[]>
  /** Money paid to vendors, the exact mirror. */
  listApPayments(): Promise<ApPaymentListRow[]>

  /**
   * One settlement's allocation rows, re-read on their own.
   *
   * ⚠️ The DRAWER's reread, distinct from the list read above. After an
   *    allocation succeeds the drawer must show the new row without waiting for
   *    the whole list — and, more importantly, without computing it: the
   *    applied total it then shows is summed from what the server returned, not
   *    from what the browser just sent.
   */
  listArReceiptAllocations(receiptId: string): Promise<SettlementAllocationRow[]>
  /** The Money Out mirror. */
  listApPaymentAllocations(paymentId: string): Promise<SettlementAllocationRow[]>
}

export function createMfinSettlementGateway(): MfinSettlementGateway {
  return {
    async createPayment(input) {
      const { data, error } = await dbRpc('fn_mfin_create_payment', {
        p_payload: paymentPayload(input),
      })
      if (error) throw toSettlementError('createPayment', error)
      if (typeof data !== 'string' || data === '') {
        throw new SettlementRpcError('The payment was not created: the server returned no identifier.')
      }
      return data
    },

    async allocatePayment(input) {
      const payload = {
        paymentId: required(input.paymentId, 'Payment'),
        apInvoiceId: required(input.apInvoiceId, 'Bill'),
        allocationAmount: amount(input.allocationAmount, 'The allocation amount'),
        allocationDate: required(input.allocationDate, 'Allocation date'),
      }
      const { data, error } = await dbRpc('fn_mfin_allocate_payment', {
        p_payload: payload,
      })
      if (error) throw toSettlementError('allocatePayment', error)
      return readAllocationResult(data, 'apInvoiceId', 'paymentId', 'paymentApplied', 'paymentUnapplied')
    },

    async createReceipt(input) {
      const { data, error } = await dbRpc('fn_mfin_create_receipt', {
        p_payload: receiptPayload(input),
      })
      if (error) throw toSettlementError('createReceipt', error)
      if (typeof data !== 'string' || data === '') {
        throw new SettlementRpcError('The receipt was not created: the server returned no identifier.')
      }
      return data
    },

    async allocateReceipt(input) {
      const payload = {
        receiptId: required(input.receiptId, 'Receipt'),
        arInvoiceId: required(input.arInvoiceId, 'Invoice'),
        allocationAmount: amount(input.allocationAmount, 'The allocation amount'),
        allocationDate: required(input.allocationDate, 'Allocation date'),
      }
      const { data, error } = await dbRpc('fn_mfin_allocate_receipt', {
        p_payload: payload,
      })
      if (error) throw toSettlementError('allocateReceipt', error)
      return readAllocationResult(data, 'arInvoiceId', 'receiptId', 'receiptApplied', 'receiptUnapplied')
    },

    async listArReceiptInvoiceCandidates() {
      const { data, error } = await dbFrom('ar_invoice').select(AR_CANDIDATE_COLUMNS)
        .order('invoice_date', { ascending: true })
      if (error) throw toSettlementError('listArReceiptInvoiceCandidates', error)

      const rows = (data ?? []) as unknown as Row[]
      if (rows.length === 0) return []

      const { data: customerData, error: customerError } = await dbFrom('customer').select(CUSTOMER_NAME_COLUMNS)
      if (customerError) throw toSettlementError('listArReceiptInvoiceCandidates', customerError)

      const customerNames = new Map<string, string>()
      for (const raw of (customerData ?? []) as unknown as Row[]) {
        const code = text(raw.customer_code)
        const name = text(raw.customer_name)
        customerNames.set(text(raw.id), code && name ? `${code} — ${name}` : name || code || text(raw.id))
      }

      return rows
        .filter(raw => text(raw.status) === 'ACTIVE')
        .map<ArReceiptInvoiceCandidate>(raw => ({
          id: text(raw.id),
          invoiceNumber: text(raw.invoice_number),
          customerId: text(raw.customer_id),
          customerName: customerNames.get(text(raw.customer_id)) ?? text(raw.customer_id),
          legalEntityId: text(raw.legal_entity_id),
          accountingBookId: text(raw.accounting_book_id),
          accountingPeriodId: text(raw.accounting_period_id),
          transactionCurrencyCode: text(raw.transaction_currency_code),
          totalAmount: money(raw.total_txn_amount),
          paidAmount: money(raw.paid_txn_amount),
          outstandingAmount: money(raw.outstanding_txn_amount),
          invoiceDate: text(raw.invoice_date),
          dueDate: raw.due_date === null ? null : text(raw.due_date),
        }))
    },

    async listApPaymentInvoiceCandidates() {
      const { data, error } = await dbFrom('ap_invoice').select(AP_CANDIDATE_COLUMNS)
        .order('invoice_date', { ascending: true })
      if (error) throw toSettlementError('listApPaymentInvoiceCandidates', error)

      const rows = (data ?? []) as unknown as Row[]
      if (rows.length === 0) return []

      const { data: vendorData, error: vendorError } = await dbFrom('vendor').select(VENDOR_NAME_COLUMNS)
      if (vendorError) throw toSettlementError('listApPaymentInvoiceCandidates', vendorError)

      const vendorNames = new Map<string, string>()
      for (const raw of (vendorData ?? []) as unknown as Row[]) {
        const code = text(raw.vendor_code)
        const name = text(raw.vendor_name)
        vendorNames.set(text(raw.id), code && name ? `${code} — ${name}` : name || code || text(raw.id))
      }

      return rows
        // ⚠️ `status` is the ROW LIFECYCLE, not a workflow state. The allocation
        //    RPC refuses a non-ACTIVE invoice, so offering one would be offering
        //    a choice that cannot succeed.
        .filter(raw => text(raw.status) === 'ACTIVE')
        .map<ApPaymentInvoiceCandidate>(raw => ({
          id: text(raw.id),
          invoiceNumber: text(raw.vendor_invoice_number),
          internalDocumentNumber: text(raw.internal_document_number),
          vendorId: text(raw.vendor_id),
          // The id, never 'Unknown'. A name this read could not resolve is a
          // vendor the session cannot see; showing its id is a fact.
          vendorName: vendorNames.get(text(raw.vendor_id)) ?? text(raw.vendor_id),
          legalEntityId: text(raw.legal_entity_id),
          accountingBookId: text(raw.accounting_book_id),
          accountingPeriodId: text(raw.accounting_period_id),
          transactionCurrencyCode: text(raw.transaction_currency_code),
          totalAmount: money(raw.total_txn_amount),
          paidAmount: money(raw.paid_txn_amount),
          outstandingAmount: money(raw.outstanding_txn_amount),
          invoiceDate: text(raw.invoice_date),
          dueDate: raw.due_date === null ? null : text(raw.due_date),
        }))
    },

    async listArReceipts() {
      const { data, error } = await dbFrom('receipt').select(AR_RECEIPT_LIST_COLUMNS)
        .order('receipt_date', { ascending: false })
      if (error) throw toSettlementError('listArReceipts', error)

      const rows = (data ?? []) as unknown as Row[]
      if (rows.length === 0) return []

      const [allocations, customerNames] = await Promise.all([
        readAllocations('listArReceipts', 'receipt_allocation', AR_ALLOCATION_COLUMNS,
          'receipt_id', 'ar_invoice_id', 'ar_invoice', AR_INVOICE_NUMBER_COLUMNS),
        readPartyNames('listArReceipts', 'customer', CUSTOMER_NAME_COLUMNS, 'customer_code', 'customer_name'),
      ])

      return rows.map<ArReceiptListRow>(raw => ({
        id: text(raw.id),
        // ⚠️ The number the create RPC never returned. Stage 2C.2 gap 8 — the
        //    issued `receipt_number` becomes visible for the first time here.
        receiptNumber: text(raw.receipt_number),
        customerId: text(raw.customer_id),
        customerName: customerNames.get(text(raw.customer_id)) ?? text(raw.customer_id),
        legalEntityId: text(raw.legal_entity_id),
        accountingBookId: text(raw.accounting_book_id),
        accountingPeriodId: text(raw.accounting_period_id),
        receiptDate: text(raw.receipt_date),
        transactionCurrencyCode: text(raw.transaction_currency_code),
        transactionAmount: money(raw.transaction_amount),
        paymentMethodCode: text(raw.payment_method_code),
        bankOrCashAccountId: text(raw.bank_or_cash_account_id),
        referenceNumber: raw.reference_number === null ? null : text(raw.reference_number),
        statusCode: text(raw.status_code),
        status: text(raw.status),
        allocations: allocations.get(text(raw.id)) ?? [],
      }))
    },

    async listApPayments() {
      const { data, error } = await dbFrom('payment').select(AP_PAYMENT_LIST_COLUMNS)
        .order('payment_date', { ascending: false })
      if (error) throw toSettlementError('listApPayments', error)

      const rows = (data ?? []) as unknown as Row[]
      if (rows.length === 0) return []

      const [allocations, vendorNames] = await Promise.all([
        readAllocations('listApPayments', 'payment_allocation', AP_ALLOCATION_COLUMNS,
          'payment_id', 'ap_invoice_id', 'ap_invoice', AP_INVOICE_NUMBER_COLUMNS),
        readPartyNames('listApPayments', 'vendor', VENDOR_NAME_COLUMNS, 'vendor_code', 'vendor_name'),
      ])

      return rows.map<ApPaymentListRow>(raw => ({
        id: text(raw.id),
        paymentNumber: text(raw.payment_number),
        vendorId: text(raw.vendor_id),
        vendorName: vendorNames.get(text(raw.vendor_id)) ?? text(raw.vendor_id),
        legalEntityId: text(raw.legal_entity_id),
        accountingBookId: text(raw.accounting_book_id),
        accountingPeriodId: text(raw.accounting_period_id),
        paymentDate: text(raw.payment_date),
        transactionCurrencyCode: text(raw.transaction_currency_code),
        transactionAmount: money(raw.transaction_amount),
        paymentMethodCode: text(raw.payment_method_code),
        bankOrCashAccountId: text(raw.bank_or_cash_account_id),
        referenceNumber: raw.reference_number === null ? null : text(raw.reference_number),
        statusCode: text(raw.status_code),
        status: text(raw.status),
        allocations: allocations.get(text(raw.id)) ?? [],
      }))
    },

    async listArReceiptAllocations(receiptId) {
      const grouped = await readAllocations(
        'listArReceiptAllocations', 'receipt_allocation', AR_ALLOCATION_COLUMNS,
        'receipt_id', 'ar_invoice_id', 'ar_invoice', AR_INVOICE_NUMBER_COLUMNS,
        required(receiptId, 'Receipt'),
      )
      return grouped.get(receiptId) ?? []
    },

    async listApPaymentAllocations(paymentId) {
      const grouped = await readAllocations(
        'listApPaymentAllocations', 'payment_allocation', AP_ALLOCATION_COLUMNS,
        'payment_id', 'ap_invoice_id', 'ap_invoice', AP_INVOICE_NUMBER_COLUMNS,
        required(paymentId, 'Payment'),
      )
      return grouped.get(paymentId) ?? []
    },
  }
}

/**
 * Every allocation row for one direction, grouped by its parent settlement.
 *
 * ⚠️ NOT FILTERED BY STATUS HERE. `sumActiveAllocations` applies the ACTIVE rule
 *    when it computes the applied total, and the detail drawer is entitled to
 *    show a row that is no longer counted — that is what an audit trail is for.
 *    Filtering at the read would make the two indistinguishable.
 */
async function readAllocations(
  op: string,
  table: string,
  columns: string,
  parentColumn: string,
  invoiceColumn: string,
  invoiceTable: string,
  invoiceNumberColumns: string,
  /** When given, ONE settlement's rows — the drawer's reread. Omitted for the list. */
  parentId?: string,
): Promise<Map<string, SettlementAllocationRow[]>> {
  const query = dbFrom(table).select(columns)
  const { data, error } = await (parentId === undefined ? query : query.eq(parentColumn, parentId))
  if (error) throw toSettlementError(op, error)

  const rows = (data ?? []) as unknown as Row[]
  const grouped = new Map<string, SettlementAllocationRow[]>()
  if (rows.length === 0) return grouped

  const { data: invoiceData, error: invoiceError } = await dbFrom(invoiceTable).select(invoiceNumberColumns)
  if (invoiceError) throw toSettlementError(op, invoiceError)

  const invoiceNumbers = new Map<string, string>()
  for (const raw of (invoiceData ?? []) as unknown as Row[]) {
    // ⚠️ The vendor's number on AP, because that is the number the allocation UI
    //    showed when this row was created — the drawer must not rename it.
    //    `ar_invoice` has no such column, so `text()` yields '' and ours wins.
    const number = text(raw.vendor_invoice_number)
      || text(raw.invoice_number)
      || text(raw.internal_document_number)
    invoiceNumbers.set(text(raw.id), number || text(raw.id))
  }

  for (const raw of rows) {
    const settlementId = text(raw[parentColumn])
    const invoiceId = text(raw[invoiceColumn])
    const list = grouped.get(settlementId) ?? []
    list.push({
      id: text(raw.id),
      settlementId,
      invoiceId,
      invoiceNumber: invoiceNumbers.get(invoiceId) ?? invoiceId,
      allocationAmount: money(raw.allocated_txn_amount),
      allocationDate: text(raw.allocation_date),
      status: text(raw.status),
    })
    grouped.set(settlementId, list)
  }
  return grouped
}

/** `id → "CODE — Name"`, the same resolution the candidate reads use. */
async function readPartyNames(
  op: string,
  table: string,
  columns: string,
  codeColumn: string,
  nameColumn: string,
): Promise<Map<string, string>> {
  const { data, error } = await dbFrom(table).select(columns)
  if (error) throw toSettlementError(op, error)

  const names = new Map<string, string>()
  for (const raw of (data ?? []) as unknown as Row[]) {
    const code = text(raw[codeColumn])
    const name = text(raw[nameColumn])
    names.set(text(raw.id), code && name ? `${code} — ${name}` : name || code || text(raw.id))
  }
  return names
}

/** The shared instance. Stateless, so there is nothing to build per render. */
export const mfinSettlementGateway: MfinSettlementGateway = createMfinSettlementGateway()
