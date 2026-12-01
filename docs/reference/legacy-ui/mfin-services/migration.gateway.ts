/**
 * THE MIGRATION RUN (C14b-4 / C14b-5) AND THE ACCOUNT CROSSWALK (C14b-2).
 *
 * One run per book: a cut-over date, the source system's control totals typed
 * by a person, the source trial balance (old account codes), and a LIVE Compare
 * of MFin against all of it. Completion is explicit and locks the book's
 * opening imports; reopening needs APPROVE and a reason.
 *
 * ⚠️ THE SERVER DECIDES EVERY RULE SHOWN HERE. Who may complete with
 *    differences, whether the signer committed opening imports in this run,
 *    whether a note is required — the screen offers and explains, the server
 *    refuses with its own sentence, and this file passes that sentence through.
 *
 * ⚠️ EVERY CHANGE SENDS `expectedVersion`. A run edited by someone else since
 *    it was loaded is refused (40001) and has to be reloaded, never overwritten.
 */

import { dbRpc } from '../../../lib/db'
import { toImportCenterError } from './import-center.gateway'
import { ImportFileError, type SourceInspection } from './import-etl'

async function call(fn: string, payloadName: 'p_payload' | 'p_query', payload: Record<string, unknown>): Promise<Record<string, unknown>> {
  const { data, error } = await dbRpc(fn, { [payloadName]: payload })
  if (error) throw toImportCenterError(fn, error)
  return (data ?? {}) as Record<string, unknown>
}

function str(v: unknown): string | null { return typeof v === 'string' ? v : null }
function amount(v: unknown): string | null { return v === null || v === undefined ? null : String(v) }

// ── Crosswalk ───────────────────────────────────────────────────────────────

export type CrosswalkStatus = 'MAPPED' | 'UNMAPPED' | 'IGNORED'

export interface CrosswalkEntry {
  entryId: string
  sourceCode: string
  sourceName: string | null
  status: CrosswalkStatus
  accountCode: string | null
  accountName: string | null
  note: string | null
  version: number
  /** Review queue only: UNMAPPED, or ACCOUNT_NO_LONGER_POSTABLE. */
  reason?: string | null
}

function toEntry(raw: unknown): CrosswalkEntry {
  const x = (raw ?? {}) as Record<string, unknown>
  return {
    entryId: String(x.entryId), sourceCode: String(x.sourceCode), sourceName: str(x.sourceName),
    status: (str(x.status) ?? 'UNMAPPED') as CrosswalkStatus, accountCode: str(x.accountCode), accountName: str(x.accountName),
    note: str(x.note), version: Number(x.version ?? 0), reason: str(x.reason),
  }
}

export interface CrosswalkEntryInput {
  sourceCode: string
  sourceName?: string
  /** Required when MAPPED; omitted for UNMAPPED / IGNORED. */
  accountCode?: string
  status?: CrosswalkStatus
  note?: string
  /** For an existing entry. */
  expectedVersion?: number
}

// ── Run ─────────────────────────────────────────────────────────────────────

export type MigrationStatus = 'IN_PROGRESS' | 'COMPLETED'

export interface MigrationRun {
  runId: string
  bookCode: string | null
  cutoverDate: string
  status: MigrationStatus
  version: number
  sourceTotals: { tbDebits: string | null; tbCredits: string | null; arTotal: string | null; apTotal: string | null }
  sourceTbLines: number
  completedAt: string | null
  completedBy: string | null
  completionNote: string | null
  signedOffWithDifferences: boolean | null
  reopenCount: number
  reopenReason: string | null
}

export function toRun(raw: unknown): MigrationRun {
  const x = (raw ?? {}) as Record<string, unknown>
  const t = (x.sourceTotals ?? {}) as Record<string, unknown>
  return {
    runId: String(x.runId), bookCode: str(x.bookCode), cutoverDate: String(x.cutoverDate ?? x.cutover_date),
    status: (str(x.status) ?? 'IN_PROGRESS') as MigrationStatus, version: Number(x.version ?? 0),
    sourceTotals: { tbDebits: amount(t.tbDebits), tbCredits: amount(t.tbCredits), arTotal: amount(t.arTotal), apTotal: amount(t.apTotal) },
    sourceTbLines: Number(x.sourceTbLines ?? 0),
    completedAt: str(x.completed_at), completedBy: str(x.completed_by), completionNote: str(x.completion_note),
    signedOffWithDifferences: typeof x.signed_off_with_differences === 'boolean' ? x.signed_off_with_differences : null,
    reopenCount: Number(x.reopen_count ?? 0), reopenReason: str(x.reopen_reason),
  }
}

export interface CompareAccount { accountCode: string; accountName: string | null; mfin: string; source: string; difference: string }

