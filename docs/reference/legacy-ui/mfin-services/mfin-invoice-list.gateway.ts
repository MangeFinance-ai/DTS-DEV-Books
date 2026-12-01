/**
 * The canonical invoice READ path — the other half of the Stage 2B wiring.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ WHAT THIS REPLACES, AND WHY THAT MATTERS
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * `mfin-invoice.gateway.ts` made invoice CREATION real. The lists, KPIs, charts
 * and filters kept reading `prototypeFinanceGateway`'s in-memory arrays, so an
 * invoice the server had genuinely persisted did not appear anywhere, and a row
 * pushed into the prototype by a test appeared as though it were a receivable.
 * This file is the read that closes that gap: `ar_invoice` and `ap_invoice`, as
 * the database holds them, through the signed-in user's own session.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ NOTHING HERE IS A SERVER-OWNED READ MODEL, BECAUSE THERE IS NOT ONE.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The preferred shape for this would be a canonical view or a `returns table`
 * RPC that already speaks the list's vocabulary. There is none: every migration
 * in `supabase/migrations/` was searched and the schema contains no `create
 * view` at all, and the only three set-returning functions are
 * `fn_organization_applications`, the impersonation privilege matrix and
 * `fn_current_user_role_codes` — none of them invoice-related.
 *
 * So this file reads the BASE TABLES with explicit column lists and derives the
 * two things a view would otherwise own:
 *
 *   1. the DISPLAY STATUS (see `deriveCanonicalStatus`) — the database stores
 *      `status_code = 'DRAFT'` and a lifecycle `status = 'ACTIVE'`, and neither
 *      answers "is this overdue". That question is answered here, in TypeScript,
 *      and that is a KNOWN GAP rather than a design: it belongs in a view.
 *   2. the party NAME, joined in a second bounded read rather than an embedded
 *      resource, so no foreign-key constraint name has to be guessed.
 *
 * ⚠️ NO TOTAL, PAID OR OUTSTANDING FIGURE IS COMPUTED HERE. Every one of them is
 *    read from the column the Stage 2B contract wrote, as the string PostgREST
 *    serialised it as. See `toDisplayNumber` for the one place a number is made
 *    out of one of those strings, and what it refuses to do quietly.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ TENANT SCOPING IS THE DATABASE'S JOB ON READ.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Not one query below filters by `organization_id`. Stage 2A's SELECT policies
 * evaluate `fn_has_interface_privilege_in_org(organization_id, …)` per row, so
 * the session already sees exactly the organizations it is granted in. A
 * client-side `.eq('organization_id', …)` would add no security whatsoever — it
 * would only narrow an already-correct answer and become a second, weaker copy
 * of a rule the database owns. `mfin-master-data.gateway.ts` states the same
 * rule and this file follows it deliberately.
 *
 * What the client DOES do with `organization_id` is carry it: every record's
 * `entityId` is derived from the row's OWN tenant, so a user granted in two
 * organizations sees two entities in the filter rather than one mislabelled one.
 */

import { logSupabaseError } from '../../../lib/supabase-error'
import { isPastDue } from '../vendor/lib/today'
import { postingHoldAvailable, resetKnownPostingHold } from './mfin-capabilities'
import { HELD_LABEL, isHeld } from './mfin-held-status'
import type { Entity, LedgerRecord, PartyDetail, StatusKey } from '../vendor/data/ledger'
import type { OrganizationSummary } from '../vendor/services/finance/snapshot'
import { dbFrom } from '../../../lib/db'


/**
 * An error from a canonical list read.
 *
 * ⚠️ A failed read is NOT an empty list, and this class is how that distinction
 *    survives the trip to the screen. Coalescing an error to `[]` tells the user
 *    "you have no invoices" when the truth is "the read did not come back".
 */
export class InvoiceReadError extends Error {
  readonly code: string | undefined
  constructor(message: string, code?: string) {
    super(message)
    this.name = 'InvoiceReadError'
    this.code = code
  }
}

function toReadError(operation: string, error: unknown): InvoiceReadError {
  logSupabaseError(operation, error)
  const e = error as { message?: string; code?: string }
  const message = e?.message?.trim()
  return new InvoiceReadError(
    message || 'The invoice list could not be read, and the server did not say why.',
    e?.code,
  )
}

