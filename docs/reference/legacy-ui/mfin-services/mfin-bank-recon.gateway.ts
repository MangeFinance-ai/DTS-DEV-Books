import { dbFrom, dbRpc } from '../../../lib/db'
import { logSupabaseError } from '../../../lib/supabase-error'
import { describeDbError } from '../ai/services/app-error-codes'
import type { ReconEvent } from './mfin-contracts'

/**
 * Bank reconciliation — the gateway the Bank Reconciliation screen talks to.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ EVERY CALL IS AN RPC, AND EVERY RULE IS THE SERVER'S.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The browser never reads `bank_reconciliation` or `bank_reconciliation_match`
 * directly and never decides whether a match is allowed. Each method below wraps
 * one SECURITY DEFINER routine in `mfin` that re-checks the caller's grant on
 * MFIN_ACC_BANK_RECON (READ for reads, UPDATE for matching, APPROVE for
 * approve/reject), re-checks the organization and the password guard, and
 * writes its own audit event. Hiding a button here is presentation only.
 *
 *   startReconciliation        fn_mfin_bank_recon_start            UPDATE
 *   getReconciliationSummary   fn_mfin_bank_recon_summary          READ
 *   listReconciliationMatches  fn_mfin_bank_recon_matches          READ   ← proposed, see below
 *   autoMatchReconciliation    fn_mfin_bank_recon_auto_match       UPDATE
 *   confirmSuggestion          fn_mfin_bank_recon_confirm_suggestion
 *   matchManually              fn_mfin_bank_recon_match
 *   unmatch                    fn_mfin_bank_recon_unmatch
 *   setException / clearException  fn_mfin_bank_recon_set_exception / _clear_exception
 *   addPrestartItem / voidPrestartItem  fn_mfin_bank_recon_add_prestart_item / _void_prestart_item
 *   submitReconciliation       fn_mfin_bank_recon_submit           UPDATE
 *   approveReconciliation      fn_mfin_bank_recon_approve          APPROVE
 *   rejectReconciliation       fn_mfin_bank_recon_reject           APPROVE
 *   getReconciliationHistory   fn_mfin_bank_recon_history          READ   ← proposed, see below
 *
 * ⚠️ `listReconciliationMatches` IS NOT LIVE YET. The live database returns the
 *    matched list only from `auto_match`, a write. `summary` lists unmatched lines
 *    only. The proposed file `supabase/ats-adoption/mfin_b1_01_recon_matches_read_PROPOSED.sql`
 *    adds the read-only list and the reconciliation `version` that submit, approve
 *    and reject need. Until it is applied this method throws
 *    `MfinBankReconMatchesUnavailableError`; the screen shows that as a stated
 *    gap, never as an empty list.
 *
 * ⚠️ `getReconciliationHistory` IS NOT LIVE YET EITHER. The proposed file
 *    `supabase/ats-adoption/mfin_p06g2_01_recon_history_PROPOSED.sql` adds
 *    `fn_mfin_bank_recon_history`, reviewed and PGlite-tested but not applied to
 *    production. Until it exists, a PGRST202 throws `MfinBankReconHistoryUnavailableError`
 *    — the same "stated gap, never an empty panel" treatment `listReconciliationMatches`
 *    already gets, not a generic `MfinBankReconError`.
 *
 * ⚠️ A FAILED READ OR WRITE THROWS. It never resolves to an empty result: "we
 *    could not ask" and "there is nothing to match" are different sentences.
 */

export type AutoConfirmLevel = 'NONE' | 'HIGH_ONLY' | 'HIGH_AND_MEDIUM'
export type ExceptionDisposition =
  | 'TIMING' | 'ADJUSTMENT_JOURNAL' | 'NSF_REVERSAL' | 'UNIDENTIFIED'
  | 'DUPLICATE' | 'ERROR_AT_SOURCE' | 'BANK_CHARGE' | 'INTEREST'

export const EXCEPTION_DISPOSITIONS: readonly ExceptionDisposition[] = Object.freeze([
  'TIMING', 'ADJUSTMENT_JOURNAL', 'NSF_REVERSAL', 'UNIDENTIFIED',
  'DUPLICATE', 'ERROR_AT_SOURCE', 'BANK_CHARGE', 'INTEREST',
])