export interface MigrationCompare {
  allZero: boolean
  cutoverDate: string
  computedAt: string | null
  a: { pass: boolean; sourceTbGiven: boolean; accounts: CompareAccount[]; unmapped: { sourceCode: string; sourceName: string | null; balance: string; crosswalk: string }[]; totalAbsoluteDifference: string }
  b: { pass: boolean; openItems: string; controlBalance1100: string; sourceTyped: string | null }
  c: { pass: boolean; openItems: string; controlBalance2000: string; sourceTyped: string | null }
  d: { pass: boolean; balance3900: string }
  e: { pass: boolean; mfinDebits: string; mfinCredits: string; sourceFileDebits: string; sourceFileCredits: string; sourceTypedDebits: string | null; sourceTypedCredits: string | null }
}

export function toCompare(raw: unknown): MigrationCompare {
  const x = (raw ?? {}) as Record<string, unknown>
  const checks = (x.checks ?? {}) as Record<string, Record<string, unknown>>
  const a = checks.a ?? {}, b = checks.b ?? {}, c = checks.c ?? {}, d = checks.d ?? {}, e = checks.e ?? {}
  const n = (v: unknown) => String(v ?? 0)
  return {
    allZero: x.allZero === true, cutoverDate: String(x.cutoverDate ?? ''), computedAt: str(x.computedAt),
    a: {
      pass: a.pass === true, sourceTbGiven: a.sourceTbGiven === true,
      accounts: (Array.isArray(a.accounts) ? a.accounts : []).map((r) => {
        const y = r as Record<string, unknown>
        return { accountCode: String(y.accountCode), accountName: str(y.accountName), mfin: n(y.mfin), source: n(y.source), difference: n(y.difference) }
      }),
      unmapped: (Array.isArray(a.unmapped) ? a.unmapped : []).map((r) => {
        const y = r as Record<string, unknown>
        return { sourceCode: String(y.sourceCode), sourceName: str(y.sourceName), balance: n(y.balance), crosswalk: String(y.crosswalk ?? '') }
      }),
      totalAbsoluteDifference: n(a.totalAbsoluteDifference),
    },
    b: { pass: b.pass === true, openItems: n(b.openItems), controlBalance1100: n(b.controlBalance1100), sourceTyped: amount(b.sourceTyped) },
    c: { pass: c.pass === true, openItems: n(c.openItems), controlBalance2000: n(c.controlBalance2000), sourceTyped: amount(c.sourceTyped) },
    d: { pass: d.pass === true, balance3900: n(d.balance3900) },
    e: {
      pass: e.pass === true, mfinDebits: n(e.mfinDebits), mfinCredits: n(e.mfinCredits), sourceFileDebits: n(e.sourceFileDebits),
      sourceFileCredits: n(e.sourceFileCredits), sourceTypedDebits: amount(e.sourceTypedDebits), sourceTypedCredits: amount(e.sourceTypedCredits),
    },
  }
}

export interface SourceTbLine { sourceCode: string; sourceName?: string; debit?: string; credit?: string }

function clean(v: string | undefined | null): string | undefined {
  const t = (v ?? '').trim()
  return t === '' ? undefined : t
}

const SOURCE_CODE_HEADERS = ['account code', 'accountcode', 'code', 'account no', 'account number', 'account #', 'ledger code', 'old code']
const SOURCE_NAME_HEADERS = ['account name', 'name', 'account', 'particulars', 'ledger name', 'description']
const DEBIT_HEADERS = ['debit', 'dr', 'debit amount']
const CREDIT_HEADERS = ['credit', 'cr', 'credit amount']

/**
 * The source trial balance from a file: an old code column, optionally a name,
 * and debit / credit. Zero lines are dropped; nothing else is interpreted — the
 * server refuses a malformed amount by line.
 */
export function sourceTbLinesFrom(inspection: SourceInspection): SourceTbLine[] {
  const names = inspection.columns.map((c) => c.name.trim().toLowerCase())
  const find = (wanted: string[]) => names.findIndex((n) => wanted.includes(n))
  const code = find(SOURCE_CODE_HEADERS)
  const name = find(SOURCE_NAME_HEADERS.filter((h) => h !== 'account' || code >= 0))
  const debit = find(DEBIT_HEADERS)
  const credit = find(CREDIT_HEADERS)
  if (code < 0 || (debit < 0 && credit < 0)) {
    throw new ImportFileError('The source trial balance needs an old account code column ("Account Code") and "Debit" and/or "Credit" columns.')
  }
  const zero = (v: string) => v === '' || /^0+(\.0+)?$/.test(v)
  return inspection.rows
    .map((r) => ({
      sourceCode: (r[code] ?? '').trim(),
      sourceName: name >= 0 && name !== code ? (r[name] ?? '').trim() : '',
      debit: debit >= 0 ? (r[debit] ?? '').trim() : '',
      credit: credit >= 0 ? (r[credit] ?? '').trim() : '',
    }))
    .filter((l) => l.sourceCode !== '' && !(zero(l.debit) && zero(l.credit)))
    .map((l) => ({
      sourceCode: l.sourceCode,
      ...(l.sourceName ? { sourceName: l.sourceName } : {}),
      ...(zero(l.debit) ? {} : { debit: l.debit }),
      ...(zero(l.credit) ? {} : { credit: l.credit }),
    }))
}

