import { dbRpc } from '../../../lib/db'
import { logSupabaseError, safeServerMessage } from '../../../lib/supabase-error'

/**
 * Payroll run posting to the ledger (supabase/ats-adoption/76_payroll_ledger_posting_PROPOSED.sql, interface
 * MFIN_PAYROLL_POSTING; the run listing is file 82c). Preview, post, exclude and reverse are all decided by the
 * database — the journal lines, the errors, the dates, the amounts. This file sends the caller's request and shows
 * the server's own sentence; it never computes a total or decides whether a run is ready.
 *
 * ⚠️ fn_mfin_payroll_* NAMES NEED NO ENTRY IN src/lib/db.ts; every `fn_mfin_*` name already resolves to the `mfin`
 *    schema through the prefix rule in `domainOfFunction`.
 */

async function call<T>(operation: string, fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await dbRpc(fn, args)
  if (error) { logSupabaseError(operation, error); throw error }
  return data as T
}

const n = (v: unknown) => Number(v ?? 0)

export type PostingState = 'POSTED' | 'EXCLUDED' | 'REVERSED' | 'NOT_POSTED'

export interface RunPosting {
  id: string
  status: 'POSTED' | 'REVERSED'
  journal_entry_id: string
  journal_number: string | null
  posting_date: string
  date_reason: string | null
  total_debit: number
  total_credit: number
  posted_by: string
  posted_at: string
  reversed_by: string | null
  reversed_at: string | null
  reversal_reason: string | null
}

export interface RunExclusion {
  reason: string
  excluded_by: string
  excluded_at: string
}

export interface PostablePayrollRun {
  run_id: string
  payroll_month: string
  period_start: string
  period_end: string
  run_status: string
  currency_code: string | null
  legal_entity_id: string | null
  entity_code: string | null
  payslips: number
  gross_pay: number
  net_pay: number
  posting_state: PostingState
  posting: RunPosting | null
  exclusion: RunExclusion | null
  can_post: boolean
  can_exclude: boolean
  can_reverse: boolean
}

export const listPostablePayrollRuns = (payrollMonth: string | null = null) =>
  call<{ rows?: PostablePayrollRun[] }>('listPostablePayrollRuns', 'fn_mfin_payroll_runs', { p_payroll_month: payrollMonth })
    .then((r) => (r.rows ?? []).map((row) => ({ ...row, gross_pay: n(row.gross_pay), net_pay: n(row.net_pay),
      posting: row.posting ? { ...row.posting, total_debit: n(row.posting.total_debit), total_credit: n(row.posting.total_credit) } : null })))

export type PreviewStatus = 'READY' | 'BLOCKED' | 'EXCLUDED' | 'POSTED'
export interface PreviewError { code: string; message: string }
export interface PreviewJournalLine { account_code: string; account_name: string; description: string; debit: number; credit: number }
export interface PreviewDetailLine { role_code: string; statutory_code: string | null; deduction_type: string | null; payslip_id: string; employee_id: string; source_kind: string; source_line_id: string | null; debit: number; credit: number; account_id: string | null }

export interface PostPreview {
  status: PreviewStatus
  run_id: string
  errors: PreviewError[]
  posting_date: string | null
  currency: string | null
  entity: { id: string | null; code: string | null } | null
  period: { id: string | null; name: string | null } | null
  book_id?: string | null
  journal: { lines: PreviewJournalLine[]; total_debit: number; total_credit: number } | null
  detail?: PreviewDetailLine[]
  // Fields returned when the run is already posted (status POSTED) or excluded (status EXCLUDED).
  posting_id?: string
  journal_entry_id?: string
  total_debit?: number
  total_credit?: number
  line_count?: number
  reason?: string
}

export const previewPayrollPosting = (runId: string, postingDate: string | null = null, detail = false) =>
  call<PostPreview>('previewPayrollPosting', 'fn_mfin_payroll_post_preview', { p_run_id: runId, p_posting_date: postingDate, p_detail: detail })
    .then((r): PostPreview => ({
      ...r,
      journal: r.journal ? { lines: (r.journal.lines ?? []).map((l) => ({ ...l, debit: n(l.debit), credit: n(l.credit) })), total_debit: n(r.journal.total_debit), total_credit: n(r.journal.total_credit) } : null,
      detail: r.detail?.map((d) => ({ ...d, debit: n(d.debit), credit: n(d.credit) })),
    }))

export interface PostResult { posting_id: string; journal_entry_id: string; journal_number: string; total_debit: number; line_count: number; posting_date: string; already_posted: boolean }

export const postPayrollRun = (runId: string, postingDate: string | null, reason: string | null) =>
  call<PostResult>('postPayrollRun', 'fn_mfin_payroll_post_run', { p_run_id: runId, p_posting_date: postingDate, p_reason: reason })
    .then((r) => ({ ...r, total_debit: n(r.total_debit) }))

export interface ReversalResult { posting_id: string; reversal_journal_number: string; reversal_date: string }

export const reversePayrollPosting = (runId: string, reversalDate: string, reason: string) =>
  call<ReversalResult>('reversePayrollPosting', 'fn_mfin_payroll_reverse_posting', { p_run_id: runId, p_reversal_date: reversalDate, p_reason: reason })

export interface ExcludeResult { run_id: string; excluded: true; reason: string }

export const excludePayrollRun = (runId: string, reason: string) =>
  call<ExcludeResult>('excludePayrollRun', 'fn_mfin_payroll_exclude_run', { p_run_id: runId, p_reason: reason })

/** Our own refusal sentences (23514, 42501, P0002) pass through; anything else is the fallback. */
export function payrollPostingMessage(error: unknown, fallback: string): string {
  return safeServerMessage(error, fallback)
}
