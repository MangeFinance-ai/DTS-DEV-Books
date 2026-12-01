/**
 * The canonical settlement contract, in TypeScript.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ THESE INTERFACES ARE THE SQL ALLOW-LISTS, FIELD FOR FIELD.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * `fn_mfin_assert_payload_keys` REFUSES an unknown key rather than ignoring it,
 * so every interface below is a copy of the corresponding
 * `array[...]` in migration 20260916100000 — not a convenient place to add a
 * field the form would like to carry. Adding one here does not extend the
 * contract; it breaks every save with *"contains field(s) this contract does not
 * accept"*.
 *
 *   fn_mfin_create_payment    legalEntityId, vendorId, accountingBookId,
 *                             accountingPeriodId, paymentDate,
 *                             transactionCurrencyCode, transactionAmount,
 *                             paymentMethodCode, bankOrCashAccountId,
 *                             referenceNumber
 *   fn_mfin_allocate_payment  paymentId, apInvoiceId, allocationAmount,
 *                             allocationDate
 *
 * The AR pair is the exact mirror (`customerId` / `receiptDate`, `receiptId` /
 * `arInvoiceId`).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ EVERY ID IS A UUID STRING. EVERY AMOUNT IS A DECIMAL STRING.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Not `string | number`. The prototype's `AllocationInput.invoice` is typed
 * `string | number` and its numeric branch is reached through `parseKey`, which
 * returns `null` for a uuid — so a canonical id going down that path produces a
 * SILENT NO-OP, not an error. That is why this file declares new types instead
 * of widening the old ones: widening keeps the branch that quietly does nothing.
 *
 * Money crosses as text for the reason `mfin-invoice.gateway.ts` measured: a
 * JavaScript number is a double, and `JSON.stringify(12345678901.123456)` is
 * already `12345678901.123455` before the request leaves the browser. The
 * settlement columns are `numeric(19,4)`, and the server parses the string
 * exactly once into the right type.
 */

import { compareDecimal, toDisplayNumber } from './mfin-invoice-list.gateway'

// ── Create ───────────────────────────────────────────────────────────────────

/** `fn_mfin_create_payment`'s allow-list. Money Out. */
export interface CanonicalPaymentCreateInput {
  legalEntityId: string
  vendorId: string
  accountingBookId: string
  accountingPeriodId: string
  /** `YYYY-MM-DD`. */
  paymentDate: string
  /**
   * ⚠️ Must equal the accounting book's functional currency. The server derives
   *    the functional currency from the book and refuses anything else with
   *    `feature_not_supported`, naming the book's currency. Sending it anyway
   *    is deliberate: it makes that refusal reachable and legible instead of
   *    letting a mismatched picker fail somewhere later.
   */
  transactionCurrencyCode: string
  /** Decimal string, > 0, at most four decimal places. Never a JS number. */
  transactionAmount: string
  paymentMethodCode: string
  bankOrCashAccountId: string
  referenceNumber?: string | null
  /** Optional idempotency key (uuid, minted once per form) — see 20260930239000. */
  requestId?: string
}

/**
 * `fn_mfin_create_receipt`'s allow-list. Money In.
 *
 * ⚠️ NAMED FOR THE TABLE, NOT FOR THE SCREEN. The canonical table is `receipt`
 *    and so is the RPC, but the interface this reaches is `MFIN_MI_PAYMENT` —
 *    "Record payments received from customers". `MFIN_MI_RECEIPT`, the document
 *    issued BACK to the customer, is a different concept with no canonical
 *    settlement table at all. The rename happens exactly once, at the tab's
 *    payload mapping, and nowhere else.
 */
export interface CanonicalReceiptCreateInput {
  legalEntityId: string
  customerId: string
  accountingBookId: string
  accountingPeriodId: string
  /** `YYYY-MM-DD`. */
  receiptDate: string
  transactionCurrencyCode: string
  transactionAmount: string
  paymentMethodCode: string
  bankOrCashAccountId: string
  referenceNumber?: string | null
  /** Optional idempotency key (uuid, minted once per form) — see 20260930239000. */
  requestId?: string
}

// ── Allocate ─────────────────────────────────────────────────────────────────