export const migrationGateway = {
  // Crosswalk
  async crosswalk(): Promise<CrosswalkEntry[]> {
    const d = await call('fn_mfin_crosswalk_list', 'p_query', { pageSize: 500 })
    return (Array.isArray(d.rows) ? d.rows : []).map(toEntry)
  },
  async reviewQueue(): Promise<CrosswalkEntry[]> {
    const d = await call('fn_mfin_crosswalk_review_queue', 'p_query', {})
    return (Array.isArray(d.rows) ? d.rows : []).map(toEntry)
  },
  /** All entries or none (C14b-2). */
  async saveCrosswalk(entries: CrosswalkEntryInput[]): Promise<CrosswalkEntry[]> {
    const payload = entries.map((e) => {
      const out: Record<string, unknown> = { sourceCode: e.sourceCode.trim() }
      if (clean(e.sourceName)) out.sourceName = clean(e.sourceName)
      if (clean(e.accountCode)) out.accountCode = clean(e.accountCode)
      if (e.status) out.status = e.status
      if (clean(e.note)) out.note = clean(e.note)
      if (e.expectedVersion !== undefined) out.expectedVersion = e.expectedVersion
      return out
    })
    const d = await call('fn_mfin_crosswalk_save', 'p_payload', { entries: payload })
    return (Array.isArray(d.rows) ? d.rows : []).map(toEntry)
  },

  // Run
  /** The run of the primary book, or null when none has been started. */
  async getRun(): Promise<{ run: MigrationRun | null; unmappedSourceCodes: number }> {
    const d = await call('fn_mfin_migration_get', 'p_query', {})
    const progress = (d.progress ?? {}) as Record<string, unknown>
    return { run: d.run ? toRun(d.run) : null, unmappedSourceCodes: Number(progress.sourceCodesWithoutMapping ?? 0) }
  },
  async start(cutoverDate: string, requestId?: string): Promise<MigrationRun> {
    const payload: Record<string, unknown> = { cutoverDate: cutoverDate.trim() }
    if (requestId) payload.requestId = requestId
    return toRun(await call('fn_mfin_migration_start', 'p_payload', payload))
  },
  /** Typed control totals and/or the cut-over date. Only the keys given change. */
  async update(run: Pick<MigrationRun, 'runId' | 'version'>, change: {
    cutoverDate?: string; sourceTbDebits?: string; sourceTbCredits?: string; sourceArTotal?: string; sourceApTotal?: string
  }): Promise<MigrationRun> {
    const payload: Record<string, unknown> = { runId: run.runId, expectedVersion: run.version }
    for (const [k, v] of Object.entries(change)) if (clean(v)) payload[k] = clean(v)
    return toRun(await call('fn_mfin_migration_update', 'p_payload', payload))
  },
  async setSourceTb(run: Pick<MigrationRun, 'runId' | 'version'>, lines: SourceTbLine[]): Promise<MigrationRun> {
    const payload = lines.map((l) => {
      const out: Record<string, string> = { sourceCode: l.sourceCode.trim() }
      for (const k of ['sourceName', 'debit', 'credit'] as const) if (clean(l[k])) out[k] = clean(l[k]) as string
      return out
    })
    return toRun(await call('fn_mfin_migration_set_source_tb', 'p_payload', { runId: run.runId, expectedVersion: run.version, lines: payload }))
  },
  async compare(runId: string): Promise<MigrationCompare> {
    return toCompare(await call('fn_mfin_migration_compare', 'p_query', { runId }))
  },
  /** Exactly 0.00: IMPORT suffices. Any difference: APPROVE, a note, and a signer who committed no opening import in the run. */
  async complete(run: Pick<MigrationRun, 'runId' | 'version'>, note?: string): Promise<MigrationRun> {
    const payload: Record<string, unknown> = { runId: run.runId, expectedVersion: run.version }
    if (clean(note)) payload.note = clean(note)
    return toRun(await call('fn_mfin_migration_complete', 'p_payload', payload))
  },
  async reopen(run: Pick<MigrationRun, 'runId' | 'version'>, reason: string): Promise<MigrationRun> {
    return toRun(await call('fn_mfin_migration_reopen', 'p_payload', { runId: run.runId, expectedVersion: run.version, reason: reason.trim() }))
  },
}