export const AUTO_CONFIRM_LEVELS: readonly AutoConfirmLevel[] = Object.freeze(['NONE', 'HIGH_ONLY', 'HIGH_AND_MEDIUM'])

/** A bank statement line that is not yet matched, or the bank side of a match. */
export interface BankSideLine {
  statementLineId: string
  statementId: string | null
  lineNumber: number
  date: string
  amount: number
  reference: string | null
  description: string | null
}

/**
 * The book side: an open posted GL line, or a pre-start item (a balance that
 * existed before this reconciliation began). `kind` says which.
 */
export interface BookSideLine {
  kind: 'GL' | 'PRESTART'
  glLineId: string | null
  prestartItemId: string | null
  journalEntryId: string | null
  journalNumber: string | null
  date: string
  amount: number
  reference: string | null
  documentNumber: string | null
  note: string | null
}

export interface ReconGate {
  code: string
  message: string
  correctiveAction: string | null
}

export interface ReconSummary {
  reconciliationId: string
  status: string
  bankAccountId: string | null
  statementId: string | null
  periodStart: string | null
  periodEnd: string | null
  autoConfirmLevel: string
  statementOpening: number
  statementClosing: number
  glBalance: number
  outstandingGlTotal: number
  outstandingGlItems: BookSideLine[]
  unmatchedBankTotal: number
  unmatchedBankItems: BankSideLine[]
  difference: number
  differenceIsZero: boolean
  firstReconciliation: boolean
  baselineDate: string | null
  gates: ReconGate[]
  submittable: boolean
  matchCounts: Record<string, number>
}

export type MatchStatus = 'SUGGESTED' | 'CONFIRMED' | 'EXCEPTION'

export interface ReconMatch {
  matchId: string
  status: MatchStatus | string
  method: string | null
  ruleCode: string | null
  confidence: string | null
  statementAmount: number
  glAmount: number | null
  disposition: string | null
  exceptionNote: string | null
  confirmedAt: string | null
  confirmedBy: string | null
  statementLine: BankSideLine | null
  bookSide: BookSideLine | null
}

export interface ReconMatchesResult {
  reconciliationId: string
  status: string
  /** Optimistic-lock version. submit / approve / reject must send it back. */
  version: number
  matches: ReconMatch[]
}

export interface StartReconciliationResult {
  reconciliationId: string
  status: string
  periodEnd: string | null
}

export interface AutoMatchResult {
  reconciliationId: string
  changed: boolean
  confirmedThisRun: number
  suggestedAdded: number
  suggestedRemoved: number
}

export interface WriteResult {
  reconciliationId: string
  status: string
  version: number | null
}

export class MfinBankReconError extends Error {
  readonly code: string | null
  readonly retryable: boolean
  constructor(operation: string, error: unknown) {
    const described = describeDbError(error)
    super(described.message || `${operation} failed.`)
    this.name = 'MfinBankReconError'
    this.code = described.code
    this.retryable = described.retryable
  }
}

/** The matched-items read is not deployed on this database yet. Not an empty result. */
export class MfinBankReconMatchesUnavailableError extends Error {
  constructor() {
    super('The matched items list is not available on this database yet.')
    this.name = 'MfinBankReconMatchesUnavailableError'
  }
}

/**
 * The caller lacks MFIN_ACC_BANK_RECON READ at the moment of this call — the same
 * privilege the rest of this screen already requires, so this should not happen while the
 * screen itself is open. Kept distinct from a generic read failure anyway (not collapsed
 * into MfinBankReconError), because "the server refused this specific call" and "the call
 * itself failed" are different sentences, and the first must never render as "no history".
 */
export class MfinBankReconHistoryUnauthorizedError extends Error {
  constructor() {
    super('History is not available to your role.')
    this.name = 'MfinBankReconHistoryUnauthorizedError'
  }
}

/** The history read is not deployed on this database yet (mfin_p06g2_01). Not an empty result. */
export class MfinBankReconHistoryUnavailableError extends Error {
  constructor() {
    super('History is not available on this database yet.')
    this.name = 'MfinBankReconHistoryUnavailableError'
  }
}

