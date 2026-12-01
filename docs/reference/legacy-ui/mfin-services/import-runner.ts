/**
 * TURNING A REVIEWED FILE INTO RECORDS — on the server, in one call.
 *
 * ═════════════════════════════════════════════════════════════════════════════
 * ⚠️ WHAT CHANGED (20260930234000), AND WHY
 * ═════════════════════════════════════════════════════════════════════════════
 *
 * This file used to write row by row through the party gateways
 * (`createCustomer`, `createVendor`, `createMasterDataRecord('project')`). In
 * production that could not work: an import row carries no legal entity, no
 * payment-term id and no control account, the gateways sent all three as NULL,
 * and the NOT NULL columns refused every row with 23502. The browser's verdict
 * was also the only verdict, and history lived in browser memory.
 *
 * `fn_mfin_import_run(entity, fileName, rows, dryRun)` replaces all of that:
 *
 *   · ONE call per file. The server re-validates EVERY row (required, lengths,
 *     booleans, dates, duplicates in file and in the tenant, references) — the
 *     browser preview is a convenience, not the gate.
 *   · Defaults a spreadsheet cannot know are filled from the tenant: its legal
 *     entity, functional currency, NET30 and the 1100 / 2000 control accounts.
 *   · Each row is written in its own subtransaction: a 200-row file with three
 *     bad rows still imports 197, and the three are named. (The old MFIN rule,
 *     kept: "It does NOT mean one bad row rolls back the good ones".)
 *   · The job and every row's outcome are stored (mfin.import_job / import_row),
 *     so history survives a reload and is the same for everyone.
 *   · Permission: CREATE on Import AND on the entity's own screen. Nobody can
 *     import what they could not create by hand.
 *   · A DRY RUN returns the server's verdicts and writes nothing — the Review
 *     step shows those, so "would be created" means what the server will do.
 *
 * ⚠️ STILL NO DIRECT TABLE WRITE FROM THE BROWSER. The organization is never
 *    sent; the server takes it from the session.
 */

import { logSupabaseError } from '../../../lib/supabase-error'
import { dbFrom, dbRpc } from '../../../lib/db'
import type { ImportPreview, PreviewRow } from './import-etl'
import type { ImportEntityCode, ImportIssue, ImportIssueCode } from './import-contract'

export class ImportTargetError extends Error {
  readonly code: string | undefined
  constructor(message: string, code?: string) {
    super(message)
    this.name = 'ImportTargetError'
    this.code = code
  }
}

function toImportError(operation: string, error: unknown): ImportTargetError {
  logSupabaseError(operation, error)
  const e = error as { message?: string; code?: string }
  if (e?.code === 'PGRST202') {
    return new ImportTargetError(
      'Import is not enabled on this database yet (migration 20260930234000 is not applied).', e.code)
  }
  return new ImportTargetError(e?.message?.trim() || 'The import was refused and the server did not say why.', e?.code)
}

// ── What goes to the server ─────────────────────────────────────────────────

/**
 * Every row, as field → value, with blanks left out.
 *
 * ⚠️ ALL rows are sent, including ones the browser already marked rejected: the
 *    server re-derives every verdict and records every row, so the stored job
 *    says what happened to the whole file, not to a pre-filtered part of it.
 */
export function rowsForServer(preview: ImportPreview): Record<string, string>[] {
  return preview.rows.map((row) => {
    const out: Record<string, string> = {}
    for (const [key, value] of Object.entries(row.values)) {
      if (value !== null && value !== undefined && value !== '') out[key] = value
    }
    return out
  })
}

// ── What comes back ─────────────────────────────────────────────────────────

export type ServerRowStatus = 'CREATED' | 'REJECTED' | 'FAILED' | 'VALID'

export interface ServerRowVerdict {
  rowNumber: number
  key: string | null
  status: ServerRowStatus
  issues: ImportIssue[]
  recordId: string | null
}

export interface ServerImportResult {
  jobId: string | null
  dryRun: boolean
  total: number
  created: number
  valid: number
  rejected: number
  failed: number
  rows: ServerRowVerdict[]
}

function toIssue(raw: unknown): ImportIssue {
  const i = (raw ?? {}) as { code?: string; fieldKey?: string | null; message?: string }
  return {
    code: (i.code ?? 'INVALID_VALUE') as ImportIssueCode,
    fieldKey: i.fieldKey ?? null,
    message: i.message ?? 'The server refused this row.',
  }
}

function toServerResult(data: unknown): ServerImportResult {
  const d = (data ?? {}) as Record<string, unknown>
  const rows = Array.isArray(d.rows) ? d.rows : []
  return {
    jobId: typeof d.jobId === 'string' ? d.jobId : null,
    dryRun: d.dryRun === true,
    total: Number(d.total ?? rows.length),
    created: Number(d.created ?? 0),
    valid: Number(d.valid ?? 0),
    rejected: Number(d.rejected ?? 0),
    failed: Number(d.failed ?? 0),
    rows: rows.map((raw) => {
      const r = raw as Record<string, unknown>
      return {
        rowNumber: Number(r.rowNumber),
        key: typeof r.key === 'string' ? r.key : null,
        status: String(r.status) as ServerRowStatus,
        issues: Array.isArray(r.issues) ? r.issues.map(toIssue) : [],
        recordId: typeof r.recordId === 'string' ? r.recordId : null,
      }
    }),
  }
}

