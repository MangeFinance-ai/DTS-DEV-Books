import { createMfinMasterDataGateway } from './mfin-master-data.gateway'
import { loadPaymentMethodOptions } from './mfin-settlement-options'
import type { SettlementAllocationRow, SettlementListRow } from './mfin-settlement-contracts'
import { dbFrom } from '../../../lib/db'

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * A CUSTOMER RECEIPT, READ FOR A HUMAN TO LOOK AT.
 * ═════════════════════════════════════════════════════════════════════════════
 *
 * ⚠️ THIS READS NOTHING THAT DECIDES ANYTHING, AND IT WRITES NOTHING AT ALL.
 *
 *    The settlement row and its allocation rows are handed in by the drawer that
 *    is already showing them. This module does not re-read the receipt, does not
 *    call a create or allocate RPC, and does not touch `mfinSettlementGateway`.
 *    Printing a receipt must be incapable of producing a second receipt, and the
 *    cheapest way to guarantee that is to give the print path no write to reach.
 *    `receipt-print.test.tsx` asserts it on the module's actual imports.
 *
 * ⚠️ EVERY REFERENCE IS RESOLVED TO A LABEL HERE, NOT IN THE COMPONENT. The same
 *    rule the invoice print follows, for the same reason: a document that
 *    resolves ids while it renders prints whatever has arrived by the time the
 *    browser dialog opens, which on a slow read is a page of blanks or a page of
 *    uuids. Resolving first means the document is complete before it can print.
 *
 * ⚠️ AND NO ID REACHES THE PAPER. `ReceiptPrintModel` carries `id` for React
 *    keys only. A label that could not be resolved prints the words
 *    "Not available" — never the key behind it.
 */

/** One invoice this receipt was applied to. */
export interface ReceiptPrintAllocation {
  id: string
  /** The invoice's own number. Never its uuid — see `printableAllocations`. */
  invoiceNumber: string
  allocationDate: string
  /** Exact `numeric(19,4)` text, as the server serialised it. */
  allocationAmount: string
  /** ⚠️ Kept because a non-ACTIVE row is NOT counted in the applied total. */
  status: string
}

export interface ReceiptPrintModel {
  id: string
  /** The server-issued document number — `receipt_number`. */
  receiptNumber: string
  organizationName: string
  /** 'Receipt' for Money In, 'Remittance advice' for Money Out. */
  documentTitle: string
  partyLabelHeading: string
  partyLabel: string | null
  legalEntityLabel: string | null
  accountingBookLabel: string | null
  receivedDate: string
  receivedAmount: string
  currencyCode: string | null
  paymentMethodLabel: string | null
  paymentReference: string | null
  bankOrCashAccountLabel: string | null
  appliedAmount: string
  unappliedAmount: string
  /** Derived from the allocation position — Matched / Partial Match / Unmatched. */
  reconciliationStatus: string
  /** The row's own lifecycle word, uninterpreted. */
  recordStatus: string
  allocations: ReceiptPrintAllocation[]
}


/** One read per reference table, keyed by id. Ids that do not resolve simply do not appear. */
async function labelMap(
  table: string, labelColumns: readonly string[], ids: readonly string[],
): Promise<Map<string, string>> {
  const map = new Map<string, string>()
  const wanted = Array.from(new Set(ids.filter((v) => v)))
  if (wanted.length === 0) return map
  const { data, error } = await dbFrom(table).select(['id', ...labelColumns].join(', ')).in('id', wanted)
  if (error || !data) return map
  for (const row of data as unknown as Record<string, unknown>[]) {
    const id = row.id
    if (typeof id !== 'string') continue
    const parts = labelColumns.map((c) => row[c]).filter((v): v is string => typeof v === 'string' && v !== '')
    if (parts.length) map.set(id, parts.join(' — '))
  }
  return map
}

/**
 * ⚠️ THE SAME RULE THE DRAWER USES, NOT A SECOND OPINION.
 *
 *    `reconStateForSettlement` in the Payments tab derives these three words
 *    from the applied position. Re-deriving them differently here would let the
 *    paper disagree with the screen it was printed from, so the arithmetic is
 *    identical: nothing applied is Unmatched, everything applied is Matched,
 *    anything between is a Partial Match.
 */
export function receiptReconciliationStatus(applied: string, total: string): string {
  const a = Number(applied)
  const t = Number(total)
  if (!Number.isFinite(a) || !Number.isFinite(t)) return 'Unknown'
  if (a <= 0) return 'Unmatched'
  if (a >= t) return 'Matched'
  return 'Partial Match'
}

/**
 * ⚠️ AN ALLOCATION WHOSE INVOICE NUMBER DID NOT RESOLVE PRINTS "Not available",
 *    NOT ITS UUID AND NOT NOTHING AT ALL.
 *
 *    `readAllocations` falls back to the invoice's id when the invoice read did
 *    not resolve a number — on screen that is a defensible fact, but a uuid on a
 *    customer-facing document is not. Dropping the row instead would be worse:
 *    it is money that was applied, and hiding it would make the listed
 *    allocations disagree with the applied total printed above them.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function printableAllocations(rows: readonly SettlementAllocationRow[]): ReceiptPrintAllocation[] {
  return rows.map((r) => ({
    id: r.id,
    invoiceNumber: UUID.test(r.invoiceNumber.trim()) || r.invoiceNumber.trim() === ''
      ? 'Not available'
      : r.invoiceNumber,
    allocationDate: r.allocationDate,
    allocationAmount: r.allocationAmount,
    status: r.status,
  }))
}

/**
 * Resolves everything a receipt needs to be printed, from rows already in hand.
 *
 * ⚠️ IT TAKES THE SETTLEMENT, IT DOES NOT FETCH IT. See the file header: the
 *    print path has no access to a write, and re-reading the row would also
 *    invite the document and the drawer to disagree about the same receipt.
 *
 * ⚠️ A REFUSED LABEL READ IS NOT A FAILED PRINT. Each lookup falls back to
 *    `null`, which the document renders as "Not available". A user who may see
 *    the receipt but not the accounting book still gets a correct receipt.
 */