/**
 * `fn_mfin_bank_recon_start` refuses with a 23505 when the chosen statement (or the chosen
 * bank account/period end) already has a reconciliation that blocks a new one — DRAFT,
 * SUBMITTED, **or APPROVED** (the live unique index `uq_mfin_bank_reconciliation_statement_active`
 * covers all three; the function's own checks raise the same code for the matching
 * bank-account/period-end cases too). The generic duplicate-key sentence
 * ("This duplicates a record that already exists.") does not say what to do next; this screen
 * shows a specific one instead, with an "Open it" action when the caller can identify the
 * existing reconciliation from data already on screen.
 */
export class MfinBankReconDuplicateError extends Error {
  constructor() {
    super('This statement already has a reconciliation in progress.')
    this.name = 'MfinBankReconDuplicateError'
  }
}

// ─── parsing ──────────────────────────────────────────────────────────────────

const num = (value: unknown): number => {
  const n = typeof value === 'number' ? value : Number(value ?? 0)
  return Number.isFinite(n) ? n : 0
}
const str = (value: unknown): string => (value === null || value === undefined ? '' : String(value))
const strOrNull = (value: unknown): string | null => (value === null || value === undefined || value === '' ? null : String(value))
const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
const asArray = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter((v): v is Record<string, unknown> => !!v && typeof v === 'object') : []

export function toBankSideLine(raw: Record<string, unknown>): BankSideLine {
  return {
    statementLineId: str(raw.statementLineId),
    statementId: strOrNull(raw.statementId),
    lineNumber: num(raw.lineNumber),
    date: str(raw.date),
    amount: num(raw.amount),
    reference: strOrNull(raw.reference),
    description: strOrNull(raw.description),
  }
}

/** A GL line or a pre-start item. A row with a `prestartItemId` and no `glLineId` is a pre-start item. */
export function toBookSideLine(raw: Record<string, unknown>): BookSideLine {
  const isPrestart = str(raw.kind) === 'PRESTART' || (raw.prestartItemId != null && raw.glLineId == null)
  return {
    kind: isPrestart ? 'PRESTART' : 'GL',
    glLineId: strOrNull(raw.glLineId),
    prestartItemId: strOrNull(raw.prestartItemId),
    journalEntryId: strOrNull(raw.journalEntryId),
    journalNumber: strOrNull(raw.journalNumber),
    date: str(raw.date),
    amount: num(raw.amount),
    reference: strOrNull(raw.reference),
    documentNumber: strOrNull(raw.documentNumber),
    note: strOrNull(raw.note),
  }
}

export function toReconSummary(raw: Record<string, unknown>): ReconSummary {
  const outstanding = asRecord(raw.outstandingGl)
  const unmatched = asRecord(raw.unmatchedBank)
  const baseline = asRecord(raw.baseline)
  const counts = asRecord(raw.matchCounts)
  return {
    reconciliationId: str(raw.reconciliationId),
    status: str(raw.status),
    bankAccountId: strOrNull(raw.bankAccountId),
    statementId: strOrNull(raw.statementId),
    periodStart: strOrNull(raw.periodStart),
    periodEnd: strOrNull(raw.periodEnd),
    autoConfirmLevel: str(raw.autoConfirmLevel),
    statementOpening: num(raw.statementOpening),
    statementClosing: num(raw.statementClosing),
    glBalance: num(raw.glBalance),
    outstandingGlTotal: num(outstanding.total),
    outstandingGlItems: asArray(outstanding.items).map(toBookSideLine),
    unmatchedBankTotal: num(unmatched.total),
    unmatchedBankItems: asArray(unmatched.items).map(toBankSideLine),
    difference: num(raw.difference),
    differenceIsZero: raw.differenceIsZero === true,
    firstReconciliation: baseline.firstReconciliation === true,
    baselineDate: strOrNull(baseline.baselineDate),
    gates: asArray(raw.gates).map((g) => ({
      code: str(g.code),
      message: str(g.message),
      correctiveAction: strOrNull(g.correctiveAction),
    })),
    submittable: raw.submittable === true,
    matchCounts: Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, num(v)])),
  }
}