// ── Exact decimal handling ───────────────────────────────────────────────────
//
// ⚠️ EVERY MONETARY VALUE ARRIVES AS A STRING AND STAYS ONE.
//
//    PostgREST serialises `numeric` as a JSON string precisely so a
//    `numeric(19,4)` value does not become a double on the way out. The write
//    path sends strings for the mirror-image reason (see mfin-invoice.gateway).
//    Parsing one into a float the moment it arrives would throw away the care
//    taken at both ends, so the canonical row below keeps the server's own text
//    and the comparisons that decide a status are done on that text.

interface Decimal { neg: boolean; int: string; frac: string }

/** Parses a plain decimal string. Rejects exponent notation — see `toDisplayNumber`. */
function parseDecimal(raw: string): Decimal | null {
  const trimmed = raw.trim()
  const match = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(trimmed)
  if (!match) return null
  // "", ".", "+" carry no digits at all and are not numbers, however they parse.
  if ((match[2] ?? '') === '' && (match[3] ?? '') === '') return null
  const int = (match[2] ?? '').replace(/^0+(?=\d)/, '') || '0'
  const frac = (match[3] ?? '').replace(/0+$/, '')
  return { neg: match[1] === '-', int, frac }
}

/**
 * Compares two decimal strings EXACTLY: -1, 0 or 1.
 *
 * ⚠️ Not `Number(a) - Number(b)`. The one comparison that decides whether an
 *    invoice reads "Paid" or "Partially paid" is `outstanding < total`, and at
 *    four decimal places a float comparison can get the boundary wrong in either
 *    direction. Comparing the digits the server sent cannot.
 */
export function compareDecimal(a: string, b: string): number {
  const x = parseDecimal(a)
  const y = parseDecimal(b)
  if (!x || !y) {
    throw new InvoiceReadError(`The server returned a value that is not a number: ${!x ? a : b}`)
  }
  const xZero = x.int === '0' && x.frac === ''
  const yZero = y.int === '0' && y.frac === ''
  if (xZero && yZero) return 0
  if (x.neg !== y.neg) return x.neg ? -1 : 1
  const sign = x.neg ? -1 : 1
  if (x.int.length !== y.int.length) return x.int.length > y.int.length ? sign : -sign
  if (x.int !== y.int) return x.int > y.int ? sign : -sign
  const width = Math.max(x.frac.length, y.frac.length)
  const xf = x.frac.padEnd(width, '0')
  const yf = y.frac.padEnd(width, '0')
  if (xf === yf) return 0
  return xf > yf ? sign : -sign
}

/**
 * The ONE place a server decimal becomes a JavaScript number, and it says so
 * when that is lossy.
 *
 * ⚠️ `LedgerRecord.amount` is `number` because MFIN's charts, KPI strip, ageing
 *    buckets and donut are float arithmetic over it. That type is the ported
 *    product's, not a choice made here, so a number has to be produced — but the
 *    conversion is a DISPLAY step over a value the server already decided, never
 *    a recomputation of it, and the exact text travels alongside on the record.
 *
 * ⚠️ The round trip is checked rather than assumed. `numeric(19,4)` reaches
 *    999,999,999,999,999.9999, which a double cannot hold: `Number()` would
 *    round it and nothing on screen would say so. When the digits do not survive
 *    the trip this returns the number anyway — the chart still has to draw — and
 *    flags it, so a caller and a test can both see that the exact value lives
 *    only in the string.
 */
export function toDisplayNumber(text: string): { value: number; exact: boolean } {
  const value = Number(text)
  if (!Number.isFinite(value)) {
    throw new InvoiceReadError(`The server returned a value that is not a number: ${text}`)
  }
  const roundTripped = String(value)
  // Exponent notation cannot be compared digit for digit, and a value that
  // reaches it is far outside anything a double holds exactly anyway.
  if (/[eE]/.test(roundTripped)) return { value, exact: false }
  return { value, exact: compareDecimal(roundTripped, text) === 0 }
}

// ── The canonical row ────────────────────────────────────────────────────────

