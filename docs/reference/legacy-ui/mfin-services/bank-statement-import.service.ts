import { dbRpc } from '../../../lib/db'
import { logSupabaseError } from '../../../lib/supabase-error'
import { describeDbError } from '../ai/services/app-error-codes'
import { MAX_IMPORT_ROWS, type ServerStatementRow } from './bank-statement-import'

/**
 * Bank statement import — the one call to `fn_mfin_import_bank_statement`.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ A DRY RUN WRITES NOTHING; A REAL RUN CANNOT BE UNDONE FROM HERE.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * With `dryRun: true` the function validates every row and reports what would
 * happen without creating a statement. With `dryRun: false` it creates the
 * import job, the statement and its lines. There is no un-import function in the
 * database, so the screen runs a dry run first and asks for an explicit
 * confirmation before the real one. This module does not enforce that order —
 * the screen does — but it refuses to send more rows than the server accepts.
 *
 * ⚠️ THE SERVER IS THE VALIDATOR. It re-checks the caller's right to create
 *    statements in this organization, that the bank account exists, belongs to
 *    the company and is active, and every row. A failed call throws; it never
 *    resolves to a result that looks like "nothing to import".
 */

export interface ImportRowResult {
  rowNumber: number
  status: string
  issues: string[]
  warnings: string[]
}

export interface ImportOutcome {
  jobId: string | null
  dryRun: boolean
  statementId: string | null
  total: number
  created: number
  valid: number
  rejected: number
  periodFrom: string | null
  periodTo: string | null
  rows: ImportRowResult[]
}

export class MfinStatementImportError extends Error {
  readonly code: string | null
  readonly retryable: boolean

  constructor(message: string, code: string | null = null, retryable = false) {
    super(message)
    this.name = 'MfinStatementImportError'
    this.code = code
    this.retryable = retryable
  }
}

type Raw = Record<string, unknown>

const num = (value: unknown): number => {
  const n = typeof value === 'number' ? value : Number(value ?? 0)
  return Number.isFinite(n) ? n : 0
}
const strOrNull = (value: unknown): string | null => (value === null || value === undefined || value === '' ? null : String(value))

/** Issues arrive as text or as `{ message }`; show either as text. */
const messageList = (value: unknown): string[] => (Array.isArray(value) ? value : []).map((entry) => {
  if (typeof entry === 'string') return entry
  if (entry && typeof entry === 'object') {
    const e = entry as Raw
    return String(e.message ?? e.issue ?? JSON.stringify(entry))
  }
  return String(entry)
})

export function toImportOutcome(raw: Raw): ImportOutcome {
  const rows = (Array.isArray(raw.rows) ? raw.rows : []).map((r) => {
    const row = (r && typeof r === 'object' ? r : {}) as Raw
    return {
      rowNumber: num(row.rowNumber),
      status: String(row.status ?? ''),
      issues: messageList(row.issues),
      warnings: messageList(row.warnings),
    }
  })
  return {
    jobId: strOrNull(raw.jobId),
    dryRun: raw.dryRun === true,
    statementId: strOrNull(raw.statementId),
    total: num(raw.total),
    created: num(raw.created),
    valid: num(raw.valid),
    rejected: num(raw.rejected),
    periodFrom: strOrNull(raw.periodFrom),
    periodTo: strOrNull(raw.periodTo),
    rows,
  }
}

export interface ImportRequest {
  fileName: string
  bankAccountCode: string
  rows: ServerStatementRow[]
  dryRun: boolean
  openingBalance: number | null
  closingBalance: number | null
}

export async function importBankStatement(request: ImportRequest): Promise<ImportOutcome> {
  if (request.rows.length === 0) throw new MfinStatementImportError('There are no rows to import.')
  if (request.rows.length > MAX_IMPORT_ROWS) {
    throw new MfinStatementImportError(`At most ${MAX_IMPORT_ROWS.toLocaleString('en-US')} rows can be imported at once; this file has ${request.rows.length.toLocaleString('en-US')}. Split it.`)
  }
  if (request.bankAccountCode.trim() === '') throw new MfinStatementImportError('Choose a bank account first.')

  const { data, error } = await dbRpc('fn_mfin_import_bank_statement', {
    p_file_name: request.fileName,
    p_bank_account_code: request.bankAccountCode,
    p_rows: request.rows,
    p_dry_run: request.dryRun,
    p_opening_balance: request.openingBalance,
    p_closing_balance: request.closingBalance,
  })
  if (error) {
    logSupabaseError(request.dryRun ? 'Checking a bank statement import' : 'Importing a bank statement', error)
    const described = describeDbError(error)
    throw new MfinStatementImportError(described.message, described.code, described.retryable)
  }
  return toImportOutcome((data && typeof data === 'object' ? data : {}) as Raw)
}