export function toReconMatches(raw: Record<string, unknown>): ReconMatchesResult {
  return {
    reconciliationId: str(raw.reconciliationId),
    status: str(raw.status),
    version: num(raw.version),
    matches: asArray(raw.matches).map((m) => {
      const glLine = asRecord(m.glLine)
      const prestart = asRecord(m.prestartItem)
      const statementLine = asRecord(m.statementLine)
      const hasStatementLine = Object.keys(statementLine).length > 0
      const hasBookSide = Object.keys(glLine).length > 0 || Object.keys(prestart).length > 0
      return {
        matchId: str(m.matchId),
        status: str(m.status),
        method: strOrNull(m.method),
        ruleCode: strOrNull(m.ruleCode),
        confidence: strOrNull(m.confidence),
        statementAmount: num(m.statementAmount),
        glAmount: m.glAmount === null || m.glAmount === undefined ? null : num(m.glAmount),
        disposition: strOrNull(m.disposition),
        exceptionNote: strOrNull(m.exceptionNote),
        confirmedAt: strOrNull(m.confirmedAt),
        confirmedBy: strOrNull(m.confirmedBy),
        statementLine: hasStatementLine ? toBankSideLine(statementLine) : null,
        bookSide: hasBookSide
          ? toBookSideLine(Object.keys(glLine).length > 0 ? glLine : prestart)
          : null,
      }
    }),
  }
}

// ─── calls ────────────────────────────────────────────────────────────────────

async function call(fn: string, args: Record<string, unknown>, operation: string): Promise<Record<string, unknown>> {
  const { data, error } = await dbRpc(fn, args)
  if (error) {
    logSupabaseError(operation, error)
    throw new MfinBankReconError(operation, error)
  }
  return asRecord(data)
}

/** PostgREST answers 404 / PGRST202 when a function does not exist in the schema. */
function isMissingFunction(error: unknown): boolean {
  const e = (error ?? {}) as { code?: string; message?: string }
  return e.code === 'PGRST202' || /could not find the function/i.test(e.message ?? '')
}

/** Postgres' own `insufficient_privilege` — the raw wire code, not the app error registry's. */
function isPermissionDenied(error: unknown): boolean {
  const e = (error ?? {}) as { code?: string }
  return e.code === '42501'
}

/** Postgres' own `unique_violation` — the raw wire code, not the app error registry's. */
function isUniqueViolation(error: unknown): boolean {
  const e = (error ?? {}) as { code?: string }
  return e.code === '23505'
}

export async function startReconciliation(input: {
  bankAccountId: string
  statementId: string
  periodEnd: string
  autoConfirmLevel: AutoConfirmLevel
}): Promise<StartReconciliationResult> {
  const { data, error } = await dbRpc('fn_mfin_bank_recon_start', {
    p_bank_account_id: input.bankAccountId,
    p_statement_id: input.statementId,
    p_period_end: input.periodEnd,
    p_auto_confirm_level: input.autoConfirmLevel,
  })
  if (error) {
    if (isUniqueViolation(error)) throw new MfinBankReconDuplicateError()
    logSupabaseError('startReconciliation', error)
    throw new MfinBankReconError('startReconciliation', error)
  }
  const raw = asRecord(data)
  return {
    reconciliationId: str(raw.reconciliationId),
    status: str(raw.status),
    periodEnd: strOrNull(raw.periodEnd),
  }
}

export async function getReconciliationSummary(reconciliationId: string): Promise<ReconSummary> {
  return toReconSummary(await call('fn_mfin_bank_recon_summary', { p_reconciliation_id: reconciliationId }, 'getReconciliationSummary'))
}

export async function listReconciliationMatches(reconciliationId: string): Promise<ReconMatchesResult> {
  const { data, error } = await dbRpc('fn_mfin_bank_recon_matches', { p_reconciliation_id: reconciliationId })
  if (error) {
    if (isMissingFunction(error)) throw new MfinBankReconMatchesUnavailableError()
    logSupabaseError('listReconciliationMatches', error)
    throw new MfinBankReconError('listReconciliationMatches', error)
  }
  return toReconMatches(asRecord(data))
}