/**
 * One invoice, as the database holds it.
 *
 * ⚠️ Amounts are the SERVER'S STRINGS, untouched. `totalAmountText` is what the
 *    column contains; `totalAmount` is that same value converted for the charts,
 *    with `amountsExact` recording whether the conversion was lossless.
 */
export interface CanonicalInvoiceRow {
  id: string
  organizationId: number
  direction: 'in' | 'out'
  /** AR: the server-issued `invoice_number`. AP: the vendor's own number. */
  reference: string
  /**
   * AP only: `internal_document_number`, issued by the server alongside the
   * vendor's number. Null on AR, where `reference` already IS the issued number.
   */
  internalDocumentNumber: string | null
  partyId: string
  partyName: string
  invoiceDate: string
  dueDate: string
  totalAmountText: string
  paidAmountText: string
  outstandingAmountText: string
  totalAmount: number
  outstandingAmount: number
  amountsExact: boolean
  currencyCode: string | null
  /**
   * The book's `functional_currency_code` (MFIN-003): what a SUM of rows is
   * written in. `currencyCode` above is what this row's own amounts are in.
   */
  functionalCurrencyCode: string | null
  /** The stored `status_code` — 'DRAFT' today. NOT the rendered status. */
  statusCode: string
  status: StatusKey
  /**
   * Sprint 7.5: a customer invoice saved as a draft that is NOT in the ledger yet (`posting_hold` and DRAFT). Absent or false
   * everywhere else, including on a database without the column. A voided held invoice is VOID, not held.
   */
  held?: boolean
}

/**
 * The display status, from the server's own figures.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ THIS IS FINANCIAL SEMANTICS LIVING IN TYPESCRIPT, AND IT SHOULD NOT BE.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The rules are `mfin-finance.adapter.ts`'s `deriveStatus`, which is MFIN's own,
 * and they are duplicated here for ONE reason: that function takes floats, and
 * the `balance < total` test is exactly the comparison that must not be done in
 * floating point. `mfin-invoice-list.gateway.test.ts` asserts the two agree
 * across a table of cases, so the duplication cannot drift silently.
 *
 * The right home for this is a database view that returns the status alongside
 * the row, so the server owns "overdue" the same way it already owns the total.
 * Until that view exists, this is where it lives and this comment is the record
 * of that debt.
 *
 * ⚠️ `isPastDue` is MFIN's, unchanged, so "late" means here what it means
 *    everywhere else in the workspace — including its local-midnight parsing.
 */
export function deriveCanonicalStatus(
  outstandingText: string,
  totalText: string,
  dueDate: string,
  statusCode: string,
): StatusKey {
  // ⚠️ SETTLEMENT OUTRANKS THE STORED CODE, AND THIS ORDER IS THE FIX.
  //
  //    `status_code` is written 'DRAFT' at creation and NOTHING EVER MOVES IT.
  //    `fn_mfin_recompute_ar_invoice_settlement` says so in its own header:
  //    "does NOT touch status_code. Reaching zero outstanding is not a status
  //    transition." So a `statusCode === 'DRAFT'` test placed FIRST shadowed
  //    every payment ever recorded — a fully settled invoice rendered as Draft
  //    forever, and the Money In list could never show a paid invoice at all.
  //
  //    Measured against the settlement harness: allocate the full balance and
  //    the row still read 'draft'.
  //
  // ⚠️ THIS INVENTS NO STATUS AND WRITES NOTHING. It reorders three existing
  //    branches over amounts the settlement RPCs already maintain. 'DRAFT' still
  //    wins whenever nothing has been paid, which is what it means.
  // ⚠️ VOID OUTRANKS EVERYTHING. A voided invoice has zero outstanding (the
  //    server keeps it there), so without this branch it would read "Paid" — a
  //    receivable that was cancelled presented as money collected. 'cancelled'
  //    is MFIN's own status for it; nothing new is invented.
  if (statusCode === 'VOID') return 'cancelled'
  if (compareDecimal(outstandingText, '0') <= 0) return 'paid'
  if (compareDecimal(outstandingText, totalText) < 0) return 'partially_paid'
  if (statusCode === 'DRAFT') return 'draft'
  // Only the SIGN of the balance matters to `isPastDue`, and it is positive here.
  if (isPastDue(dueDate, 1)) return 'overdue'
  return 'outstanding'
}

