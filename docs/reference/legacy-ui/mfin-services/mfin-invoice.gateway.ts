/**
 * The real invoice write path: the Stage 2B RPC boundary.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ THIS IS THE ONLY WAY A CLIENT CAN WRITE AN INVOICE. THERE IS NO OTHER.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Migration 20260915090000 revoked direct INSERT and UPDATE on `ar_invoice`,
 * `ar_invoice_line`, `ap_invoice` and `ap_invoice_line` from `authenticated`.
 * A `.from('ar_invoice').insert(...)` now raises 42501 — loudly, which is the
 * point. Do not add one "just for a fix"; it cannot work, and the refusal is
 * the contract holding.
 *
 * Everything below goes through `fn_mfin_create_ar_invoice` /
 * `fn_mfin_create_ap_invoice`, which own — and this client therefore must NOT
 * send, compute, or second-guess:
 *
 *   · the invoice number            (AR: issued from `document_sequence`)
 *   · every line's `line_amount`    (server computes quantity × unit_price)
 *   · subtotal, tax, total, paid, outstanding
 *   · status_code / status          (a payload naming one is REFUSED, not ignored)
 *   · organization_id               (from `fn_caller_organization_id()`, never the body)
 *   · currency, exchange rate, audit stamps
 *
 * ⚠️ THE SERVER REFUSES UNKNOWN KEYS RATHER THAN IGNORING THEM.
 *    `fn_mfin_assert_payload_keys` raises on any field outside the allow-list.
 *    So the payload builders below construct their objects EXPLICITLY, key by
 *    key — never by spreading a form object. A spread is how an extra field
 *    arrives, and an extra field is a failed save, not a harmless extra.
 *
 * ⚠️ NUMBERS CROSS AS STRINGS, ON PURPOSE. See `numeric()` below — this is a
 *    measured decision, not a style preference.
 */

import { logSupabaseError } from '../../../lib/supabase-error'
import { dbFrom, dbRpc } from '../../../lib/db'


// ── Inputs: an exact mirror of the RPC allow-lists ───────────────────────────
//
// ⚠️ These interfaces are the allow-lists from migration 20260914100000, field
//    for field. If one gains a key the server does not accept, every save fails
//    with "contains field(s) this contract does not accept" — so treat them as
//    a copy of the SQL, not as a place to add convenience fields.

/** `fn_mfin_assert_payload_keys(p_header, array[...], 'The invoice header')`, AR. */
export interface ArInvoiceHeaderInput {
  legalEntityId: string
  /** ⚠️ A uuid. The prototype's `c:14` prefixed key is a different id space. */
  customerId: string
  accountingBookId: string
  /** Resolves the fiscal year the invoice number is issued from. */
  accountingPeriodId: string
  paymentTermId: string
  invoiceDate: string
  dueDate: string
  /** Optional. Omitted entirely unless set — the server derives it from the book. */
  transactionCurrencyCode?: string
  /** Optional, both or neither (YYYY-MM-DD): the dates the work covers. Needs migration 20261108110000. */
  servicePeriodStart?: string
  servicePeriodEnd?: string
  /**
   * Optional idempotency key (a uuid minted once per form). Since 20260930239000
   * a retry with the same key returns the first invoice instead of booking a
   * second one — a double click or a lost response cannot duplicate it.
   */
  requestId?: string
}

export interface ApInvoiceHeaderInput extends Omit<ArInvoiceHeaderInput, 'customerId'> {
  vendorId: string
  /** The vendor's own number. AP only — AR's number is server-issued. */
  vendorInvoiceNumber: string
  /** Only for the Other vendor: the one-time supplier the bill is really from (20261109110000). */
  oneTimeSupplierName?: string
}

/**
 * One line, as the server accepts it.
 *
 * ⚠️ NO `lineAmount`. The server computes `quantity * unit_price` and rounds by
 *    assignment to the column's own scale. Sending an amount would be a second
 *    opinion about the same number, and the server would refuse the key anyway.
 */
export interface InvoiceLinePayload {
  description: string
  /** Decimal string. `numeric(19,6)` server-side — six decimals, not four. */
  quantity: string
  /** Decimal string. `numeric(19,4)`. */
  unitPrice: string
  /** Decimal string. Entered, never derived — Stage 2B stores no tax rate FK. */
  taxAmount: string
  projectId: string
  /** AR lines only. */
  revenueAccountId?: string
  /** AP lines only. */
  expenseOrAssetAccountId?: string
}