export async function autoMatchReconciliation(reconciliationId: string): Promise<AutoMatchResult> {
  const raw = await call('fn_mfin_bank_recon_auto_match', { p_reconciliation_id: reconciliationId }, 'autoMatchReconciliation')
  return {
    reconciliationId: str(raw.reconciliationId),
    changed: raw.changed === true,
    confirmedThisRun: num(raw.confirmedThisRun),
    suggestedAdded: num(raw.suggestedAdded),
    suggestedRemoved: num(raw.suggestedRemoved),
  }
}

export async function confirmSuggestion(reconciliationId: string, matchId: string): Promise<void> {
  await call('fn_mfin_bank_recon_confirm_suggestion', { p_reconciliation_id: reconciliationId, p_match_id: matchId }, 'confirmSuggestion')
}

/**
 * Confirms one bank line against one book side. Pass exactly one of `glLineId`
 * or `prestartItemId`; the server enforces that and that the amounts agree.
 */
export async function matchManually(
  reconciliationId: string,
  statementLineId: string,
  book: { glLineId: string } | { prestartItemId: string },
): Promise<void> {
  await call('fn_mfin_bank_recon_match', {
    p_reconciliation_id: reconciliationId,
    p_statement_line_id: statementLineId,
    p_gl_line_id: 'glLineId' in book ? book.glLineId : null,
    p_prestart_item_id: 'prestartItemId' in book ? book.prestartItemId : null,
  }, 'matchManually')
}

export async function unmatch(reconciliationId: string, matchId: string): Promise<void> {
  await call('fn_mfin_bank_recon_unmatch', { p_reconciliation_id: reconciliationId, p_match_id: matchId }, 'unmatch')
}

export async function setException(
  reconciliationId: string,
  statementLineId: string,
  disposition: ExceptionDisposition,
  note: string,
  journalEntryId: string | null = null,
): Promise<void> {
  await call('fn_mfin_bank_recon_set_exception', {
    p_reconciliation_id: reconciliationId,
    p_statement_line_id: statementLineId,
    p_disposition: disposition,
    p_note: note,
    p_journal_entry_id: journalEntryId,
  }, 'setException')
}

export async function clearException(reconciliationId: string, statementLineId: string): Promise<void> {
  await call('fn_mfin_bank_recon_clear_exception', {
    p_reconciliation_id: reconciliationId,
    p_statement_line_id: statementLineId,
  }, 'clearException')
}

export async function addPrestartItem(reconciliationId: string, item: {
  itemDate: string
  amount: number
  reference: string | null
  note: string | null
}): Promise<void> {
  await call('fn_mfin_bank_recon_add_prestart_item', {
    p_reconciliation_id: reconciliationId,
    p_item_date: item.itemDate,
    p_amount: item.amount,
    p_reference: item.reference,
    p_note: item.note,
  }, 'addPrestartItem')
}

export async function voidPrestartItem(reconciliationId: string, prestartItemId: string): Promise<void> {
  await call('fn_mfin_bank_recon_void_prestart_item', {
    p_reconciliation_id: reconciliationId,
    p_prestart_item_id: prestartItemId,
  }, 'voidPrestartItem')
}

export async function submitReconciliation(reconciliationId: string, expectedVersion: number): Promise<WriteResult> {
  const raw = await call('fn_mfin_bank_recon_submit', {
    p_reconciliation_id: reconciliationId,
    p_expected_version: expectedVersion,
  }, 'submitReconciliation')
  return { reconciliationId: str(raw.reconciliationId), status: str(raw.status), version: num(raw.version) }
}

export async function approveReconciliation(reconciliationId: string, expectedVersion: number): Promise<WriteResult> {
  const raw = await call('fn_mfin_bank_recon_approve', {
    p_reconciliation_id: reconciliationId,
    p_expected_version: expectedVersion,
  }, 'approveReconciliation')
  return { reconciliationId: str(raw.reconciliationId), status: str(raw.status), version: num(raw.version) }
}

export async function rejectReconciliation(reconciliationId: string, note: string, expectedVersion: number): Promise<WriteResult> {
  const raw = await call('fn_mfin_bank_recon_reject', {
    p_reconciliation_id: reconciliationId,
    p_note: note,
    p_expected_version: expectedVersion,
  }, 'rejectReconciliation')
  return { reconciliationId: str(raw.reconciliationId), status: str(raw.status), version: num(raw.version) }
}