export interface CanonicalPaymentAllocationInput {
  paymentId: string
  apInvoiceId: string
  allocationAmount: string
  /** `YYYY-MM-DD`. */
  allocationDate: string
}

export interface CanonicalReceiptAllocationInput {
  receiptId: string
  arInvoiceId: string
  allocationAmount: string
  allocationDate: string
}

/**
 * What an allocation RPC returns.
 *
 * ⚠️ EVERY FIGURE HERE WAS READ BACK FROM THE INVOICE ROW AFTER THE SERVER
 *    RECOMPUTED IT. The RPC does not echo the caller's arithmetic: it inserts
 *    the allocation, runs `fn_mfin_recompute_ap_invoice_settlement`, then
 *    re-selects `paid_txn_amount` / `outstanding_txn_amount`. So these strings
 *    are persisted state, and the UI must render them rather than subtracting
 *    anything of its own.
 */
export interface CanonicalAllocationResult {
  allocationId: string
  invoiceId: string
  /** Decimal strings, exactly as the server serialised them. */
  invoicePaid: string
  invoiceOutstanding: string
  parentId: string
  parentApplied: string
  parentUnapplied: string
}

// ── The AP allocation candidate ──────────────────────────────────────────────

/**
 * An AP invoice this payment could legitimately settle.
 *
 * ⚠️ PURPOSE-BUILT, NOT `VendorInvoiceSummary` REFILLED.
 *
 *    The prototype's `VendorInvoiceSummary` carries `invoiceId: number` and
 *    `vendorId: number`. Canonical invoices have neither, and minting numbers
 *    for them is precisely the fabrication Stage 2B refused to do (see the
 *    `vendorInvoices` note in `vendor/services/finance.ts`).
 *
 * ⚠️ IT ALSO IS NOT `CanonicalInvoiceRow`. That row is the LIST read model and
 *    carries no `legal_entity_id`, `accounting_book_id` or `accounting_period_id`
 *    — the three columns the allocation invariants compare. Widening the Stage 2B
 *    list read to carry them would make every grid page fetch columns no grid
 *    shows. This is a second, narrower read for a second question.
 *
 * Amounts are the server's strings. `outstandingAmount` in particular is never
 * recomputed here: the server owns it, and after an allocation the UI re-reads
 * it rather than subtracting.
 */
export interface ApPaymentInvoiceCandidate {
  /** ⚠️ The canonical `ap_invoice.id` uuid. Never a prefixed key. */
  id: string
  /** The vendor's own number — what a person recognises the bill by. */
  invoiceNumber: string
  /** Server-issued. Blank when the bill predates Stage 2B numbering. */
  internalDocumentNumber: string
  vendorId: string
  vendorName: string
  legalEntityId: string
  accountingBookId: string
  accountingPeriodId: string
  transactionCurrencyCode: string
  totalAmount: string
  paidAmount: string
  outstandingAmount: string
  invoiceDate: string
  dueDate: string | null
}

/**
 * An AR invoice this receipt could legitimately settle.
 *
 * ⚠️ NOT `ApPaymentInvoiceCandidate` WITH THE NOUNS CHANGED, and not the Stage
 *    2B list row either — the same two reasons that shape exists (see its note):
 *    `CanonicalInvoiceRow` carries no `legal_entity_id`, `accounting_book_id` or
 *    `accounting_period_id`, which are three of the five things the allocation
 *    RPC compares.
 *
 * ⚠️ NO `internalDocumentNumber`, and that asymmetry is real rather than an
 *    oversight. On AP the vendor's own number is what a person recognises the
 *    bill by and `internal_document_number` is ours; on AR there is ONE number,
 *    `invoice_number`, issued by `fn_mfin_issue_document_number`. Inventing a
 *    second field here to make the two types look alike would be a column that
 *    does not exist.
 */
export interface ArReceiptInvoiceCandidate {
  /** ⚠️ The canonical `ar_invoice.id` uuid. Never a prefixed key. */
  id: string
  /** Server-issued by Stage 2B from `document_sequence`. */
  invoiceNumber: string
  customerId: string
  customerName: string
  legalEntityId: string
  accountingBookId: string
  accountingPeriodId: string
  transactionCurrencyCode: string
  totalAmount: string
  paidAmount: string
  outstandingAmount: string
  invoiceDate: string
  dueDate: string | null
}