export async function loadReceiptForPrint({
  organizationId, organizationName, settlement, allocations, direction,
}: {
  organizationId: number
  organizationName: string
  settlement: SettlementListRow
  /** Already loaded by the detail drawer. `null` while that read is in flight. */
  allocations: readonly SettlementAllocationRow[] | null
  direction: 'in' | 'out'
}): Promise<ReceiptPrintModel> {
  const [entities, books, methods, accountLabel] = await Promise.all([
    labelMap('legal_entity', ['legal_name'], [settlement.legalEntityId]).catch(() => new Map<string, string>()),
    labelMap('accounting_book', ['book_code', 'book_name'], [settlement.accountingBookId])
      .catch(() => new Map<string, string>()),
    loadPaymentMethodOptions(organizationId).catch(() => []),
    loadBankOrCashAccountLabel(organizationId, settlement.bankOrCashAccountId).catch(() => null),
  ])

  const methodLabel = methods.find((m) => m.code === settlement.paymentMethodCode)?.label
    // ⚠️ The CODE is a real, stored, human-readable value — `payment_method_code`
    //    is text such as 'WIRE'. Falling back to it is naming what was recorded;
    //    it is not a uuid and it is not an invention.
    ?? (settlement.paymentMethodCode || null)

  return {
    id: settlement.id,
    receiptNumber: settlement.settlementNumber,
    organizationName,
    documentTitle: direction === 'in' ? 'Receipt' : 'Remittance advice',
    partyLabelHeading: direction === 'in' ? 'Customer' : 'Vendor',
    partyLabel: printableParty(settlement.partyName, settlement.partyId),
    legalEntityLabel: entities.get(settlement.legalEntityId) ?? null,
    accountingBookLabel: books.get(settlement.accountingBookId) ?? null,
    receivedDate: settlement.settlementDate,
    receivedAmount: settlement.transactionAmount,
    currencyCode: settlement.transactionCurrencyCode || null,
    paymentMethodLabel: methodLabel,
    paymentReference: settlement.referenceNumber && settlement.referenceNumber.trim() !== ''
      ? settlement.referenceNumber
      : null,
    bankOrCashAccountLabel: accountLabel,
    appliedAmount: settlement.appliedAmount,
    unappliedAmount: settlement.unappliedAmount,
    reconciliationStatus: receiptReconciliationStatus(settlement.appliedAmount, settlement.transactionAmount),
    recordStatus: settlement.statusCode || settlement.status || '',
    allocations: printableAllocations(allocations ?? []),
  }
}

/**
 * ⚠️ `partyName` FALLS BACK TO THE UUID IN THE GATEWAY, which is right for the
 *    drawer and wrong for paper. See `listArReceipts`: "The id, never 'Unknown'.
 *    A name this read could not resolve is a customer the session cannot see;
 *    showing its id is a fact." That fact does not belong on a document handed
 *    to the customer it names.
 */
export function printableParty(partyName: string, partyId: string): string | null {
  const name = partyName.trim()
  if (name === '' || name === partyId || UUID.test(name)) return null
  return name
}

/**
 * The account the money landed in, named by code and name.
 *
 * ⚠️ Read through the master-data gateway rather than a direct select, because
 *    an account's tenancy is its chart's — the gateway is what already knows how
 *    to ask for accounts within this organization.
 */
async function loadBankOrCashAccountLabel(
  organizationId: number, accountId: string,
): Promise<string | null> {
  if (!accountId) return null
  const master = createMfinMasterDataGateway(organizationId)
  const charts = await master.listChartsOfAccounts({ page: 1, pageSize: 200, status: 'all' })
  for (const coa of charts.rows) {
    const page = await master.listAccounts(coa.id, { page: 1, pageSize: 500, status: 'all' })
    const hit = page.rows.find((a) => a.id === accountId)
    if (hit) {
      const label = hit.accountCode && hit.accountName
        ? `${hit.accountCode} — ${hit.accountName}`
        : hit.accountName || hit.accountCode
      return label || null
    }
  }
  return null
}

/**
 * ⚠️ THERE IS NO NOTES FIELD, AND THE DOCUMENT DOES NOT PRETEND OTHERWISE.
 *
 *    The brief asks for "notes where available". The canonical `receipt` row has
 *    no notes, memo or description column: `AR_RECEIPT_LIST_COLUMNS` in
 *    `mfin-settlement.gateway.ts` names every column the table is read for, and
 *    `CanonicalReceiptCreateInput` names every field the create RPC accepts.
 *    Neither has one. `reference_number` is the customer's payment reference,
 *    not a note, and printing it under a "Notes" heading would rename a field
 *    the rest of the product calls something else.
 *
 *    So: no Notes row. Adding a column to a canonical table is a migration and a
 *    contract change, not a print-view decision. Recorded here so the next
 *    reader does not go looking for a field that was dropped by accident.
 */
export const RECEIPT_NOTES_NOT_AVAILABLE = true
