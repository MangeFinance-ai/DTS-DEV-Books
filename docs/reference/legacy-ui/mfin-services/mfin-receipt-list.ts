import { mfinSettlementGateway } from './mfin-settlement.gateway'
import {
  apPaymentToSettlementRow, arReceiptToSettlementRow, type SettlementListRow,
} from './mfin-settlement-contracts'
import { receiptReconciliationStatus } from './mfin-receipt-print'
import type { MfinPage, MfinListQuery } from './mfin-contracts'

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * MONEY IN → RECEIPTS, READ FROM THE CANONICAL `receipt` TABLE.
 * ═════════════════════════════════════════════════════════════════════════════
 *
 * ⚠️ WHY THIS SCREEN SAID "NOT CONNECTED" WHILE THE DATA EXISTED.
 *
 *    `ReceiptScreen` read `data.listReceipts('in', …)`. That method has exactly
 *    one implementation in the whole repository — `pendingDataGateway`'s, which
 *    returns `pendingPage(query)` — and `useMfinData` substitutes LIVE methods
 *    in per collection. Receipts was never one of the substituted collections.
 *    So the screen was wired to a placeholder, not to an empty table: the
 *    canonical rows were already being read by the Payments tab, three
 *    navigation entries away, through a DIFFERENT gateway.
 *
 * ⚠️ AND THIS IS A SECOND VIEW, NOT A SECOND TABLE. In the current model the
 *    customer payment and the customer receipt are ONE canonical row: the
 *    interface that records cash is `MFIN_MI_PAYMENT`, and the table it writes
 *    is `receipt`. `CanonicalReceiptCreateInput` says so in as many words. So
 *    this module creates nothing, defines no new entity and adds no column — it
 *    calls the SAME `listArReceipts()` the Payments tab calls and maps it with
 *    the SAME `arReceiptToSettlementRow`.
 *
 * ⚠️ IT IS READ-ONLY BY CONSTRUCTION. The only gateway method named here is a
 *    list. `receipt-list.test.tsx` asserts that no create or allocate is
 *    reachable from this path.
 */

/**
 * One row of the Receipts grid.
 *
 * ⚠️ IT CARRIES THE WHOLE `SettlementListRow`, on purpose. Opening a receipt
 *    must show the settlement drawer the Payments tab shows, and that drawer
 *    takes a `SettlementListRow`. Re-deriving one from display strings would be
 *    a second answer to "what is this receipt", free to disagree with the first.
 */
