import { dbRpc } from '../../../lib/db'
import { logSupabaseError } from '../../../lib/supabase-error'
import type {
  CollectionsRow, CollectionsSummary, DashboardSummary, ExpenseRecord, GeneralLedgerRow,
  JournalEntryLine, JournalEntryRecord, MfinListQuery, MfinPage, MfinSetupStatus,
  PostingBatchRecord, ReportQuery, ReportResult, BatchReviewState, BatchReviewSummary,
} from './mfin-contracts'

/**
 * The ledger, reporting and dashboard reads — the half of `MfinDataGateway` that
 * the general ledger backs.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ EVERY CALL IS AN RPC, AND EVERY FIGURE IS THE SERVER'S.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * `journal_entry`, `journal_entry_line` and `posting_batch` carry RLS with no
 * SELECT policy, so the browser cannot read them directly — and it should not
 * compute a trial balance or an ageing from rows anyway. Each method below calls
 * one SECURITY DEFINER routine in `mfin` (20260930232000) that checks the
 * caller's READ grant on ONE interface code and answers in the contract's shape:
 *
 *     runReport              fn_mfin_run_report            MFIN_RPT_*
 *     getDashboardSummary    fn_mfin_dashboard_summary     MFIN_DASHBOARD
 *     listJournalEntries     fn_mfin_list_journal_entries  MFIN_ACC_JOURNAL
 *     listPostingBatches     fn_mfin_list_posting_batches  MFIN_ACC_BATCH
 *     queryGeneralLedger     fn_mfin_general_ledger        MFIN_ACC_LEDGER
 *     listCollections        fn_mfin_list_collections      MFIN_MI_COLLECTIONS
 *     listExpenses           fn_mfin_list_expenses         MFIN_MO_EXPENSE
 *
 * ⚠️ A FAILED READ THROWS. It never resolves to an empty page: "we could not
 *    ask" and "there is nothing" are different sentences on every screen.
 */

/** The READ grant each report needs. The server checks the same code. */
export const REPORT_INTERFACE: Readonly<Record<string, string>> = Object.freeze({
  'trial-balance': 'MFIN_RPT_TB',
  'balance-sheet': 'MFIN_RPT_BS',
  'income-statement': 'MFIN_RPT_IS',
  'ar-aging': 'MFIN_RPT_AR',
  'ap-aging': 'MFIN_RPT_AP',
  'project-margin': 'MFIN_RPT_MARGIN',
})

export class MfinLedgerReadError extends Error {
  readonly code: string | undefined
  constructor(operation: string, error: unknown) {
    const e = error as { message?: string; code?: string } | null
    super(e?.message?.trim() || `${operation} failed.`)
    this.name = 'MfinLedgerReadError'
    this.code = e?.code
  }
}

async function call<T>(fn: string, args: Record<string, unknown>, operation: string): Promise<T> {
  const { data, error } = await dbRpc(fn, args)
  if (error) {
    logSupabaseError(operation, error)
    throw new MfinLedgerReadError(operation, error)
  }
  return data as T
}

const num = (value: unknown): number => {
  const n = typeof value === 'number' ? value : Number(value ?? 0)
  return Number.isFinite(n) ? n : 0
}
const numOrNull = (value: unknown): number | null => (value === null || value === undefined ? null : num(value))
const str = (value: unknown): string => (value === null || value === undefined ? '' : String(value))
const strOrNull = (value: unknown): string | null => (value === null || value === undefined ? null : String(value))

/** The list shape every paged RPC returns. */
interface RawPage { rows?: unknown[]; total?: unknown; page?: unknown; pageSize?: unknown; currency?: unknown }

function pageFrom<T>(raw: RawPage | null, map: (row: Record<string, unknown>) => T, query: MfinListQuery): MfinPage<T> {
  const rows = Array.isArray(raw?.rows) ? raw!.rows : []
  return {
    rows: rows.map((r) => map(r as Record<string, unknown>)),
    total: num(raw?.total),
    page: num(raw?.page ?? query.page ?? 1) || 1,
    pageSize: num(raw?.pageSize ?? query.pageSize ?? 20) || 20,
    currency: strOrNull(raw?.currency),
  }
}