/**
 * What the settlement form actually needs from a candidate.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ `partyId`, NOT `vendorId` OR `customerId`, AND THAT IS THE WHOLE POINT.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * One form serves both directions. It filters candidates by "the party this
 * settlement is from or to" and renders their names; it has no business knowing
 * which noun that is, and a component that did would need a `direction` branch
 * in every filter — which is exactly where a vendor/customer leak hides.
 *
 * The two direction-specific types above stay as the GATEWAY's shapes, named
 * for what they actually are, and the two mappers below are the only place the
 * rename happens. They live beside the types rather than in the form, so the
 * mapping is reviewable in one place instead of implied by a prop name.
 */
export interface SettlementInvoiceCandidate {
  id: string
  invoiceNumber: string
  partyId: string
  partyName: string
  legalEntityId: string
  accountingBookId: string
  accountingPeriodId: string
  transactionCurrencyCode: string
  totalAmount: string
  paidAmount: string
  outstandingAmount: string
  invoiceDate: string
  dueDate: string | null
}

/** AP bill → the form's shape. The party is the VENDOR. */
export function apCandidateToSettlement(c: ApPaymentInvoiceCandidate): SettlementInvoiceCandidate {
  return {
    id: c.id,
    invoiceNumber: c.invoiceNumber,
    partyId: c.vendorId,
    partyName: c.vendorName,
    legalEntityId: c.legalEntityId,
    accountingBookId: c.accountingBookId,
    accountingPeriodId: c.accountingPeriodId,
    transactionCurrencyCode: c.transactionCurrencyCode,
    totalAmount: c.totalAmount,
    paidAmount: c.paidAmount,
    outstandingAmount: c.outstandingAmount,
    invoiceDate: c.invoiceDate,
    dueDate: c.dueDate,
  }
}

/** AR invoice → the form's shape. The party is the CUSTOMER. */
export function arCandidateToSettlement(c: ArReceiptInvoiceCandidate): SettlementInvoiceCandidate {
  return {
    id: c.id,
    invoiceNumber: c.invoiceNumber,
    partyId: c.customerId,
    partyName: c.customerName,
    legalEntityId: c.legalEntityId,
    accountingBookId: c.accountingBookId,
    accountingPeriodId: c.accountingPeriodId,
    transactionCurrencyCode: c.transactionCurrencyCode,
    totalAmount: c.totalAmount,
    paidAmount: c.paidAmount,
    outstandingAmount: c.outstandingAmount,
    invoiceDate: c.invoiceDate,
    dueDate: c.dueDate,
  }
}

// ── The settlement LIST read (Stage 2C.4) ────────────────────────────────────
//
// ⚠️ THESE ARE READ MODELS, NOT PAYLOADS. Nothing here crosses to an RPC, so the
//    allow-list discipline above does not apply — but the money and identifier
//    rules do, and for the same reasons.

/** One `receipt_allocation` / `payment_allocation` row, with its invoice's number. */
export interface SettlementAllocationRow {
  /** The allocation row's own uuid. */
  id: string
  /** The parent receipt or payment uuid. */
  settlementId: string
  /** The `ar_invoice` / `ap_invoice` uuid. */
  invoiceId: string
  /**
   * Resolved from a second bounded read, not embedded.
   *
   * ⚠️ Falls back to the uuid rather than to an empty string or a placeholder:
   *    a row whose invoice this session cannot see is a row whose number we do
   *    not know, and printing a blank would read as "no number" instead.
   */
  invoiceNumber: string
  /** Exact `numeric(19,4)` text. */
  allocationAmount: string
  allocationDate: string
  /** ⚠️ Only `'ACTIVE'` rows count towards the applied total. See below. */
  status: string
}

/** One canonical `receipt` row. Money In. */
export interface ArReceiptListRow {
  id: string
  /** Server-issued from `document_sequence`. The number the create RPC never returned. */
  receiptNumber: string
  customerId: string
  customerName: string
  legalEntityId: string
  accountingBookId: string
  accountingPeriodId: string
  receiptDate: string
  transactionCurrencyCode: string
  /** Exact `numeric(19,4)` text, never a number. */
  transactionAmount: string
  paymentMethodCode: string
  bankOrCashAccountId: string
  referenceNumber: string | null
  statusCode: string
  status: string
  allocations: SettlementAllocationRow[]
}