export interface CanonicalReceiptListRow {
  id: string
  receiptNumber: string
  customerLabel: string | null
  receiptDate: string
  /** Exact `numeric(19,4)` text, never a number. */
  amount: string
  currencyCode: string | null
  paymentMethodCode: string | null
  paymentReference: string | null
  allocatedAmount: string
  unallocatedAmount: string
  /** Derived from the applied position — the drawer's own three words. */
  reconciliationStatus: string
  /** The row's stored lifecycle word. See the note on `recordStatus` below. */
  recordStatus: string
  settlement: SettlementListRow
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * ⚠️ `partyName` FALLS BACK TO THE UUID IN THE GATEWAY, and this is where that
 *    stops. `listArReceipts` uses the customer's id when the name read did not
 *    resolve — defensible in a debugging drawer, and not something to print
 *    under a column headed "Customer". `null` here renders as "Not available".
 */
export function readableParty(partyName: string, partyId: string): string | null {
  const name = partyName.trim()
  if (name === '' || name === partyId || UUID.test(name)) return null
  return name
}

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * ⚠️ THE ROW HANDED TO THE DRAWER, WITH ITS DISPLAY STRINGS ALREADY READABLE.
 * ═════════════════════════════════════════════════════════════════════════════
 *
 * `SettlementDetail` prints `settlement.partyName` and
 * `settlement.settlementNumber || settlement.id`. Both of those fall back to a
 * UUID by design — the gateway's own note says so: "The id, never 'Unknown'. A
 * name this read could not resolve is a customer the session cannot see;
 * showing its id is a fact." That is right for the Payments tab, which is where
 * a clerk is debugging their own cash.
 *
 * ⚠️ IT IS NOT RIGHT HERE. This page's whole contract is that no internal id
 *    reaches the user, in the grid, in the export and in the detail — the same
 *    document the customer receipt is printed from. So the row this screen hands
 *    the drawer carries the READABLE strings, and "Not available" where a label
 *    did not resolve.
 *
 * ⚠️ AND NOTHING IDENTIFYING IS LOST. `id` and `partyId` are untouched: the
 *    drawer keys its allocation read on `settlement.id`, the party filter keys
 *    on `partyId`, and neither is ever printed. Only the two fields the drawer
 *    RENDERS are normalised.
 *
 * ⚠️ ONE DRAWER, TWO CALLERS, EACH SUPPLYING ITS OWN ROW. This is not a second
 *    detail implementation and not a fork of the component — it is the ordinary
 *    shape of reuse, and it is why the Payments tab's behaviour is unchanged.
 */
export function toDrawerSettlement(settlement: SettlementListRow): SettlementListRow {
  return {
    ...settlement,
    partyName: readableParty(settlement.partyName, settlement.partyId) ?? 'Not available',
    settlementNumber: readableNumber(settlement.settlementNumber, settlement.id),
  }
}

/**
 * ⚠️ DEFENSIVE, and deliberately so. `receipt_number` is server-issued from
 *    `document_sequence` and should never be blank — but `text()` in the gateway
 *    turns a null into `''`, and the drawer's `|| settlement.id` fallback then
 *    prints a uuid as the document's heading. A receipt headed "Not available"
 *    is still identified by its customer, date and amount; one headed
 *    `cccccccc-0000-…` is identified by nothing a human can use.
 */
export function readableNumber(settlementNumber: string, id: string): string {
  const number = settlementNumber.trim()
  if (number === '' || number === id || UUID.test(number)) return 'Not available'
  return number
}

export function toCanonicalReceiptRow(settlement: SettlementListRow): CanonicalReceiptListRow {
  return {
    id: settlement.id,
    receiptNumber: settlement.settlementNumber,
    customerLabel: readableParty(settlement.partyName, settlement.partyId),
    receiptDate: settlement.settlementDate,
    amount: settlement.transactionAmount,
    currencyCode: settlement.transactionCurrencyCode || null,
    paymentMethodCode: settlement.paymentMethodCode || null,
    paymentReference: settlement.referenceNumber && settlement.referenceNumber.trim() !== ''
      ? settlement.referenceNumber
      : null,
    allocatedAmount: settlement.appliedAmount,
    unallocatedAmount: settlement.unappliedAmount,
    reconciliationStatus: receiptReconciliationStatus(settlement.appliedAmount, settlement.transactionAmount),
    recordStatus: settlement.statusCode || settlement.status || '',
    // ⚠️ The DRAWER's copy — same identifiers, readable display strings. See
    //    `toDrawerSettlement`. The grid's own cells are the fields above.
    settlement: toDrawerSettlement(settlement),
  }
}

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * ⚠️ WHAT "CONFIRMATION STATUS" CAN AND CANNOT SAY TODAY.
 * ═════════════════════════════════════════════════════════════════════════════
 *
 * The brief asks for a confirmation / reconciliation status, and says to show
 * only what the backend can prove. Measured against the contract:
 *
 *   · `reconciliationStatus` IS derivable. It is a projection of the ALLOCATION
 *     ROWS — Unmatched / Partial Match / Matched — and the allocation RPCs
 *     recompute the applied total server-side after every allocation. It is
 *     computed, never stored, and that is the correct shape for it: §37's rule
 *     is that a settlement's applied total is a projection, recomputed rather
 *     than incremented, because a stored copy is a second answer free to drift.
 *
 *   · A BANK-CONFIRMATION LIFECYCLE IS NOT PERSISTED. There is no
 *     `confirmed_at`, no `reconciled_at`, no `bank_statement_id` and no
 *     confirmation state machine on `receipt`: `AR_RECEIPT_LIST_COLUMNS` names
 *     every column the table is read for and `CanonicalReceiptCreateInput`
 *     names every field the create RPC accepts. Neither has one.
 *
 *   · `status_code` IS NOT A WORKFLOW. It is written at creation and NOTHING
 *     EVER MOVES IT — the same finding as `ar_invoice.status_code`, where
 *     `fn_mfin_recompute_ar_invoice_settlement` states outright that reaching
 *     zero outstanding "is not a status transition". So it is shown as
 *     "Record status", under its own name, and is never dressed up as
 *     "Confirmed".
 *
 * ⚠️ SO NO Pending / Confirmed / Reconciled COLUMN IS RENDERED. Those three
 *    words would be a vocabulary this system has not defined, and the first
 *    value written becomes the convention by accident — the failure
 *    `fiscal_year.status_code` and `project.billing_type_code` both produced.
 *    The missing contract is reported rather than invented.
 */
export const RECEIPT_CONFIRMATION_LIFECYCLE_NOT_PERSISTED = true

/**
 * Reads every canonical customer receipt this session may see.
 *
 * ⚠️ NO SERVER-SIDE PAGING, AND THAT MATCHES THE PAYMENTS TAB. `listArReceipts`
 *    takes no query and returns the whole readable set; the grid then searches,
 *    filters and sorts it in the browser, exactly as the Payments tab does over
 *    the same rows. Inventing a paged variant here would be a second read path
 *    over one table, and the two would disagree the first time one changed.
 */
export async function listCanonicalReceipts(
  query: MfinListQuery = {},
): Promise<MfinPage<CanonicalReceiptListRow>> {
  return listCanonicalSettlements('in', query)
}

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * MONEY OUT → REMITTANCES, FROM THE CANONICAL `payment` TABLE.
 * ═════════════════════════════════════════════════════════════════════════════
 *
 * ⚠️ THE EXACT MIRROR, AND FOR THE SAME REASON. Money Out → Receipt said "not
 *    connected" for the same cause as Money In did: `listReceipts('out', …)` has
 *    only the placeholder implementation. The canonical AP payments were already
 *    being listed by the Money Out Payments tab.
 *
 * ⚠️ AND IT IS STILL NOT A SECOND RECORD. A remittance is the CONFIRMATION of a
 *    payment that has already been made — `ReceiptScreen`'s own header says so:
 *    "a view onto an existing payment, not a second object alongside it". So
 *    this reads `payment` and creates nothing. The Money Out side has no create
 *    action anywhere, deliberately, and connecting this page does not add one.
 */
export async function listCanonicalRemittances(
  query: MfinListQuery = {},
): Promise<MfinPage<CanonicalReceiptListRow>> {
  return listCanonicalSettlements('out', query)
}

/**
 * ⚠️ ONE READ, TWO DIRECTIONS — the same shape `arReceiptToSettlementRow` and
 *    `apPaymentToSettlementRow` already exist to produce. A second copy of this
 *    function for AP would be a second answer to "what is a settlement row", and
 *    the two would disagree the first time one changed.
 */
async function listCanonicalSettlements(
  direction: 'in' | 'out',
  query: MfinListQuery,
): Promise<MfinPage<CanonicalReceiptListRow>> {
  const rows = direction === 'in'
    ? (await mfinSettlementGateway.listArReceipts()).map(arReceiptToSettlementRow)
    : (await mfinSettlementGateway.listApPayments()).map(apPaymentToSettlementRow)
  const mapped = rows.map(toCanonicalReceiptRow)
  return {
    rows: mapped,
    total: mapped.length,
    page: query.page ?? 1,
    pageSize: query.pageSize ?? mapped.length,
    // ⚠️ NEVER `notConnected`. This read reached the canonical table; an empty
    //    result means this organization has recorded none, and telling that user
    //    "not connected" is the defect being fixed here.
    notConnected: false,
  }
}

/**
 * The rows on screen, as CSV.
 *
 * ⚠️ A PURE FUNCTION, separate from the download, so its CONTENT can be
 *    asserted directly. A test that drives the browser download instead has to
 *    stub `URL.createObjectURL` and read a `Blob` asynchronously, and it then
 *    fails for reasons that have nothing to do with what is in the file.
 *
 * ⚠️ "Not available" FOR AN UNRESOLVED CUSTOMER, never the uuid — the same rule
 *    the grid follows. An export is where a uuid survives longest: it is opened
 *    in a spreadsheet, filtered, and mailed on.
 *
 * ⚠️ AND THE EXACT STORED DECIMALS. A CSV of a reconciliation screen is read
 *    beside a bank statement; a rounded figure there is a discrepancy somebody
 *    has to chase.
 */
export function receiptsToCsv(
  rows: readonly CanonicalReceiptListRow[],
  /** 'Customer' on Money In, 'Vendor' on Money Out. The only word that differs. */
  partyHeader = 'Customer',
): string {
  const field = (value: string | null): string => {
    const text = value ?? ''
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  const header = [
    'Number', partyHeader, 'Date', 'Amount', 'Currency',
    'Payment method', 'Payment reference', 'Allocated', 'Unallocated',
    'Reconciliation', 'Record status',
  ]
  return [header, ...rows.map((r) => [
    r.receiptNumber, r.customerLabel ?? 'Not available', r.receiptDate, r.amount,
    r.currencyCode, r.paymentMethodCode, r.paymentReference,
    r.allocatedAmount, r.unallocatedAmount, r.reconciliationStatus, r.recordStatus,
  ])].map((row) => row.map((value) => field(value ?? null)).join(',')).join('\r\n')
}