/** Only the keys the RPCs read. Undefined keys are dropped, never sent as null. */
function listArgs(query: MfinListQuery): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const key of ['search', 'dateFrom', 'dateTo', 'partyId', 'sortDir', 'page', 'pageSize'] as const) {
    const value = query[key]
    if (value !== undefined && value !== null && value !== '') out[key] = value
  }
  return out
}

function reportArgs(query: ReportQuery): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const key of ['asOf', 'dateFrom', 'dateTo', 'bookCode', 'periodCode'] as const) {
    const value = query[key]
    if (value !== undefined && value !== null && value !== '') out[key] = value
  }
  return out
}

export function toJournalLine(raw: Record<string, unknown>): JournalEntryLine {
  return {
    lineId: str(raw.lineId),
    lineNumber: num(raw.lineNumber),
    accountId: strOrNull(raw.accountId),
    accountCode: str(raw.accountCode),
    accountName: str(raw.accountName),
    description: strOrNull(raw.description),
    debit: num(raw.debit),
    credit: num(raw.credit),
    customerId: strOrNull(raw.customerId),
    vendorId: strOrNull(raw.vendorId),
    projectId: strOrNull(raw.projectId),
    customerName: strOrNull(raw.customerName),
    vendorName: strOrNull(raw.vendorName),
    projectLabel: strOrNull(raw.projectLabel),
  }
}

export function toJournalEntry(raw: Record<string, unknown>): JournalEntryRecord {
  return {
    id: str(raw.id),
    organizationId: num(raw.organizationId),
    accountingBookId: strOrNull(raw.accountingBookId),
    accountingBookLabel: strOrNull(raw.accountingBookLabel),
    accountingPeriodId: strOrNull(raw.accountingPeriodId),
    accountingPeriodLabel: strOrNull(raw.accountingPeriodLabel),
    postingBatchId: strOrNull(raw.postingBatchId),
    postingBatchLabel: strOrNull(raw.postingBatchLabel),
    entryNumber: str(raw.entryNumber),
    entryDate: str(raw.entryDate),
    sourceModuleCode: strOrNull(raw.sourceModuleCode),
    sourceDocumentType: strOrNull(raw.sourceDocumentType),
    sourceDocumentId: strOrNull(raw.sourceDocumentId),
    description: strOrNull(raw.description),
    transactionCurrencyCode: strOrNull(raw.transactionCurrencyCode),
    functionalCurrencyCode: strOrNull(raw.functionalCurrencyCode),
    exchangeRate: numOrNull(raw.exchangeRate),
    status: str(raw.status),
    postedAt: strOrNull(raw.postedAt),
    reversalJournalEntryId: strOrNull(raw.reversalJournalEntryId),
    totalDebit: num(raw.totalDebit),
    totalCredit: num(raw.totalCredit),
    lines: Array.isArray(raw.lines) ? raw.lines.map((l) => toJournalLine(l as Record<string, unknown>)) : [],
  }
}

export function toPostingBatch(raw: Record<string, unknown>): PostingBatchRecord {
  return {
    id: str(raw.id),
    organizationId: num(raw.organizationId),
    accountingBookId: strOrNull(raw.accountingBookId),
    accountingBookLabel: strOrNull(raw.accountingBookLabel),
    batchNumber: str(raw.batchNumber),
    batchDate: str(raw.batchDate),
    sourceModuleCode: strOrNull(raw.sourceModuleCode),
    status: str(raw.status),
    postedAt: strOrNull(raw.postedAt),
    postedBy: strOrNull(raw.postedBy),
    entryCount: num(raw.entryCount),
    totalDebit: num(raw.totalDebit),
    totalCredit: num(raw.totalCredit),
    // Present only once JB-01 is applied. Left undefined — never defaulted to 0 or
    // 'PREPARED' — so an older database shows a dash, not an invented "balanced".
    ...(raw.difference !== undefined && raw.difference !== null ? { difference: num(raw.difference) } : {}),
    ...(isReviewState(raw.reviewState) ? { reviewState: raw.reviewState } : {}),
  }
}