// ─── Read-side additions: the list, the certificate, the report and its export ─
//
// ⚠️ THE LIST IS A DIRECT SELECT, AND THAT IS DELIBERATE. `bank_reconciliation`
//    has an RLS SELECT policy gated by MFIN_ACC_BANK_RECON READ, so the database
//    filters the rows; the browser asks only for columns it displays. Every
//    write still goes through an RPC.
//
// ⚠️ THE CERTIFICATE'S `verified` FLAG IS THE SERVER'S CONSTANT. The honest check
//    is the comparison this module makes itself: the stored snapshot hash against
//    the hash the server recomputed. A certificate whose two hashes disagree is
//    not presented as verified, whatever the server's flag says.

export interface ReconListItem {
  id: string
  bankAccountId: string | null
  statementId: string | null
  periodStart: string | null
  periodEnd: string | null
  status: string
  difference: number | null
  version: number
  /** When the preparer submitted it for approval; null while it is still a draft. */
  submittedAt: string | null
  approvedAt: string | null
  /**
   * Why an approver sent it back. A rejected reconciliation returns to DRAFT, so a
   * draft that carries a note is a "sent back" one and the preparer needs to read it.
   */
  rejectionNote: string | null
  createdAt: string
}

export interface ReconCertificate {
  reconciliationId: string
  status: string
  approvedBy: string | null
  approvedAt: string | null
  snapshotSha256: string | null
  recomputedSha256: string | null
  /** True only when both hashes exist and agree. Computed here, not read from the server. */
  hashesAgree: boolean
  snapshot: Record<string, unknown> | null
}

export interface ReportColumn {
  key: string
  label: string
  align: 'left' | 'right'
  money: boolean
}

export interface BankReconReport {
  columns: ReportColumn[]
  rows: Record<string, unknown>[]
  currency: string | null
  caption: string | null
}

export interface BankReconReportQuery {
  dateFrom?: string
  dateTo?: string
  asOf?: string
  bankAccountId?: string
  status?: 'DRAFT' | 'SUBMITTED' | 'APPROVED'
}

export const RECON_REPORT_KEY = 'bank-reconciliations'

const toReconListItem = (raw: Record<string, unknown>): ReconListItem => ({
  id: str(raw.id),
  bankAccountId: strOrNull(raw.bank_account_id),
  statementId: strOrNull(raw.statement_id),
  periodStart: strOrNull(raw.period_start),
  periodEnd: strOrNull(raw.period_end),
  status: str(raw.status),
  difference: raw.difference === null || raw.difference === undefined ? null : num(raw.difference),
  version: num(raw.version),
  submittedAt: strOrNull(raw.submitted_at),
  approvedAt: strOrNull(raw.approved_at),
  rejectionNote: strOrNull(raw.rejection_note),
  createdAt: str(raw.created_at),
})

/**
 * Newest period first. A failed read throws; it does not look like "no reconciliations".
 * Carries `statement_id` so the Start-reconciliation screen can mark, from this one read, which
 * statements already have a DRAFT/SUBMITTED/APPROVED reconciliation — no second RPC for that.
 */
export async function listReconciliations(limit = 100): Promise<ReconListItem[]> {
  const { data, error } = await dbFrom('bank_reconciliation')
    .select('id,bank_account_id,statement_id,period_start,period_end,status,difference,version,submitted_at,approved_at,rejection_note,created_at')
    .order('period_end', { ascending: false })
    .limit(limit)
  if (error) {
    logSupabaseError('listReconciliations', error)
    throw new MfinBankReconError('listReconciliations', error)
  }
  return (Array.isArray(data) ? data : []).map((row) => toReconListItem(asRecord(row)))
}

/**
 * Who prepared and who submitted one reconciliation (P06). Read from the RLS-gated row, like the list.
 *
 * ⚠️ PRESENTATION ONLY. The screen uses it to hide Approve from the preparer / submitter and Send back
 *    from the submitter — the same rules `fn_mfin_bank_recon_approve` / `_reject` enforce (RCN-008),
 *    which stay the authority. A failed read throws; the screen then offers the controls and lets the
 *    server refuse, rather than hiding them on a guess.
 */