/** One canonical `payment` row. Money Out — the exact mirror. */
export interface ApPaymentListRow {
  id: string
  paymentNumber: string
  vendorId: string
  vendorName: string
  legalEntityId: string
  accountingBookId: string
  accountingPeriodId: string
  paymentDate: string
  transactionCurrencyCode: string
  transactionAmount: string
  paymentMethodCode: string
  bankOrCashAccountId: string
  referenceNumber: string | null
  statusCode: string
  status: string
  allocations: SettlementAllocationRow[]
}

/**
 * What the Payments tab actually renders, in either direction.
 *
 * ⚠️ `partyId` / `settlementNumber` / `settlementDate`, for the reason
 *    `SettlementInvoiceCandidate` gives above: one tab serves both directions,
 *    and a read model that kept the direction nouns would need a `direction`
 *    branch at every use — which is where a vendor/customer leak hides.
 */
export interface SettlementListRow {
  id: string
  settlementNumber: string
  partyId: string
  partyName: string
  legalEntityId: string
  accountingBookId: string
  accountingPeriodId: string
  settlementDate: string
  transactionCurrencyCode: string
  /** Exact text. What the money actually is. */
  transactionAmount: string
  /**
   * ⚠️ SUMMED FROM THE ACTIVE ALLOCATION ROWS, NEVER READ FROM A COLUMN.
   *
   *    There is no `applied` column on `receipt` or `payment`, and if there ever
   *    is one it must not be believed here: §37's rule is that a settlement's
   *    applied total is a projection of its allocation rows, recomputed rather
   *    than incremented, because a stored copy is a second answer free to drift.
   *    The server computes it the same way inside the allocation RPCs.
   */
  appliedAmount: string
  /** `transactionAmount - appliedAmount`, exactly. Unapplied cash is legitimate. */
  unappliedAmount: string
  paymentMethodCode: string
  bankOrCashAccountId: string
  referenceNumber: string | null
  statusCode: string
  status: string
  allocations: SettlementAllocationRow[]
}

/**
 * What a settlement still has to apply.
 *
 * ⚠️ A VOID receipt or payment has NOTHING to apply, whatever its amount says.
 *    `fn_mfin_void_receipt` / `fn_mfin_void_payment` release every allocation
 *    and reverse the cash, so "amount − applied" would otherwise present the
 *    whole of a bounced cheque as money waiting to be matched — and the
 *    allocation guard would refuse the attempt.
 */
export function unappliedFor(statusCode: string, transactionAmount: string, allocations: SettlementAllocationRow[]): string {
  if (statusCode === 'VOID') return '0'
  return subtractDecimal(transactionAmount, sumActiveAllocations(allocations))
}

export function arReceiptToSettlementRow(r: ArReceiptListRow): SettlementListRow {
  return {
    id: r.id,
    settlementNumber: r.receiptNumber,
    partyId: r.customerId,
    partyName: r.customerName,
    legalEntityId: r.legalEntityId,
    accountingBookId: r.accountingBookId,
    accountingPeriodId: r.accountingPeriodId,
    settlementDate: r.receiptDate,
    transactionCurrencyCode: r.transactionCurrencyCode,
    transactionAmount: r.transactionAmount,
    appliedAmount: sumActiveAllocations(r.allocations),
    unappliedAmount: unappliedFor(r.statusCode, r.transactionAmount, r.allocations),
    paymentMethodCode: r.paymentMethodCode,
    bankOrCashAccountId: r.bankOrCashAccountId,
    referenceNumber: r.referenceNumber,
    statusCode: r.statusCode,
    status: r.status,
    allocations: r.allocations,
  }
}