/**
 * An error carrying what the database actually said.
 *
 * ⚠️ The server's messages are written to be read by a person — "Line 2 needs a
 *    quantity (a flat fee is quantity 1)", "the customer belongs to a different
 *    organization". Replacing them with "Could not create this invoice" throws
 *    away the only thing that tells the user what to change.
 */
export class InvoiceRpcError extends Error {
  readonly code: string | undefined
  readonly details: string | undefined
  constructor(message: string, code?: string, details?: string) {
    super(message)
    this.name = 'InvoiceRpcError'
    this.code = code
    this.details = details
  }
}

/**
 * ⚠️ NUMERIC VALUES CROSS AS STRINGS, AND THIS IS LOAD-BEARING.
 *
 * The RPC reads every amount with `->>'quantity'`, which extracts jsonb as TEXT
 * before casting to numeric. A JSON number and a JSON string are therefore
 * identical to the server — verified against PostgreSQL 16, both spellings of
 * `1.234567` arrive as `1.234567`.
 *
 * They are NOT identical on the way there. A JavaScript number is a double, and
 * `JSON.stringify(12345678901.123456)` yields `12345678901.123455` — measured.
 * The last digit is gone before the request leaves the browser, silently, and
 * `quantity` is `numeric(19,6)` precisely so six decimals are meaningful.
 *
 * So the form's own input string travels untouched: no `Number()`, no `toFixed`,
 * no rounding. The server parses it exactly once, into the right type.
 */
function numeric(raw: string, field: string): string {
  const trimmed = raw.trim()
  if (trimmed === '') throw new InvoiceRpcError(`${field} is required.`)
  // Validate the SHAPE without parsing the VALUE — parsing is what loses digits.
  if (!/^-?\d*\.?\d+$/.test(trimmed)) {
    throw new InvoiceRpcError(`${field} must be a number.`)
  }
  return trimmed
}

function required(value: string | null | undefined, field: string): string {
  const trimmed = (value ?? '').trim()
  if (trimmed === '') throw new InvoiceRpcError(`${field} is required.`)
  return trimmed
}

/** Builds an AR line payload explicitly. No spread — see the file header. Exported: the held-invoice edit sends the same line keys. */
export function arLine(line: InvoiceLinePayload, index: number): Record<string, string> {
  const n = index + 1
  return {
    description: required(line.description, `Line ${n} description`),
    quantity: numeric(line.quantity, `Line ${n} quantity`),
    unitPrice: numeric(line.unitPrice, `Line ${n} unit price`),
    taxAmount: numeric(line.taxAmount === '' ? '0' : line.taxAmount, `Line ${n} tax amount`),
    projectId: required(line.projectId, `Line ${n} project`),
    revenueAccountId: required(line.revenueAccountId, `Line ${n} revenue account`),
  }
}

function apLine(line: InvoiceLinePayload, index: number): Record<string, string> {
  const n = index + 1
  return {
    description: required(line.description, `Line ${n} description`),
    quantity: numeric(line.quantity, `Line ${n} quantity`),
    unitPrice: numeric(line.unitPrice, `Line ${n} unit price`),
    taxAmount: numeric(line.taxAmount === '' ? '0' : line.taxAmount, `Line ${n} tax amount`),
    projectId: required(line.projectId, `Line ${n} project`),
    expenseOrAssetAccountId: required(line.expenseOrAssetAccountId, `Line ${n} account`),
  }
}

/**
 * The server accepts only a uuid key (and refuses anything else rather than
 * guessing); `newRequestId`'s non-crypto fallback is not one, so it is simply
 * not sent — the create then behaves exactly as before 239000.
 */
export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
}

function arHeader(h: ArInvoiceHeaderInput): Record<string, string> {
  const header: Record<string, string> = {
    legalEntityId: required(h.legalEntityId, 'Legal entity'),
    customerId: required(h.customerId, 'Customer'),
    accountingBookId: required(h.accountingBookId, 'Accounting book'),
    accountingPeriodId: required(h.accountingPeriodId, 'Accounting period'),
    paymentTermId: required(h.paymentTermId, 'Payment term'),
    invoiceDate: required(h.invoiceDate, 'Invoice date'),
    dueDate: required(h.dueDate, 'Due date'),
  }
  // ⚠️ Added only when set. An explicit `undefined` would survive
  //    JSON.stringify as an absent key, but an explicit null would not — and
  //    the server refuses a currency that is not the book's functional one, so
  //    the safe default is to say nothing and let it derive.
  if (h.transactionCurrencyCode) header.transactionCurrencyCode = h.transactionCurrencyCode
  // Only when set: an older database refuses a header key it does not know.
  if (h.servicePeriodStart && h.servicePeriodEnd) { header.servicePeriodStart = h.servicePeriodStart; header.servicePeriodEnd = h.servicePeriodEnd }
  if (h.requestId && isUuid(h.requestId)) header.requestId = h.requestId
  return header
}