export async function getReconciliationActors(reconciliationId: string): Promise<{ preparedBy: string | null; submittedBy: string | null }> {
  const { data, error } = await dbFrom('bank_reconciliation')
    .select('id,prepared_by,submitted_by')
    .eq('id', reconciliationId)
    .maybeSingle()
  if (error) {
    logSupabaseError('getReconciliationActors', error)
    throw new MfinBankReconError('getReconciliationActors', error)
  }
  const row = asRecord(data ?? {})
  return { preparedBy: strOrNull(row.prepared_by), submittedBy: strOrNull(row.submitted_by) }
}

export async function getReconciliationCertificate(reconciliationId: string): Promise<ReconCertificate> {
  const raw = await call('fn_mfin_bank_recon_certificate', { p_reconciliation_id: reconciliationId }, 'getReconciliationCertificate')
  const stored = strOrNull(raw.snapshotSha256)
  const recomputed = strOrNull(raw.recomputedSha256)
  const snapshot = raw.snapshot && typeof raw.snapshot === 'object' && !Array.isArray(raw.snapshot)
    ? raw.snapshot as Record<string, unknown>
    : null
  return {
    reconciliationId: str(raw.reconciliationId),
    status: str(raw.status),
    approvedBy: strOrNull(raw.approvedBy),
    approvedAt: strOrNull(raw.approvedAt),
    snapshotSha256: stored,
    recomputedSha256: recomputed,
    hashesAgree: stored !== null && recomputed !== null && stored === recomputed,
    snapshot,
  }
}

export function toReconEvent(raw: Record<string, unknown>): ReconEvent {
  return {
    eventId: str(raw.eventId),
    action: str(raw.action),
    actor: str(raw.actor),
    at: str(raw.at),
    payload: asRecord(raw.payload),
  }
}

/**
 * P06 G2 — the full chronological audit trail of one reconciliation, oldest first (the
 * server's own ordering; this function does not re-sort). A plain RPC wrapper like the
 * others above, EXCEPT the server returns a bare jsonb ARRAY, not an object — `call()`'s
 * `asRecord` would silently flatten that to `{}`, so this reads `data` directly instead.
 */
export async function getReconciliationHistory(reconciliationId: string): Promise<ReconEvent[]> {
  const { data, error } = await dbRpc('fn_mfin_bank_recon_history', { p_reconciliation_id: reconciliationId })
  if (error) {
    if (isPermissionDenied(error)) throw new MfinBankReconHistoryUnauthorizedError()
    if (isMissingFunction(error)) throw new MfinBankReconHistoryUnavailableError()
    logSupabaseError('getReconciliationHistory', error)
    throw new MfinBankReconError('getReconciliationHistory', error)
  }
  return asArray(data).map(toReconEvent)
}

function toReport(raw: Record<string, unknown>): BankReconReport {
  const columns = asArray(raw.columns).map((c) => ({
    key: str(c.key),
    label: str(c.label),
    align: c.align === 'right' ? 'right' as const : 'left' as const,
    money: c.money === true,
  }))
  return {
    columns,
    rows: asArray(raw.rows),
    currency: strOrNull(raw.currency),
    caption: strOrNull(raw.caption),
  }
}

/** Only the keys the report reads; undefined and empty values are not sent. */
function reportArgs(query: BankReconReportQuery): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const key of ['dateFrom', 'dateTo', 'asOf', 'bankAccountId', 'status'] as const) {
    const value = query[key]
    if (value !== undefined && value !== '') out[key] = value
  }
  return out
}

export async function getBankReconReport(query: BankReconReportQuery): Promise<BankReconReport> {
  return toReport(await call('fn_mfin_bank_recon_report', { p_query: reportArgs(query) }, 'getBankReconReport'))
}

/**
 * The same figures through the export routine, which writes an audit event and
 * requires DOWNLOAD. The screen calls it only for a user who holds that grant.
 */
export async function exportBankReconReport(query: BankReconReportQuery): Promise<BankReconReport> {
  const { data, error } = await dbRpc('fn_mfin_report_export', {
    p_report_key: RECON_REPORT_KEY,
    p_query: reportArgs(query),
  })
  if (error) {
    logSupabaseError('exportBankReconReport', error)
    throw new MfinBankReconError('exportBankReconReport', error)
  }
  return toReport(asRecord(data))
}
