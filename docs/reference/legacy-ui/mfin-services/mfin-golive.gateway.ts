/**
 * Go-live operations (20260930236000): close / reopen a period, manual
 * journals, and the opening trial balance's status.
 *
 * ⚠️ The same rules as every gateway in this folder: the server decides, the
 *    payload keys are exactly the contract's (unknown keys are refused), amounts
 *    travel as the strings the user typed, and a refusal keeps the server's own
 *    sentence ("Accounting period Sep 2026 is closed…").
 */

import { dbRpc } from '../../../lib/db'
import { normalizeName } from './text-normalize'
import { isUuid } from './mfin-invoice.gateway'
import { LifecycleRpcError, toLifecycleError } from './mfin-lifecycle.gateway'

export interface ManualJournalLineInput {
  accountCode: string
  debit?: string
  credit?: string
  description?: string
  projectCode?: string
  /** For accounts that require a customer / vendor dimension (customer_required / vendor_required). */
  customerCode?: string
  vendorCode?: string
}

export interface OpeningBalanceLineInput {
  accountCode: string
  debit?: string
  credit?: string
}

export interface OpeningBalanceStatus {
  posted: boolean
  journalNumber: string | null
  asOfDate: string | null
  /** Credit − debit on 3900. Zero once the trial balance and open items agree. */
  openingEquityBalance: string
  openReceivables: string
  openPayables: string
  balanced: boolean
}

function clean(value: string | undefined): string | undefined {
  const t = (value ?? '').trim()
  return t === '' ? undefined : t
}

async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await dbRpc(fn, args)
  if (error) throw toLifecycleError(fn, error)
  return data as T
}

export const mfinGoLiveGateway = {
  async closePeriod(accountingPeriodId: string, reason?: string): Promise<void> {
    const payload: Record<string, string> = { accountingPeriodId }
    const r = clean(reason)
    if (r) payload.reason = r
    await call('fn_mfin_close_period', { p_payload: payload })
  },

  /** OPEN -> SOFT_CLOSED (20261013190000). Only an entry flagged isAdjustment posts afterward. */
  async softClosePeriod(accountingPeriodId: string, reason?: string): Promise<void> {
    const payload: Record<string, string> = { accountingPeriodId }
    const r = clean(reason)
    if (r) payload.reason = r
    await call('fn_mfin_soft_close_period', { p_payload: payload })
  },

  async reopenPeriod(accountingPeriodId: string, reason: string): Promise<void> {
    const r = clean(reason)
    if (!r) throw new LifecycleRpcError('Say why the period is being reopened — it is recorded.')
    await call('fn_mfin_reopen_period', { p_payload: { accountingPeriodId, reason: r } })
  },

  async createManualJournal(
    header: { journalDate: string; description: string; bookCode?: string; requestId?: string; isAdjustment?: boolean },
    lines: ManualJournalLineInput[],
  ): Promise<{ journalEntryId: string; journalNumber: string }> {
    const description = normalizeName(header.description)
    if (!description) throw new LifecycleRpcError('A journal needs a description.')
    const p_header: Record<string, string> = { description }
    if (clean(header.journalDate)) p_header.journalDate = header.journalDate.trim()
    // The book the journal posts to (else the organization's primary book).
    if (clean(header.bookCode)) p_header.bookCode = header.bookCode!.trim()
    // The form's once-minted key: a retry returns the first journal (239000).
    if (header.requestId && isUuid(header.requestId)) p_header.requestId = header.requestId
    // Only an adjustment-flagged journal posts into a SOFT_CLOSED period (20261013190000).
    if (header.isAdjustment) p_header.isAdjustment = 'true'
    const p_lines = lines.map((l) => {
      const line: Record<string, string> = { accountCode: l.accountCode.trim() }
      for (const k of ['debit', 'credit', 'description', 'projectCode', 'customerCode', 'vendorCode'] as const) {
        const v = clean(l[k])
        if (v) line[k] = v
      }
      return line
    })
    return call('fn_mfin_create_manual_journal', { p_header, p_lines })
  },

  async reverseJournalEntry(journalEntryId: string, reason: string, reversalDate?: string): Promise<void> {
    const r = clean(reason)
    if (!r) throw new LifecycleRpcError('A reason is required to reverse a journal.')
    const payload: Record<string, string> = { journalEntryId, reason: r }
    if (clean(reversalDate)) payload.reversalDate = reversalDate!.trim()
    await call('fn_mfin_reverse_journal_entry', { p_payload: payload })
  },

  /**
   * Records a review of a posting batch (JB-01). APPEND-ONLY: it writes one
   * `posting_batch_review` row and nothing else — no journal is posted, edited or
   * reversed, and the batch's own status stays POSTED. A flagged batch is
   * corrected through a reversal or an adjusting journal, then reviewed again.
   * The server enforces APPROVE, maker-checker, and that REVIEWED needs a
   * balanced batch; its sentence is kept when it refuses.
   */
  async reviewPostingBatch(batchId: string, outcome: 'REVIEWED' | 'FLAGGED', note?: string): Promise<string> {
    const n = clean(note)
    if (outcome === 'FLAGGED' && !n) throw new LifecycleRpcError('Say why the batch is flagged — the reason is recorded.')
    const args: Record<string, unknown> = { p_batch_id: batchId, p_outcome: outcome }
    if (n) args.p_note = n
    return call<string>('fn_mfin_review_posting_batch', args)
  },

  // ⚠️ NO postOpeningBalances HERE ANY MORE. fn_mfin_post_opening_balances took raw journal lines and
  //    checked only that they balanced; C14b-0 revoked it from every client. The opening trial balance
  //    is the staged import type `opening-tb` (import-center.gateway.ts, OpeningBalancesPanel.tsx).

  async getOpeningBalanceStatus(): Promise<OpeningBalanceStatus> {
    const d = await call<Record<string, unknown> | null>('fn_mfin_opening_balance_status', { p_query: {} })
    const s = d ?? {}
    return {
      posted: s.posted === true,
      journalNumber: typeof s.journalNumber === 'string' ? s.journalNumber : null,
      asOfDate: typeof s.asOfDate === 'string' ? s.asOfDate : null,
      openingEquityBalance: String(s.openingEquityBalance ?? '0'),
      openReceivables: String(s.openReceivables ?? '0'),
      openPayables: String(s.openPayables ?? '0'),
      balanced: s.balanced === true,
    }
  },
}