function isReviewState(value: unknown): value is BatchReviewState {
  return value === 'PREPARED' || value === 'REVIEWED' || value === 'FLAGGED'
}

const arr = (value: unknown): Record<string, unknown>[] =>
  (Array.isArray(value) ? value : []) as Record<string, unknown>[]

export function toBatchReviewSummary(raw: Record<string, unknown>): BatchReviewSummary {
  return {
    batchId: str(raw.batchId),
    batchNumber: str(raw.batchNumber),
    batchDate: str(raw.batchDate),
    sourceModuleCode: strOrNull(raw.sourceModuleCode),
    postingStatus: str(raw.postingStatus),
    currency: strOrNull(raw.currency),
    entryCount: num(raw.entryCount),
    totalDebit: num(raw.totalDebit),
    totalCredit: num(raw.totalCredit),
    difference: num(raw.difference),
    unbalancedJournalCount: num(raw.unbalancedJournalCount),
    unbalancedJournals: arr(raw.unbalancedJournals).map((j) => ({
      journalId: str(j.journalId), journalNumber: str(j.journalNumber),
      debit: num(j.debit), credit: num(j.credit), difference: num(j.difference),
    })),
    periods: arr(raw.periods).map((p) => ({
      periodId: strOrNull(p.periodId), periodName: strOrNull(p.periodName),
      startDate: strOrNull(p.startDate), endDate: strOrNull(p.endDate), statusCode: strOrNull(p.statusCode),
      locked: p.locked === true, entryCount: num(p.entryCount),
      totalDebit: num(p.totalDebit), totalCredit: num(p.totalCredit), difference: num(p.difference),
    })),
    periodCount: num(raw.periodCount),
    mixedPeriods: raw.mixedPeriods === true,
    periodsClosed: raw.periodsClosed === true,
    bank: arr(raw.bank).map((b) => ({
      bankAccountId: str(b.bankAccountId), accountCode: str(b.accountCode), currency: strOrNull(b.currency),
      opening: num(b.opening), activity: num(b.activity), closing: num(b.closing),
    })),
    bankOpening: num(raw.bankOpening),
    bankActivity: num(raw.bankActivity),
    bankClosing: num(raw.bankClosing),
    // An unrecognised state is treated as not reviewed, never as reviewed.
    reviewState: isReviewState(raw.reviewState) ? raw.reviewState : 'PREPARED',
    reviews: arr(raw.reviews).map((r) => ({
      id: str(r.id), outcome: r.outcome === 'FLAGGED' ? 'FLAGGED' : 'REVIEWED', note: strOrNull(r.note),
      ruleApplied: str(r.ruleApplied), reviewedBy: strOrNull(r.reviewedBy), reviewedAt: str(r.reviewedAt),
    })),
    readyForReview: raw.readyForReview === true,
    blockers: (Array.isArray(raw.blockers) ? raw.blockers : []).map(String),
    callerCanApprove: raw.callerCanApprove === true,
    callerCreatedEveryJournal: raw.callerCreatedEveryJournal === true,
  }
}

function toLedgerRow(raw: Record<string, unknown>): GeneralLedgerRow {
  return {
    id: str(raw.id),
    entryDate: str(raw.entryDate),
    entryNumber: str(raw.entryNumber),
    accountCode: str(raw.accountCode),
    accountName: str(raw.accountName),
    description: strOrNull(raw.description),
    debit: num(raw.debit),
    credit: num(raw.credit),
    balance: numOrNull(raw.balance),
  }
}

