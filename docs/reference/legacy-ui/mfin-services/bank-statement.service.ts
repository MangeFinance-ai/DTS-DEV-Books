import { dbFrom } from '../../../lib/db'
import { logSupabaseError } from '../../../lib/supabase-error'
import { getBankBookBalance } from './bank-account.service'
import type { MfinPage } from './mfin-contracts'

/**
 * Bank statements — Accounting > Bank Statements.
 *
 * ⚠️ READ-ONLY IN THIS PHASE. Matching and reconciliation (deciding a line is
 *    MATCHED or IGNORED) are a later phase; this screen lists lines with their
 *    existing status and does not offer to change it. See `BankStatementScreen`'s
 *    own note for the exact copy shown instead of a dead button.
 *
 * `bank_statement` / `bank_statement_line` are plain readable tables (no
 * encrypted columns here, unlike `bank_account`) — a direct select is fine.
 */

export interface BankStatementRecord {
  id: string
  organizationId: number
  bankAccountId: string
  periodFrom: string
  periodTo: string
  openingBalance: number
  closingBalance: number
  sourceFileName: string | null
  lineCount: number
  status: string
  importedBy: string | null
  importedAt: string | null
}

const STATEMENT_COLUMNS = [
  'id', 'organization_id', 'bank_account_id', 'period_from', 'period_to',
  'opening_balance', 'closing_balance', 'source_file_name', 'line_count', 'status',
  'imported_by', 'imported_at',
].join(', ')

function toStatement(row: Record<string, unknown>): BankStatementRecord {
  return {
    id: String(row.id),
    organizationId: Number(row.organization_id),
    bankAccountId: String(row.bank_account_id),
    periodFrom: String(row.period_from ?? ''),
    periodTo: String(row.period_to ?? ''),
    openingBalance: Number(row.opening_balance ?? 0),
    closingBalance: Number(row.closing_balance ?? 0),
    sourceFileName: row.source_file_name === null ? null : String(row.source_file_name),
    lineCount: Number(row.line_count ?? 0),
    status: String(row.status ?? ''),
    importedBy: row.imported_by === null ? null : String(row.imported_by),
    importedAt: row.imported_at === null ? null : String(row.imported_at),
  }
}

export async function listBankStatements(): Promise<MfinPage<BankStatementRecord>> {
  const { data, error } = await dbFrom('bank_statement').select(STATEMENT_COLUMNS).order('period_to', { ascending: false })
  if (error) { logSupabaseError('listBankStatements', error); throw error }
  const rows = ((data ?? []) as unknown as Record<string, unknown>[]).map(toStatement)
  return { rows, total: rows.length, page: 1, pageSize: Math.max(rows.length, 1) }
}

export async function getBankStatement(id: string): Promise<BankStatementRecord | null> {
  const { data, error } = await dbFrom('bank_statement').select(STATEMENT_COLUMNS).eq('id', id).maybeSingle()
  if (error) { logSupabaseError('getBankStatement', error); throw error }
  return data ? toStatement(data as unknown as Record<string, unknown>) : null
}

export interface BankStatementLineRecord {
  id: string
  statementId: string
  lineNumber: number
  postingDate: string
  description: string | null
  reference: string | null
  amount: number
  direction: 'IN' | 'OUT' | string
  runningBalance: number | null
  status: string
  matchedPaymentId: string | null
  matchedReceiptId: string | null
  matchedJournalEntryId: string | null
  ignoreNote: string | null
}

const LINE_COLUMNS = [
  'id', 'statement_id', 'line_number', 'posting_date', 'description', 'reference',
  'amount', 'direction', 'running_balance', 'status',
  'matched_payment_id', 'matched_receipt_id', 'matched_journal_entry_id', 'ignore_note',
].join(', ')

function toLine(row: Record<string, unknown>): BankStatementLineRecord {
  return {
    id: String(row.id),
    statementId: String(row.statement_id),
    lineNumber: Number(row.line_number ?? 0),
    postingDate: String(row.posting_date ?? ''),
    description: row.description === null ? null : String(row.description),
    reference: row.reference === null ? null : String(row.reference),
    amount: Number(row.amount ?? 0),
    direction: String(row.direction ?? ''),
    runningBalance: row.running_balance === null ? null : Number(row.running_balance),
    status: String(row.status ?? ''),
    matchedPaymentId: row.matched_payment_id === null ? null : String(row.matched_payment_id),
    matchedReceiptId: row.matched_receipt_id === null ? null : String(row.matched_receipt_id),
    matchedJournalEntryId: row.matched_journal_entry_id === null ? null : String(row.matched_journal_entry_id),
    ignoreNote: row.ignore_note === null ? null : String(row.ignore_note),
  }
}

export async function listBankStatementLines(statementId: string): Promise<BankStatementLineRecord[]> {
  const { data, error } = await dbFrom('bank_statement_line').select(LINE_COLUMNS)
    .eq('statement_id', statementId).order('line_number', { ascending: true })
  if (error) { logSupabaseError('listBankStatementLines', error); throw error }
  return ((data ?? []) as unknown as Record<string, unknown>[]).map(toLine)
}

/** Book balance (posted journal activity) as of the statement's closing date, for the header diff. */
export async function getStatementBookBalance(bankAccountId: string, asOf: string): Promise<number> {
  return getBankBookBalance(bankAccountId, asOf)
}