function apHeader(h: ApInvoiceHeaderInput): Record<string, string> {
  const header: Record<string, string> = {
    legalEntityId: required(h.legalEntityId, 'Legal entity'),
    vendorId: required(h.vendorId, 'Vendor'),
    accountingBookId: required(h.accountingBookId, 'Accounting book'),
    accountingPeriodId: required(h.accountingPeriodId, 'Accounting period'),
    paymentTermId: required(h.paymentTermId, 'Payment term'),
    vendorInvoiceNumber: required(h.vendorInvoiceNumber, 'Vendor invoice number'),
    invoiceDate: required(h.invoiceDate, 'Invoice date'),
    dueDate: required(h.dueDate, 'Due date'),
  }
  if (h.transactionCurrencyCode) header.transactionCurrencyCode = h.transactionCurrencyCode
  if (h.oneTimeSupplierName && h.oneTimeSupplierName.trim()) header.oneTimeSupplierName = h.oneTimeSupplierName.trim()
  if (h.requestId && isUuid(h.requestId)) header.requestId = h.requestId
  return header
}

/**
 * The unique constraints a person can actually do something about, said in the
 * form's own words.
 *
 * ⚠️ KEYED ON THE CONSTRAINT NAME BECAUSE THAT IS THE ONLY STABLE THING IN A
 *    23505. The message text around it is PostgreSQL's and varies by version;
 *    the constraint name is declared in the migration and changes only when
 *    somebody changes it deliberately. An unlisted constraint falls through to a
 *    generic sentence rather than a guess about which field is at fault.
 */
const DUPLICATE_MESSAGES: Record<string, string> = {
  // 'Vendor invoice number' is this field's label on the bill form — the words
  // the user is looking at while they read this.
  ap_invoice_entity_vendor_number_uq:
    'A bill with this vendor invoice number is already filed for this legal entity and vendor'
    + ' (for Other, this supplier). Nothing was saved.',
  // 20260930239000: the same rule ignoring case and surrounding spaces.
  ap_invoice_vendor_ref_norm_uq:
    'A bill with this vendor invoice number is already filed for this legal entity and vendor. '
    + 'Nothing was saved.',
}

/**
 * Turns a PostgREST error into something a person can act on.
 *
 * ⚠️ The server's own `message` is preserved verbatim and leads. Stage 2B wrote
 *    those sentences deliberately — they name the offending line, the actual
 *    outstanding figure, the organization that does not match. A generic
 *    "Could not create this invoice" discards all of it and leaves the user
 *    retrying the same thing.
 */
function toInvoiceError(operation: string, error: unknown): InvoiceRpcError {
  logSupabaseError(operation, error)
  const e = error as { message?: string; code?: string; details?: string; hint?: string }
  const message = e?.message?.trim()
  if (!message) {
    return new InvoiceRpcError(
      'The server refused the invoice but did not say why. Nothing was saved.',
      e?.code,
    )
  }
  /**
   * ⚠️ 23505 IS THE ONE PLACE THE SERVER'S OWN SENTENCE MUST NOT WIN.
   *
   *    The rule above exists because Stage 2B WROTE its refusals for a person to
   *    read. A unique index did not. What arrives here is
   *
   *        duplicate key value violates unique constraint
   *        "ap_invoice_entity_vendor_number_uq"
   *
   *    — a table's internal name, rendered straight into the user's modal, which
   *    is exactly what this repository forbids putting on screen. It also tells
   *    the user nothing about what to change, and the thing to change is on the
   *    form in front of them.
   *
   * ⚠️ NOTHING IS SWALLOWED. `logSupabaseError` above has already put the raw
   *    error, constraint name included, in the console where diagnosis happens.
   */
  if (e?.code === '23505') {
    const named = Object.entries(DUPLICATE_MESSAGES).find(([constraint]) => message.includes(constraint))
    return new InvoiceRpcError(
      named
        ? named[1]
        : 'This document duplicates one that already exists. Nothing was saved.',
      e.code,
      e.details,
    )
  }
  // 42501 arrives as a bare privilege error when the RPC itself is unreachable,
  // which means something is wrong with the deployment rather than the input.
  if (e?.code === '42501' && !message.includes('permission to create')) {
    return new InvoiceRpcError(
      `${message} — the invoice write path is not reachable for this session.`,
      e.code,
      e.details,
    )
  }
  return new InvoiceRpcError(message, e?.code, e?.details)
}