/** The one call. `dryRun` validates and writes nothing. */
export async function runServerImport(
  entity: ImportEntityCode,
  fileName: string,
  preview: ImportPreview,
  options: { dryRun: boolean },
): Promise<ServerImportResult> {
  const { data, error } = await dbRpc('fn_mfin_import_run', {
    p_entity: entity,
    p_file_name: fileName,
    p_rows: rowsForServer(preview),
    p_dry_run: options.dryRun,
  })
  if (error) throw toImportError('fn_mfin_import_run', error)
  return toServerResult(data)
}

/**
 * The preview, with the SERVER's verdict folded in. A row the server rejects is
 * rejected here with the server's reasons added; a row only the browser
 * objected to keeps its own reasons (the server will refuse it the same way).
 */
export function withServerVerdicts(preview: ImportPreview, check: ServerImportResult | null): ImportPreview {
  if (!check) return preview
  const byRow = new Map(check.rows.map((r) => [r.rowNumber, r]))
  const rows: PreviewRow[] = preview.rows.map((row) => {
    const verdict = byRow.get(row.rowNumber)
    if (!verdict || verdict.status !== 'REJECTED') return row
    const known = new Set(row.issues.map((i) => `${i.code}:${i.fieldKey ?? ''}`))
    const extra = verdict.issues.filter((i) => !known.has(`${i.code}:${i.fieldKey ?? ''}`))
    return { ...row, issues: [...row.issues, ...extra], status: 'rejected' }
  })
  return {
    template: preview.template,
    rows,
    counts: {
      total: rows.length,
      valid: rows.filter((r) => r.status === 'valid').length,
      warning: rows.filter((r) => r.status === 'warning').length,
      rejected: rows.filter((r) => r.status === 'rejected').length,
    },
  }
}

// ── Results, in the screen's vocabulary ─────────────────────────────────────

export interface ImportRowOutcome {
  rowNumber: number
  key: string | null
  outcome: 'created' | 'skipped' | 'failed'
  reason?: string
}

export interface ImportRunResult {
  jobId: string | null
  created: number
  skipped: number
  failed: number
  warnings: number
  rows: ImportRowOutcome[]
}

export function toRunResult(server: ServerImportResult): ImportRunResult {
  return {
    jobId: server.jobId,
    created: server.created,
    skipped: server.rejected,
    failed: server.failed,
    warnings: 0,
    rows: server.rows.map((r) => ({
      rowNumber: r.rowNumber,
      key: r.key,
      outcome: r.status === 'CREATED' ? 'created' : r.status === 'FAILED' ? 'failed' : 'skipped',
      reason: r.issues.length > 0 ? r.issues.map((i) => i.message).join(' ') : undefined,
    })),
  }
}

export function notImportedCsv(result: ImportRunResult): string {
  const escape = (value: string): string =>
    /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value
  const lines = ['Row,Key,Outcome,Reason']
  for (const row of result.rows) {
    if (row.outcome === 'created') continue
    lines.push([
      String(row.rowNumber), escape(row.key ?? ''), row.outcome, escape(row.reason ?? ''),
    ].join(','))
  }
  return lines.join('\n')
}

// ── Durable history ─────────────────────────────────────────────────────────

export interface ImportJobSummary {
  id: string
  entityCode: ImportEntityCode
  fileName: string | null
  statusCode: 'COMPLETED' | 'COMPLETED_WITH_ERRORS' | 'NOTHING_IMPORTED'
  totalRows: number
  createdRows: number
  rejectedRows: number
  failedRows: number
  createdAt: string
}

export const IMPORT_JOB_STATUS_LABEL: Readonly<Record<ImportJobSummary['statusCode'], string>> = Object.freeze({
  COMPLETED: 'Completed',
  COMPLETED_WITH_ERRORS: 'Completed with errors',
  NOTHING_IMPORTED: 'Nothing imported',
})

/** The latest jobs this session may see (RLS: Import READ in the job's organization). */
export async function listImportJobs(limit = 20): Promise<ImportJobSummary[]> {
  const { data, error } = await dbFrom('import_job')
    .select('id, entity_code, file_name, status_code, total_rows, created_rows, rejected_rows, failed_rows, created_at')
    .order('created_at', { ascending: false }).limit(limit)
  if (error) throw toImportError('listImportJobs', error)
  return ((data ?? []) as unknown as Record<string, unknown>[]).map((r) => ({
    id: String(r.id),
    entityCode: String(r.entity_code) as ImportEntityCode,
    fileName: r.file_name === null ? null : String(r.file_name),
    statusCode: String(r.status_code) as ImportJobSummary['statusCode'],
    totalRows: Number(r.total_rows),
    createdRows: Number(r.created_rows),
    rejectedRows: Number(r.rejected_rows),
    failedRows: Number(r.failed_rows),
    createdAt: String(r.created_at),
  }))
}

/** One job's rows that did not become records, with their reasons. */
export async function listImportJobProblems(jobId: string): Promise<ImportRowOutcome[]> {
  const { data, error } = await dbFrom('import_row')
    .select('row_number, row_key, status_code, issues')
    .eq('import_job_id', jobId).neq('status_code', 'CREATED').order('row_number', { ascending: true })
  if (error) throw toImportError('listImportJobProblems', error)
  return ((data ?? []) as unknown as Record<string, unknown>[]).map((r) => ({
    rowNumber: Number(r.row_number),
    key: r.row_key === null ? null : String(r.row_key),
    outcome: r.status_code === 'FAILED' ? 'failed' : 'skipped',
    reason: Array.isArray(r.issues) ? r.issues.map((i) => toIssue(i).message).join(' ') : undefined,
  }))
}