// ── Column lists ─────────────────────────────────────────────────────────────
//
// ⚠️ Explicit, never `select('*')`. PostgREST rejects the WHOLE query for one
//    unknown column, so every name here is one the Stage 2B migration writes.
//    A star select would instead start shipping whatever a later migration adds.

const AR_LIST_COLUMNS =
  'id, organization_id, invoice_number, customer_id, invoice_date, due_date, ' +
  'total_txn_amount, paid_txn_amount, outstanding_txn_amount, ' +
  'transaction_currency_code, functional_currency_code, status_code'

const AP_LIST_COLUMNS =
  'id, organization_id, vendor_invoice_number, internal_document_number, vendor_id, ' +
  'invoice_date, due_date, total_txn_amount, paid_txn_amount, outstanding_txn_amount, ' +
  'transaction_currency_code, functional_currency_code, status_code'

const CUSTOMER_LIST_COLUMNS = 'id, organization_id, customer_code, customer_name, status'
const VENDOR_LIST_COLUMNS = 'id, organization_id, vendor_code, vendor_name, status'

type Row = Record<string, string | number | null>

function text(value: string | number | null): string {
  return value === null || value === undefined ? '' : String(value)
}

/**
 * ⚠️ A missing amount becomes '0', not `NaN` and not an empty string. The Stage
 *    2B contract declares all three columns NOT NULL and writes them on every
 *    path, so a null here means the schema moved — but a list that throws is
 *    worse than one that reports zero and keeps the error surface for reads that
 *    genuinely failed.
 */
function amount(value: string | number | null): string {
  const raw = text(value)
  return raw === '' ? '0' : raw
}

// ── Reads ────────────────────────────────────────────────────────────────────

async function readParties(
  kind: 'customer' | 'vendor',
  columns: string,
  codeColumn: string,
  nameColumn: string,
): Promise<{ byId: Map<string, string>; details: PartyDetail[] }> {
  const { data, error } = await dbFrom(kind).select(columns).order(nameColumn, { ascending: true })
  if (error) throw toReadError(`list${kind}`, error)

  const byId = new Map<string, string>()
  const details: PartyDetail[] = []
  for (const raw of (data ?? []) as unknown as Row[]) {
    const id = text(raw.id)
    const code = text(raw[codeColumn])
    const name = text(raw[nameColumn])
    // ⚠️ Never the uuid (issues #37/#38): a row with neither code nor name reads as unnamed.
    const label = code && name ? `${code} — ${name}` : name || code || 'Unnamed party'
    byId.set(id, label)
    // ⚠️ Inactive parties are still NAMED. An invoice raised against a customer
    //    who has since been deactivated must not render as a blank party — the
    //    invoice is still owed. Only the FILTER list below drops them.
    if (text(raw.status) === 'ACTIVE') {
      details.push({ id, name: label, portalStatus: '' })
    }
  }
  return { byId, details }
}

/**
 * The organizations this session can see, for the entity registry.
 *
 * ⚠️ Read from the database, not from the prototype adapter. The entity names
 *    used to arrive by side effect: `useMfinFinance()` pushed `useAuth()`'s
 *    organizations into the in-memory gateway and `loadSnapshot` handed them to
 *    `setLedgerEntities`. That made the ENTITY FILTER of a canonical list depend
 *    on a prototype hook being mounted by whichever tab happened to be open —
 *    and the whole point of this stage is that the invoice tabs stop mounting it.
 */
async function readOrganizations(): Promise<OrganizationSummary[]> {
  const { data, error } = await dbFrom('organization')
    .select('organization_id, organization_name')
    .order('organization_name', { ascending: true })
  if (error) throw toReadError('listOrganizations', error)
  return ((data ?? []) as unknown as Row[]).map((row) => ({
    organizationId: Number(row.organization_id),
    // Druthion's organization record carries no short code, and blank is the
    // truthful value — inventing "ORG-001" is how a fabricated one got here once.
    code: '',
    name: text(row.organization_name),
  }))
}