/**
 * An invoice as the database actually holds it.
 *
 * ⚠️ EVERY FIGURE HERE IS THE SERVER'S. None of it is computed in the browser,
 *    and none of it should be: the number was issued from `document_sequence`,
 *    the totals were summed from the STORED lines, the status was set to DRAFT
 *    by the contract. Reading them back is the only way the UI can show what
 *    was actually saved rather than what it hoped would be.
 *
 * Amounts arrive as STRINGS. PostgREST serialises `numeric` as a string
 * precisely so a four-decimal value does not become a double on the way out —
 * the same reason the write path sends strings. Formatting them for display is
 * the screen's job; parsing them into a float here would undo the care.
 */
export interface CanonicalInvoice {
  id: string
  /** AR: server-issued. AP: `internal_document_number`, also server-issued. */
  invoiceNumber: string
  invoiceDate: string | null
  dueDate: string | null
  subtotalTxnAmount: string
  taxTxnAmount: string
  totalTxnAmount: string
  outstandingTxnAmount: string
  transactionCurrencyCode: string | null
  /** 'DRAFT' on create — owned by Stage 2B, never written by this client. */
  statusCode: string | null
  lineCount: number
}

export interface MfinInvoiceGateway {
  /**
   * @returns the new invoice's uuid. The RPC returns that and nothing else.
   *
   * `options.held` (Sprint 7.5) calls `fn_mfin_create_ar_invoice_held` instead: the same arguments, the same checks and the
   * same requestId idempotency, but the invoice is saved outside the ledger and stays editable until its FIRST PAYMENT is recorded
   * (the server posts it inside that allocation and locks it; no screen posts an invoice). Only the builder's Save draft asks for
   * it, and only after the capability probe found the function. Every other caller (recurring generation, imports) never passes
   * it and posts at commit, as before.
   */
  createArInvoice(header: ArInvoiceHeaderInput, lines: InvoiceLinePayload[], options?: { held?: boolean }): Promise<string>
  /**
   * The number the server WOULD issue next (read-only, reserves nothing). `number` is null with a
   * `problem` in words when no usable numbering sequence exists. A prediction: another invoice saved
   * first takes it (MFIN v2 Sprint 2).
   */
  peekArInvoiceNumber(legalEntityId: string, accountingPeriodId: string): Promise<{ number: string | null; problem: string | null }>
  createApInvoice(header: ApInvoiceHeaderInput, lines: InvoiceLinePayload[]): Promise<string>
  /** The organization's Other (one-time supplier) vendor, created on first use from its own records. @returns its uuid. */
  ensureOtherVendor(legalEntityId: string): Promise<string>

  /**
   * Reads one invoice back from the canonical tables.
   *
   * ⚠️ Called AFTER a create, with the uuid the RPC returned — so the screen
   *    reports persisted state instead of echoing the form. It is also the only
   *    way the client learns the invoice number, which it never sent.
   */
  getArInvoice(id: string): Promise<CanonicalInvoice | null>
  getApInvoice(id: string): Promise<CanonicalInvoice | null>
}

// ⚠️ Explicit column lists, never `select('*')`. A star select would start
//    returning any column a later migration adds, including ones this app has
//    no business reading, and would hide a rename behind `undefined`.
const AR_INVOICE_COLUMNS =
  'id, invoice_number, invoice_date, due_date, subtotal_txn_amount, tax_txn_amount, ' +
  'total_txn_amount, outstanding_txn_amount, transaction_currency_code, status_code'
const AP_INVOICE_COLUMNS =
  'id, internal_document_number, invoice_date, due_date, subtotal_txn_amount, tax_txn_amount, ' +
  'total_txn_amount, outstanding_txn_amount, transaction_currency_code, status_code'

type InvoiceRow = Record<string, string | number | null>

