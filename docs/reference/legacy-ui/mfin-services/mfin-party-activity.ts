import { dbFrom } from '../../../lib/db'
import { isHeld } from './mfin-held-status'

/**
 * What a customer or a vendor has done, for the Customer 360 / Vendor page (MFIN v2 Sprint 7): their
 * invoices or bills and their receipts or payments. Four READS over existing tables, filtered by the
 * party's id. Nothing is computed here and nothing is written.
 *
 * ⚠️ ROW-LEVEL SECURITY DECIDES WHICH ROWS COME BACK. The filter is the party's id; the organization
 *    comes from the caller's own session. A refused read THROWS (the page shows an error with Retry),
 *    never an empty list that reads as "no invoices".
 * ⚠️ AMOUNTS STAY STRINGS, as stored (numeric columns arrive as decimal text). The page formats them in
 *    the row's own currency; no float arithmetic.
 */
export interface PartyDocument {
  id: string
  /** The number a person quotes: the invoice / bill / receipt / payment number. */
  number: string
  date: string
  dueDate: string | null
  total: string
  outstanding: string | null
  currency: string | null
  statusCode: string
  /** Sprint 7.5: a HELD customer invoice (saved as a draft, not in the ledger). Set only when `posting_hold` was read; see `isHeld`. */
  held?: boolean
}

/**
 * ⚠️ PAGED, WITH AN EXACT COUNT (G34). The API returns at most a fixed number of rows per request and
 *    cuts silently beyond it. Each read asks for one page by range and for the table's own exact count
 *    of this party's rows, so the screen can say "Showing N of M" and offer more. No total is ever
 *    worked out from the rows that came back.
 */
export const PARTY_PAGE_SIZE = 50
export interface PartyPage { rows: PartyDocument[]; total: number }

type Row = Record<string, unknown>
const text = (v: unknown): string => (v === null || v === undefined ? '' : String(v))

async function read(table: string, columns: string, partyColumn: string, partyId: string, dateColumn: string, offset: number): Promise<{ rows: Row[]; total: number }> {
  // `id` breaks ties so a row never repeats or vanishes between two pages.
  const { data, error, count } = await dbFrom(table).select(columns, { count: 'exact' }).eq(partyColumn, partyId)
    .order(dateColumn, { ascending: false }).order('id', { ascending: false }).range(offset, offset + PARTY_PAGE_SIZE - 1)
  if (error) throw new Error(error.message || `The ${table} list could not be read.`)
  const rows = (data ?? []) as unknown as Row[]
  // No count from the server is a refusal to say how many there are: never invent one from this page.
  if (typeof count !== 'number') throw new Error(`The ${table} list could not be counted.`)
  return { rows, total: count }
}

/**
 * ⚠️ `options.withHold` (Sprint 7.5) adds `posting_hold` to the read, and the screen passes it ONLY when the capability probe found that column
 *    (PostgREST rejects the whole query for one unknown column). Without it the read is exactly what it was.
 */
export async function listCustomerInvoices(customerId: string, offset = 0, options: { withHold?: boolean } = {}): Promise<PartyPage> {
  const { rows, total } = await read('ar_invoice',
    'id, invoice_number, invoice_date, due_date, total_txn_amount, outstanding_txn_amount, transaction_currency_code, status_code'
      + (options.withHold ? ', posting_hold' : ''),
    'customer_id', customerId, 'invoice_date', offset)
  return { total, rows: rows.map((r) => ({
    id: text(r.id), number: text(r.invoice_number), date: text(r.invoice_date), dueDate: text(r.due_date) || null,
    total: text(r.total_txn_amount), outstanding: text(r.outstanding_txn_amount) || null,
    currency: text(r.transaction_currency_code) || null, statusCode: text(r.status_code),
    ...(isHeld(text(r.status_code), r.posting_hold === true) ? { held: true } : {}),
  })) }
}

export async function listVendorBills(vendorId: string, offset = 0): Promise<PartyPage> {
  const { rows, total } = await read('ap_invoice',
    'id, vendor_invoice_number, internal_document_number, invoice_date, due_date, total_txn_amount, outstanding_txn_amount, transaction_currency_code, status_code',
    'vendor_id', vendorId, 'invoice_date', offset)
  return { total, rows: rows.map((r) => ({
    id: text(r.id), number: text(r.vendor_invoice_number) || text(r.internal_document_number), date: text(r.invoice_date),
    dueDate: text(r.due_date) || null, total: text(r.total_txn_amount), outstanding: text(r.outstanding_txn_amount) || null,
    currency: text(r.transaction_currency_code) || null, statusCode: text(r.status_code),
  })) }
}

export async function listCustomerReceipts(customerId: string, offset = 0): Promise<PartyPage> {
  const { rows, total } = await read('receipt', 'id, receipt_number, receipt_date, transaction_amount, transaction_currency_code, status_code',
    'customer_id', customerId, 'receipt_date', offset)
  return { total, rows: rows.map((r) => ({
    id: text(r.id), number: text(r.receipt_number), date: text(r.receipt_date), dueDate: null, total: text(r.transaction_amount),
    outstanding: null, currency: text(r.transaction_currency_code) || null, statusCode: text(r.status_code),
  })) }
}

export async function listVendorPayments(vendorId: string, offset = 0): Promise<PartyPage> {
  const { rows, total } = await read('payment', 'id, payment_number, payment_date, transaction_amount, transaction_currency_code, status_code',
    'vendor_id', vendorId, 'payment_date', offset)
  return { total, rows: rows.map((r) => ({
    id: text(r.id), number: text(r.payment_number), date: text(r.payment_date), dueDate: null, total: text(r.transaction_amount),
    outstanding: null, currency: text(r.transaction_currency_code) || null, statusCode: text(r.status_code),
  })) }
}