function toCanonicalRow(
  raw: Row,
  direction: 'in' | 'out',
  referenceColumn: string,
  partyColumn: string,
  partyNames: Map<string, string>,
): CanonicalInvoiceRow {
  const totalAmountText = amount(raw.total_txn_amount)
  const outstandingAmountText = amount(raw.outstanding_txn_amount)
  const statusCode = text(raw.status_code)
  const dueDate = text(raw.due_date)
  const total = toDisplayNumber(totalAmountText)
  const outstanding = toDisplayNumber(outstandingAmountText)
  const partyId = text(raw[partyColumn])

  return {
    id: text(raw.id),
    organizationId: Number(raw.organization_id),
    direction,
    reference: text(raw[referenceColumn]) || text(raw.internal_document_number) || text(raw.id),
    internalDocumentNumber: direction === 'out' ? text(raw.internal_document_number) || null : null,
    partyId,
    // ⚠️ The id, never 'Unknown'. A name this read could not resolve is a party
    //    the session cannot see, and showing its id is a fact; showing a word is
    //    a guess that looks like data.
    partyName: partyNames.get(partyId) ?? partyId,
    invoiceDate: text(raw.invoice_date),
    dueDate,
    totalAmountText,
    paidAmountText: amount(raw.paid_txn_amount),
    outstandingAmountText,
    totalAmount: total.value,
    outstandingAmount: outstanding.value,
    amountsExact: total.exact && outstanding.exact,
    currencyCode: raw.transaction_currency_code === null ? null : text(raw.transaction_currency_code),
    functionalCurrencyCode: raw.functional_currency_code == null ? null : text(raw.functional_currency_code),
    statusCode,
    status: deriveCanonicalStatus(outstandingAmountText, totalAmountText, dueDate, statusCode),
    ...(direction === 'in' && isHeld(statusCode, (raw as Record<string, unknown>).posting_hold === true) ? { held: true } : {}),
  }
}

/**
 * Turns a canonical row into the record the ported analytics speak.
 *
 * ⚠️ `entityId` is `org:<the row's own organization_id>`. `buildLedger` in the
 *    prototype adapter uses the same spelling and `ENTITIES` is keyed by it, so
 *    the entity filter, the CSV column, the group-by and the drawer all keep
 *    working on canonical rows with no component change.
 *
 * ⚠️ `amountText` / `amountOutstandingText` carry the server's exact digits past
 *    the float conversion, so the CSV export writes what the database holds.
 */
export function toLedgerRecord(row: CanonicalInvoiceRow): LedgerRecord {
  return {
    id: row.id,
    reference: row.reference,
    direction: row.direction,
    kind: 'invoice',
    entityId: `org:${row.organizationId}`,
    partyId: row.partyId,
    partyName: row.partyName,
    issueDate: row.invoiceDate,
    dueDate: row.dueDate,
    // ⚠️ A VOID invoice contributes NOTHING to the KPI strip, trend or donut.
    //    `computeKpis` counts `amount − amountOutstanding` as settled, so the face
    //    value of a cancelled invoice would otherwise be reported as money
    //    collected. The exact face value still travels in `amountText` (CSV), and
    //    the detail drawer shows the document as issued.
    amount: row.statusCode === 'VOID' ? 0 : row.totalAmount,
    amountOutstanding: row.outstandingAmount,
    amountText: row.totalAmountText,
    amountOutstandingText: row.outstandingAmountText,
    // MFIN-003: a row shows its own document currency; a sum shows the book's.
    currency: row.currencyCode,
    functionalCurrency: row.functionalCurrencyCode,
    status: row.status,
    // The prototype used the party's own category. The canonical party tables
    // carry none, and 'Invoice' is what `buildLedger` falls back to for the same
    // reason — it is the kind, stated, rather than a classification invented here.
    category: 'Invoice',
    // ⚠️ Sprint 7.5: a held invoice says so under its number. The grid already prints `businessPurpose` there and the search matches
    //    it, so no ported file changes; its status chip stays "Draft". The amounts are left as they are (a draft's value is worth
    //    seeing); the label is what tells a reader it is not a receivable in the ledger yet.
    ...(row.held ? { businessPurpose: HELD_LABEL } : {}),
  }
}