function toCanonical(row: InvoiceRow, numberColumn: string, lineCount: number): CanonicalInvoice {
  const text = (v: string | number | null): string => (v === null ? '' : String(v))
  return {
    id: text(row.id),
    invoiceNumber: text(row[numberColumn]),
    invoiceDate: row.invoice_date === null ? null : text(row.invoice_date),
    dueDate: row.due_date === null ? null : text(row.due_date),
    subtotalTxnAmount: text(row.subtotal_txn_amount),
    taxTxnAmount: text(row.tax_txn_amount),
    totalTxnAmount: text(row.total_txn_amount),
    outstandingTxnAmount: text(row.outstanding_txn_amount),
    transactionCurrencyCode: row.transaction_currency_code === null ? null : text(row.transaction_currency_code),
    statusCode: row.status_code === null ? null : text(row.status_code),
    lineCount,
  }
}

/**
 * ⚠️ No `organizationId` parameter, unlike every other MFIN gateway.
 *
 *    The other gateways take one because they build `where organization_id = ?`
 *    filters. This one must not: the RPC calls `fn_caller_organization_id()`
 *    itself and its allow-list has no `organizationId` key, so passing a tenant
 *    would be refused. The tenant is the session's, decided server-side, and
 *    there is deliberately nowhere here to override it.
 */
export function createMfinInvoiceGateway(): MfinInvoiceGateway {
  return {
    async createArInvoice(header, lines, options) {
      if (lines.length === 0) {
        throw new InvoiceRpcError('An invoice needs at least one line.')
      }
      const { data, error } = await dbRpc(options?.held ? 'fn_mfin_create_ar_invoice_held' : 'fn_mfin_create_ar_invoice', {
        p_header: arHeader(header),
        p_lines: lines.map(arLine),
      })
      if (error) throw toInvoiceError('createArInvoice', error)
      return data as string
    },

    async peekArInvoiceNumber(legalEntityId, accountingPeriodId) {
      const { data, error } = await dbRpc('fn_mfin_peek_ar_invoice_number', {
        p_legal_entity_id: legalEntityId,
        p_accounting_period_id: accountingPeriodId,
      })
      if (error) throw toInvoiceError('peekArInvoiceNumber', error)
      const r = (data ?? {}) as { number?: unknown; problem?: unknown }
      return {
        number: typeof r.number === 'string' && r.number ? r.number : null,
        problem: typeof r.problem === 'string' && r.problem ? r.problem : null,
      }
    },

    async ensureOtherVendor(legalEntityId) {
      const { data, error } = await dbRpc('fn_mfin_ensure_other_vendor', { p_payload: { legalEntityId: required(legalEntityId, 'Legal entity') } })
      if (error) throw toInvoiceError('ensureOtherVendor', error)
      if (typeof data !== 'string' || data === '') throw new InvoiceRpcError('The Other vendor could not be prepared. Nothing was saved.')
      return data
    },

    async createApInvoice(header, lines) {
      if (lines.length === 0) {
        throw new InvoiceRpcError('An invoice needs at least one line.')
      }
      const { data, error } = await dbRpc('fn_mfin_create_ap_invoice', {
        p_header: apHeader(header),
        p_lines: lines.map(apLine),
      })
      if (error) throw toInvoiceError('createApInvoice', error)
      return data as string
    },

    async getArInvoice(id) {
      return readInvoice('getArInvoice', 'ar_invoice', AR_INVOICE_COLUMNS, 'invoice_number',
        'ar_invoice_line', 'ar_invoice_id', id)
    },

    async getApInvoice(id) {
      return readInvoice('getApInvoice', 'ap_invoice', AP_INVOICE_COLUMNS, 'internal_document_number',
        'ap_invoice_line', 'ap_invoice_id', id)
    },
  }
}

async function readInvoice(
  operation: string,
  table: string,
  columns: string,
  numberColumn: string,
  lineTable: string,
  lineFk: string,
  id: string,
): Promise<CanonicalInvoice | null> {
  const { data, error } = await dbFrom(table).select(columns).eq('id', id).maybeSingle()
  if (error) throw toInvoiceError(operation, error)
  if (!data) return null

  // ⚠️ A separate count, not a join. `ar_invoice_line` is RLS-gated through its
  //    own policy, so a caller who can read the header can read its lines --
  //    but the count is what proves the lines actually landed, and a header
  //    with zero lines would mean the transaction did not do what it claims.
  const { count, error: lineError } = await dbFrom(lineTable).select('id', { count: 'exact', head: true }).eq(lineFk, id)
  if (lineError) throw toInvoiceError(operation, lineError)

  return toCanonical(data as unknown as InvoiceRow, numberColumn, count ?? 0)
}

/** The shared instance. Stateless, so there is nothing to build per render. */
export const mfinInvoiceGateway: MfinInvoiceGateway = createMfinInvoiceGateway()