export function apPaymentToSettlementRow(p: ApPaymentListRow): SettlementListRow {
  return {
    id: p.id,
    settlementNumber: p.paymentNumber,
    partyId: p.vendorId,
    partyName: p.vendorName,
    legalEntityId: p.legalEntityId,
    accountingBookId: p.accountingBookId,
    accountingPeriodId: p.accountingPeriodId,
    settlementDate: p.paymentDate,
    transactionCurrencyCode: p.transactionCurrencyCode,
    transactionAmount: p.transactionAmount,
    appliedAmount: sumActiveAllocations(p.allocations),
    unappliedAmount: unappliedFor(p.statusCode, p.transactionAmount, p.allocations),
    paymentMethodCode: p.paymentMethodCode,
    bankOrCashAccountId: p.bankOrCashAccountId,
    referenceNumber: p.referenceNumber,
    statusCode: p.statusCode,
    status: p.status,
    allocations: p.allocations,
  }
}

/**
 * The applied total of one settlement, exactly.
 *
 * ⚠️ `status === 'ACTIVE'` MIRRORS `fn_mfin_recompute_*_invoice_settlement`,
 *    which filters the same way. Stage 2C.1 gap 1 leaves settlement rows
 *    append-only for now, so today every row is ACTIVE — but the projection is
 *    already status-aware on both sides, which is what makes reversal additive
 *    rather than a rewrite.
 */
export function sumActiveAllocations(allocations: SettlementAllocationRow[]): string {
  let total = '0.0000'
  for (const a of allocations) {
    if (a.status !== 'ACTIVE') continue
    total = addDecimal(total, a.allocationAmount)
  }
  return total
}

// ── Exact money at the boundary ──────────────────────────────────────────────
//
// ⚠️ `compareDecimal` and `toDisplayNumber` are IMPORTED, not reimplemented.
//    Stage 2B wrote and tested them for exactly this problem, and a second copy
//    is a second set of boundary rules free to disagree with the first.

export { compareDecimal, toDisplayNumber }

/** The scale of every settlement money column: `numeric(19,4)`. */
export const SETTLEMENT_MONEY_SCALE = 4

export class SettlementAmountError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SettlementAmountError'
  }
}

/**
 * Validates a user-entered amount and returns it as an exact decimal string.
 *
 * ⚠️ THE VALUE IS NEVER PARSED. The shape is checked with a regular expression
 *    and the ORIGINAL TEXT is returned, because parsing is what loses digits:
 *    `Number('1000000000000.0001')` is `1000000000000.0001` today and
 *    `String(Number(...))` of a slightly larger one is not. The server casts the
 *    text to `numeric` once, losslessly.
 *
 * ⚠️ MORE THAN FOUR DECIMALS IS REFUSED, NOT ROUNDED. `fn_mfin_settlement_amount`
 *    refuses it server-side for the reason the message gives — rounding here
 *    would persist a figure the user did not type. Refusing in the browser too
 *    means they are told before the round trip, in the same words.
 *
 * ⚠️ `NaN` and exponent notation are refused. `'NaN'::numeric > 0` is TRUE in
 *    PostgreSQL, so a positivity check alone does not stop it; the server
 *    rejects it explicitly and so does this.
 */
export function settlementAmount(raw: string, field: string): string {
  const trimmed = (raw ?? '').trim()
  if (trimmed === '') {
    throw new SettlementAmountError(`${field} is required.`)
  }
  // Plain decimal only: optional sign, digits, optional fraction. No exponent,
  // no 'NaN', no 'Infinity' — all of which Number() would happily accept.
  const match = /^([+-]?)(\d+)(?:\.(\d*))?$|^([+-]?)\.(\d+)$/.exec(trimmed)
  if (!match) {
    throw new SettlementAmountError(`${field} must be a number.`)
  }
  const sign = match[1] ?? match[4] ?? ''
  const frac = match[3] ?? match[5] ?? ''
  if (frac.length > SETTLEMENT_MONEY_SCALE) {
    throw new SettlementAmountError(
      `${field} has more than ${SETTLEMENT_MONEY_SCALE} decimal places. `
      + 'Money is stored to four; rounding it here would save a figure you did not enter.',
    )
  }
  if (sign === '-') {
    throw new SettlementAmountError(`${field} must be greater than zero.`)
  }
  if (compareDecimal(trimmed, '0') <= 0) {
    throw new SettlementAmountError(`${field} must be greater than zero.`)
  }
  return trimmed
}