/**
 * ⚠️ `posting_hold` (migration 20261109101000) IS READ ONLY WHEN THE CAPABILITY PROBE SAYS THE COLUMN EXISTS. This read runs outside
 *    React (the ported snapshot calls it), so it asks the probe's shared answer (`postingHoldAvailable`) instead of the hook. On a
 *    database without migration A the list therefore makes ONE request, the one it always made, and never a failing one; a probe that
 *    cannot be answered also reads without the column. Any error on the read itself is a failed read and throws.
 */
/** Forgets what the list learned about the column. Tests only. */
export const resetHoldColumnMemo = resetKnownPostingHold

export async function listArInvoices(partyNames: Map<string, string>): Promise<CanonicalInvoiceRow[]> {
  const withHold = await postingHoldAvailable()
  const { data, error } = await dbFrom('ar_invoice').select(withHold ? `${AR_LIST_COLUMNS}, posting_hold` : AR_LIST_COLUMNS)
    .order('invoice_date', { ascending: false })
  if (error) throw toReadError('listArInvoices', error)
  return ((data ?? []) as unknown as Row[])
    .map((raw) => toCanonicalRow(raw, 'in', 'invoice_number', 'customer_id', partyNames))
}

export async function listApInvoices(partyNames: Map<string, string>): Promise<CanonicalInvoiceRow[]> {
  const { data, error } = await dbFrom('ap_invoice').select(AP_LIST_COLUMNS)
    .order('invoice_date', { ascending: false })
  if (error) throw toReadError('listApInvoices', error)
  return ((data ?? []) as unknown as Row[])
    .map((raw) => toCanonicalRow(raw, 'out', 'vendor_invoice_number', 'vendor_id', partyNames))
}

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ THIS READ IS UNPAGINATED, AND POSTGREST HAS ITS OWN CEILING.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The ported grid pages CLIENT-SIDE over `records`, and its filters, KPI strip,
 * donut, trend and CSV export all derive from that same in-memory population —
 * so handing it a page rather than the set would silently change what every one
 * of them measures. Reading the set is therefore the correct shape for the
 * screen as it exists.
 *
 * It is also a known limit rather than a design that scales. Supabase enforces a
 * `max-rows` ceiling (1000 by default) and returns the first N rows WITHOUT an
 * error, so a tenant past it would see a KPI total quietly computed over part of
 * its ledger. Nothing here can detect that from the response alone.
 *
 * The fix is the same one this file's header already names: a server-owned read
 * surface that returns the aggregates alongside a page, so the figures stop
 * being a function of how many rows the client happened to receive. Recorded
 * here so it is a decision with a limit attached rather than an oversight.
 */
export interface CanonicalInvoiceLedger {
  records: LedgerRecord[]
  rows: CanonicalInvoiceRow[]
  parties: { in: PartyDetail[]; out: PartyDetail[] }
  organizations: OrganizationSummary[]
  entities: Entity[]
}

/**
 * Everything the invoice half of the workspace needs, in one read.
 *
 * ⚠️ The party reads come FIRST and their result is threaded into both invoice
 *    reads, so a name is resolved once for every row that references it rather
 *    than per row. Five reads total, all RLS-gated, none of them tenant-filtered
 *    in the client.
 */
export async function loadCanonicalInvoiceLedger(): Promise<CanonicalInvoiceLedger> {
  const [customers, vendors, organizations] = await Promise.all([
    readParties('customer', CUSTOMER_LIST_COLUMNS, 'customer_code', 'customer_name'),
    readParties('vendor', VENDOR_LIST_COLUMNS, 'vendor_code', 'vendor_name'),
    readOrganizations(),
  ])

  const [ar, ap] = await Promise.all([
    listArInvoices(customers.byId),
    listApInvoices(vendors.byId),
  ])

  const rows = [...ar, ...ap]
  return {
    rows,
    records: rows.map(toLedgerRecord),
    parties: { in: customers.details, out: vendors.details },
    organizations,
    entities: organizations.map((o) => ({
      id: `org:${o.organizationId}`,
      name: o.name,
      shortName: o.name,
      country: '',
    })),
  }
}