function toCollectionsRow(raw: Record<string, unknown>): CollectionsRow {
  return {
    invoiceId: str(raw.invoiceId),
    invoiceNumber: str(raw.invoiceNumber),
    customerKey: str(raw.customerKey),
    customerName: str(raw.customerName),
    issueDate: str(raw.issueDate),
    dueDate: str(raw.dueDate),
    amount: num(raw.amount),
    amountOutstanding: num(raw.amountOutstanding),
    daysOverdue: num(raw.daysOverdue),
    agingBucket: str(raw.agingBucket),
    collectionStatus: str(raw.collectionStatus),
  }
}

function toExpense(raw: Record<string, unknown>): ExpenseRecord {
  return {
    id: str(raw.id),
    reference: str(raw.reference),
    expenseDate: str(raw.expenseDate),
    category: strOrNull(raw.category),
    description: strOrNull(raw.description),
    amount: num(raw.amount),
    accountCode: strOrNull(raw.accountCode),
    accountName: strOrNull(raw.accountName),
    vendorKey: strOrNull(raw.vendorKey),
    vendorName: strOrNull(raw.vendorName),
    status: str(raw.status),
  }
}

type Bucket = { key: string; label: string; amount: number; count: number }
const toBuckets = (value: unknown): Bucket[] =>
  Array.isArray(value)
    ? value.map((b) => {
        const r = b as Record<string, unknown>
        return { key: str(r.key), label: str(r.label), amount: num(r.amount), count: num(r.count) }
      })
    : []

export function toDashboardSummary(raw: Record<string, unknown> | null): DashboardSummary {
  const counts = (raw?.counts ?? {}) as Record<string, unknown>
  return {
    notConnected: false,
    setUp: raw?.setUp !== false,
    currency: strOrNull(raw?.currency),
    asOf: raw?.asOf === undefined ? undefined : str(raw.asOf),
    totalReceivables: num(raw?.totalReceivables),
    overdueReceivables: num(raw?.overdueReceivables),
    totalPayables: num(raw?.totalPayables),
    overduePayables: num(raw?.overduePayables),
    netOperatingPosition: num(raw?.netOperatingPosition),
    cashPosition: numOrNull(raw?.cashPosition),
    revenueThisMonth: num(raw?.revenueThisMonth),
    expensesThisMonth: num(raw?.expensesThisMonth),
    cashFlow: Array.isArray(raw?.cashFlow)
      ? (raw!.cashFlow as unknown[]).map((m) => {
          const r = m as Record<string, unknown>
          return { month: str(r.month), label: str(r.label), inflow: num(r.inflow), outflow: num(r.outflow) }
        })
      : [],
    receivablesAgeing: toBuckets(raw?.receivablesAgeing),
    counts: {
      customers: num(counts.customers), vendors: num(counts.vendors), openInvoices: num(counts.openInvoices),
      openBills: num(counts.openBills), documents: num(counts.documents),
    },
  }
}

export function toSetupStatus(raw: Record<string, unknown> | null): MfinSetupStatus | null {
  if (!raw) return null
  return {
    organizationId: num(raw.organizationId),
    entitled: raw.entitled === true,
    ready: raw.ready === true,
    functionalCurrency: strOrNull(raw.functionalCurrency),
    missing: Array.isArray(raw.missing) ? raw.missing.map(str) : [],
    canSetUp: raw.canSetUp === true,
  }
}