/** `true` when `a` is strictly greater than `b`, compared digit by digit. */
export function decimalGreaterThan(a: string, b: string): boolean {
  return compareDecimal(a, b) > 0
}

/**
 * `a - b`, exactly, for two non-negative four-decimal strings.
 *
 * ⚠️ Integer arithmetic on the scaled values, not `Number(a) - Number(b)`. This
 *    is used for "unallocated remaining" and for the eligible-amount ceiling,
 *    and a float subtraction of two four-decimal values can leave
 *    `0.30000000000000004` where the answer is `0.3`.
 *
 * Uses BigInt so a `numeric(19,4)` value at full width stays exact — a double
 * cannot hold 999,999,999,999,999.9999 at all.
 */
export function subtractDecimal(a: string, b: string): string {
  return fromScaled(toScaled(a) - toScaled(b))
}

/**
 * `a + b`, exactly, by the same integer arithmetic.
 *
 * ⚠️ Added by Stage 2C.4 for ONE job: summing a settlement's allocation rows
 *    into its applied total. `Number(a) + Number(b)` over four-decimal values is
 *    the float error this whole boundary exists to avoid — 0.10 + 0.20 is
 *    0.30000000000000004 — and an applied total that disagrees with the
 *    server's own recompute by a fraction of a cent is worse than no total,
 *    because it looks right.
 */
export function addDecimal(a: string, b: string): string {
  return fromScaled(toScaled(a) + toScaled(b))
}

/**
 * An exact decimal string as INTEGER CENTS, for the ported MFIN components.
 *
 * ⚠️ THIS IS A NARROWING, AND THE STRING REMAINS AUTHORITATIVE.
 *
 *    `ReconPayment.amountCents` is a `number` of cents because that is the
 *    ported product's type, not a choice Druthion gets to make — the payment
 *    grid, the recon state and the detail drawer are all cents arithmetic. But
 *    `numeric(19,4)` holds two more digits than a cent, so 10.0050 is 1000.5
 *    cents and cannot survive the trip. Every canonical row therefore carries
 *    its exact text alongside, exactly as Stage 2B did for invoice totals with
 *    `LedgerRecord.amountExact`, and nothing derives money from the cents value
 *    that a server ever sees again.
 *
 *    Sub-cent digits are rounded half away from zero, which is what a person
 *    reading a figure expects; truncating would show 10.0050 as 10.00 and make
 *    a rounding difference look like a missing payment.
 */
export function toIntegerCents(raw: string): number {
  const scaled = toScaled(raw)
  const neg = scaled < 0n
  const abs = neg ? -scaled : scaled
  const perCent = 10n ** BigInt(SETTLEMENT_MONEY_SCALE - 2)
  const cents = (abs + perCent / 2n) / perCent
  return Number(neg ? -cents : cents)
}

function fromScaled(scaled: bigint): string {
  const neg = scaled < 0n
  const digits = (neg ? -scaled : scaled).toString().padStart(SETTLEMENT_MONEY_SCALE + 1, '0')
  const int = digits.slice(0, digits.length - SETTLEMENT_MONEY_SCALE)
  const frac = digits.slice(digits.length - SETTLEMENT_MONEY_SCALE)
  return `${neg ? '-' : ''}${int}.${frac}`
}

/**
 * The smaller of two decimal strings, returned verbatim.
 *
 * Used for the one place the UI proposes an amount for the user: an allocation
 * can be at most the invoice's outstanding AND at most what the payment has
 * left, so the default is whichever binds first.
 */
export function minDecimal(a: string, b: string): string {
  return compareDecimal(a, b) <= 0 ? a : b
}

function toScaled(raw: string): bigint {
  const trimmed = (raw ?? '').trim()
  const match = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(trimmed)
  if (!match || ((match[2] ?? '') === '' && (match[3] ?? '') === '')) {
    throw new SettlementAmountError(`Not a number: ${raw}`)
  }
  const frac = (match[3] ?? '').slice(0, SETTLEMENT_MONEY_SCALE).padEnd(SETTLEMENT_MONEY_SCALE, '0')
  const value = BigInt(`${match[2] || '0'}${frac}`)
  return match[1] === '-' ? -value : value
}