export function createMfinLedgerGateway() {
  return {
    async runReport(reportKey: string, query: ReportQuery): Promise<ReportResult> {
      const raw = await call<Record<string, unknown> | null>(
        'fn_mfin_run_report', { p_report_key: reportKey, p_query: reportArgs(query) }, `Running report ${reportKey}`)
      return {
        columns: Array.isArray(raw?.columns) ? (raw!.columns as ReportResult['columns']) : [],
        rows: Array.isArray(raw?.rows) ? (raw!.rows as ReportResult['rows']) : [],
        caption: raw?.caption === undefined || raw?.caption === null ? undefined : String(raw.caption),
        currency: strOrNull(raw?.currency),
      }
    },

    async getDashboardSummary(query: ReportQuery): Promise<DashboardSummary> {
      const raw = await call<Record<string, unknown> | null>(
        'fn_mfin_dashboard_summary', { p_query: reportArgs(query) }, 'Loading the dashboard')
      return toDashboardSummary(raw)
    },

    async getMfinSetupStatus(): Promise<MfinSetupStatus | null> {
      const raw = await call<Record<string, unknown> | null>('fn_mfin_setup_status', {}, 'Reading MFIN setup status')
      return toSetupStatus(raw)
    },

    async setUpMfin(): Promise<Record<string, unknown>> {
      return (await call<Record<string, unknown> | null>('fn_mfin_setup_organization', {}, 'Setting up MFIN')) ?? {}
    },

    async listJournalEntries(query: MfinListQuery): Promise<MfinPage<JournalEntryRecord>> {
      const raw = await call<RawPage | null>('fn_mfin_list_journal_entries', { p_query: listArgs(query) }, 'Listing journal entries')
      return pageFrom(raw, toJournalEntry, query)
    },

    async getJournalEntry(id: string): Promise<JournalEntryRecord | null> {
      const raw = await call<Record<string, unknown> | null>('fn_mfin_get_journal_entry', { p_id: id }, 'Reading a journal entry')
      return raw ? toJournalEntry(raw) : null
    },

    async listPostingBatches(query: MfinListQuery): Promise<MfinPage<PostingBatchRecord>> {
      const raw = await call<RawPage | null>('fn_mfin_list_posting_batches', { p_query: listArgs(query) }, 'Listing posting batches')
      return pageFrom(raw, toPostingBatch, query)
    },

    async getPostingBatch(id: string): Promise<PostingBatchRecord | null> {
      const raw = await call<Record<string, unknown> | null>('fn_mfin_get_posting_batch', { p_id: id }, 'Reading a posting batch')
      return raw ? toPostingBatch(raw) : null
    },

    /** JB-01. Null means "not visible to this organization", never "balanced". */
    async getBatchReviewSummary(id: string): Promise<BatchReviewSummary | null> {
      const raw = await call<Record<string, unknown> | null>('fn_mfin_batch_review_summary', { p_batch_id: id }, 'Reading a batch review')
      return raw ? toBatchReviewSummary(raw) : null
    },

    async queryGeneralLedger(query: MfinListQuery): Promise<MfinPage<GeneralLedgerRow>> {
      const raw = await call<RawPage | null>('fn_mfin_general_ledger', { p_query: listArgs(query) }, 'Reading the general ledger')
      return pageFrom(raw, toLedgerRow, query)
    },

    async listCollections(query: MfinListQuery): Promise<MfinPage<CollectionsRow>> {
      const raw = await call<RawPage | null>('fn_mfin_list_collections', { p_query: listArgs(query) }, 'Listing collections')
      return pageFrom(raw, toCollectionsRow, query)
    },

    async getCollectionsSummary(query: MfinListQuery): Promise<CollectionsSummary> {
      const raw = await call<Record<string, unknown> | null>(
        'fn_mfin_collections_summary', { p_query: listArgs(query) }, 'Summarising collections')
      return {
        totalOutstanding: num(raw?.totalOutstanding),
        overdueAmount: num(raw?.overdueAmount),
        invoiceCount: num(raw?.invoiceCount),
        // P12: absent on a database without mfin_p12_collections_posted_and_unapplied — null, not 0.
        unappliedReceipts: numOrNull(raw?.unappliedReceipts),
        unappliedReceiptCount: numOrNull(raw?.unappliedReceiptCount),
        netOutstanding: numOrNull(raw?.netOutstanding),
        buckets: toBuckets(raw?.buckets),
        currency: strOrNull(raw?.currency),
      }
    },

    async listExpenses(query: MfinListQuery): Promise<MfinPage<ExpenseRecord>> {
      const raw = await call<RawPage | null>('fn_mfin_list_expenses', { p_query: listArgs(query) }, 'Listing expenses')
      return pageFrom(raw, toExpense, query)
    },
  }
}

export type MfinLedgerGateway = ReturnType<typeof createMfinLedgerGateway>
