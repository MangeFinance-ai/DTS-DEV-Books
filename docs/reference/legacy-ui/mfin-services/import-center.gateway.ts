/**
 * THE STAGED IMPORT (C14): stage → preview → commit or discard, on the server.
 *
 * ═════════════════════════════════════════════════════════════════════════════
 * ⚠️ TWO KINDS OF "NO", AND THEY ARE NOT THE SAME
 * ═════════════════════════════════════════════════════════════════════════════
 *
 *   · A REFUSAL the user can act on comes back as DATA: `{ outcome: 'REFUSED',
 *     refusal: { code, message } }` — the same file was already imported, the
 *     job expired, a row failed when re-checked at commit. The server keeps an
 *     audit row for it, which it could not do if it raised. These are returned
 *     here as `{ kind: 'refused' }`, with the job (and its rows) when there is one.
 *   · A SECURITY or contract refusal (no privilege, no organization, password
 *     change pending, a payload key the server does not know) RAISES, and is
 *     thrown here as an `ImportCenterError` with the server's own sentence.
 *
 * A screen that only caught errors would show "Imported" for a commit that
 * imported nothing. That is the bug this split exists to prevent.
 *
 * ⚠️ THE ORGANIZATION IS NEVER SENT. Every function takes it from the session.
 *    Rows travel as field → text exactly as the preview shows them; the server
 *    normalises and re-validates every one.
 */

import { dbRpc } from '../../../lib/db'
import { logSupabaseError } from '../../../lib/supabase-error'
import type { ImportIssue, ImportIssueCode } from './import-contract'
import { readTransforms, type ImportTransforms } from './import-etl'

export const IMPORT_CENTER_TYPES = ['customer', 'vendor', 'project', 'account', 'open-ar', 'open-ap', 'opening-tb'] as const
export type ImportCenterType = typeof IMPORT_CENTER_TYPES[number]

/** Types that can belong to a migration run (C14b-4): the opening documents and the trial balance. */
export const MIGRATION_RUN_TYPES: readonly ImportCenterType[] = ['open-ar', 'open-ap', 'opening-tb']

export class ImportCenterError extends Error {
  readonly code: string | undefined
  constructor(message: string, code?: string) {
    super(message)
    this.name = 'ImportCenterError'
    this.code = code
  }
}

export function toImportCenterError(operation: string, error: unknown): ImportCenterError {
  logSupabaseError(operation, error)
  const e = error as { message?: string; code?: string }
  if (e?.code === 'PGRST202') {
    return new ImportCenterError('The Import Center is not enabled on this database yet (a migration is not applied).', e.code)
  }
  const message = e?.message?.trim()
  return new ImportCenterError(message || 'The server refused the request and did not say why. Nothing was changed.', e?.code)
}

async function call(fn: string, payloadName: 'p_payload' | 'p_query', payload: Record<string, unknown>): Promise<Record<string, unknown>> {
  const { data, error } = await dbRpc(fn, { [payloadName]: payload })
  if (error) throw toImportCenterError(fn, error)
  return (data ?? {}) as Record<string, unknown>
}

// ── Shapes ──────────────────────────────────────────────────────────────────

export type StagedJobStatus = 'STAGED' | 'COMMITTED' | 'DISCARDED' | 'EXPIRED' | 'FAILED'
export type StagedRowStatus = 'VALID' | 'REJECTED' | 'CREATED' | 'FAILED' | 'NOT_COMMITTED'

export interface StagedRow {
  rowNumber: number
  key: string | null
  status: StagedRowStatus
  issues: ImportIssue[]
  recordId: string | null
  /** The row as staged (preview only; cleared once the job is closed). */
  data?: Record<string, string> | null
}

export interface StagedJob {
  jobId: string
  importType: ImportCenterType
  status: StagedJobStatus
  fileName: string | null
  total: number
  valid: number
  rejected: number
  canCommit: boolean
  expired: boolean
  stagedAt: string | null
  expiresAt: string | null
  committedAt: string | null
  closeReason: string | null
  origin: string | null
  asOfDate: string | null
  bookCode: string | null
  migrationRunId: string | null
  journalEntryId: string | null
  journalNumber: string | null
  /** The live import's history row this staged commit wrote (mfin.import_job), when committed. */
  importJobId: string | null
  rows: StagedRow[]
  /** Job-level problems (an opening trial balance that cannot post as a whole). */
  jobIssues: ImportIssue[]
}

export interface ImportRefusal { code: string; message: string }

export type StageResult =
  | { kind: 'staged'; job: StagedJob; alreadyStaged: boolean }
  | { kind: 'refused'; refusal: ImportRefusal; job: StagedJob | null }

export type CommitResult =
  | { kind: 'committed'; job: StagedJob; alreadyCommitted: boolean }
  | { kind: 'refused'; refusal: ImportRefusal; job: StagedJob | null }

export type DiscardResult =
  | { kind: 'discarded'; job: StagedJob }
  | { kind: 'refused'; refusal: ImportRefusal; job: StagedJob | null }

function str(v: unknown): string | null { return typeof v === 'string' ? v : null }
function num(v: unknown): number { const n = Number(v); return Number.isFinite(n) ? n : 0 }

export function toIssues(raw: unknown): ImportIssue[] {
  return Array.isArray(raw)
    ? raw.map((x) => {
      const i = (x ?? {}) as Record<string, unknown>
      return {
        code: (str(i.code) ?? 'INVALID_VALUE') as ImportIssueCode,
        fieldKey: str(i.fieldKey),
        message: str(i.message) ?? 'The server refused this row.',
      }
    })
    : []
}

function toRow(raw: unknown): StagedRow {
  const r = (raw ?? {}) as Record<string, unknown>
  // stage/commit rows carry status + issues; preview rows carry stage* and commit* pairs.
  const status = str(r.commitStatus) ?? str(r.status) ?? str(r.stageStatus) ?? 'REJECTED'
  const issues = r.commitIssues ?? r.issues ?? r.stageIssues
  return {
    rowNumber: num(r.rowNumber),
    key: str(r.key),
    status: status as StagedRowStatus,
    issues: toIssues(issues),
    recordId: str(r.recordId),
    data: r.data && typeof r.data === 'object' ? (r.data as Record<string, string>) : null,
  }
}

export function toStagedJob(raw: Record<string, unknown>): StagedJob {
  return {
    jobId: String(raw.jobId),
    importType: String(raw.importType) as ImportCenterType,
    status: (str(raw.status) ?? 'STAGED') as StagedJobStatus,
    fileName: str(raw.fileName),
    total: num(raw.total),
    valid: num(raw.valid),
    rejected: num(raw.rejected),
    canCommit: raw.canCommit === true,
    expired: raw.expired === true,
    stagedAt: str(raw.stagedAt),
    expiresAt: str(raw.expiresAt),
    committedAt: str(raw.committedAt),
    closeReason: str(raw.closeReason),
    origin: str(raw.origin),
    asOfDate: str(raw.asOfDate),
    bookCode: str(raw.bookCode),
    migrationRunId: str(raw.migrationRunId),
    journalEntryId: str(raw.journalEntryId),
    journalNumber: str(raw.journalNumber),
    importJobId: str(raw.importJobId),
    rows: Array.isArray(raw.rows) ? raw.rows.map(toRow) : [],
    jobIssues: toIssues(raw.jobIssues),
  }
}

function refusalOf(d: Record<string, unknown>): ImportRefusal | null {
  if (d.outcome !== 'REFUSED') return null
  const r = (d.refusal ?? {}) as Record<string, unknown>
  return { code: str(r.code) ?? 'REFUSED', message: str(r.message) ?? 'The server refused this import. Nothing was written.' }
}

// ── Calls ───────────────────────────────────────────────────────────────────

export interface StageInput {
  importType: ImportCenterType
  fileName?: string
  rows: Record<string, string>[]
  /** Minted once per staging attempt: a retry returns the job already staged (L16). */
  requestId?: string
  /** opening-tb only. In a migration run it defaults to the run's cut-over date. */
  asOfDate?: string
  bookCode?: string
  origin?: 'IMPORT_CENTER' | 'GETTING_STARTED'
  migrationRunId?: string
}

/** Blank values are left out, exactly as the server normalises them. */
export function rowsForStage(rows: readonly Record<string, string | null | undefined>[]): Record<string, string>[] {
  return rows.map((row) => {
    const out: Record<string, string> = {}
    for (const [k, v] of Object.entries(row)) if (v !== null && v !== undefined && v.trim() !== '') out[k] = v
    return out
  })
}

export const importCenterGateway = {
  async stage(input: StageInput): Promise<StageResult> {
    const payload: Record<string, unknown> = { importType: input.importType, rows: input.rows }
    for (const k of ['fileName', 'requestId', 'asOfDate', 'bookCode', 'origin', 'migrationRunId'] as const) {
      const v = input[k]?.trim()
      if (v) payload[k] = v
    }
    const d = await call('fn_mfin_import_stage', 'p_payload', payload)
    const refusal = refusalOf(d)
    if (refusal) return { kind: 'refused', refusal, job: d.jobId ? toStagedJob(d) : null }
    return { kind: 'staged', job: toStagedJob(d), alreadyStaged: d.alreadyStaged === true }
  },

  async preview(jobId: string, page = 1, pageSize = 100): Promise<StagedJob> {
    return toStagedJob(await call('fn_mfin_import_preview', 'p_payload', { jobId, page, pageSize }))
  },

  async jobs(query: { importType?: ImportCenterType; status?: StagedJobStatus; pageSize?: number } = {}): Promise<StagedJob[]> {
    const d = await call('fn_mfin_import_jobs', 'p_query', { ...query })
    return Array.isArray(d.rows) ? d.rows.map((r) => toStagedJob(r as Record<string, unknown>)) : []
  },

  async commit(jobId: string): Promise<CommitResult> {
    const d = await call('fn_mfin_import_commit', 'p_payload', { jobId })
    const refusal = refusalOf(d)
    if (refusal) return { kind: 'refused', refusal, job: d.jobId ? toStagedJob(d) : null }
    return { kind: 'committed', job: toStagedJob(d), alreadyCommitted: d.alreadyCommitted === true }
  },

  async discard(jobId: string, reason?: string): Promise<DiscardResult> {
    const payload: Record<string, unknown> = { jobId }
    if (reason?.trim()) payload.reason = reason.trim()
    const d = await call('fn_mfin_import_discard', 'p_payload', payload)
    const refusal = refusalOf(d)
    if (refusal) return { kind: 'refused', refusal, job: d.jobId ? toStagedJob(d) : null }
    return { kind: 'discarded', job: toStagedJob(d) }
  },

  // ── The server's field spec, presets and saved mappings (C14b-1) ──────────

  /** One record type's fields, in the server's order, and the CSV header to download. */
  async template(importType: ImportCenterType): Promise<{ fields: ServerField[]; csvHeader: string }> {
    const d = await call('fn_mfin_import_template', 'p_query', { importType })
    const t = (Array.isArray(d.templates) ? d.templates[0] : null) as Record<string, unknown> | null
    if (!t) throw new ImportCenterError(`The server has no template for ${importType}.`)
    const fields = (Array.isArray(t.fields) ? t.fields : []).map((f) => {
      const x = f as Record<string, unknown>
      return { key: String(x.key), kind: String(x.kind), required: x.required === true, maxLength: x.maxLength == null ? null : num(x.maxLength) }
    })
    return { fields, csvHeader: str(t.csvHeader) ?? fields.map((f) => f.key).join(',') }
  },

  async presets(importType: ImportCenterType): Promise<ImportPreset[]> {
    const d = await call('fn_mfin_import_presets', 'p_query', { importType })
    return (Array.isArray(d.rows) ? d.rows : []).map((r) => {
      const x = r as Record<string, unknown>
      return {
        presetCode: String(x.presetCode), sourceSystem: String(x.sourceSystem), name: String(x.name),
        description: str(x.description), confidence: x.confidence === 'DOCUMENTED' ? 'DOCUMENTED' : 'COMMUNITY',
        mapping: namesOf(x.mapping), transforms: readTransforms(x.transforms),
      }
    })
  },

  async mappings(importType: ImportCenterType): Promise<SavedMapping[]> {
    const d = await call('fn_mfin_import_mappings', 'p_query', { importType })
    return (Array.isArray(d.rows) ? d.rows : []).map((r) => toSavedMapping(r as Record<string, unknown>))
  },

  async saveMapping(input: {
    importType: ImportCenterType; name: string; mapping: Record<string, string[]>; transforms: ImportTransforms
    basedOnPresetCode?: string | null; mappingId?: string; expectedVersion?: number; requestId?: string
  }): Promise<SavedMapping> {
    const payload: Record<string, unknown> = {
      importType: input.importType, name: input.name.trim(), mapping: input.mapping, transforms: input.transforms,
    }
    if (input.basedOnPresetCode) payload.basedOnPresetCode = input.basedOnPresetCode
    if (input.mappingId) { payload.mappingId = input.mappingId; payload.expectedVersion = input.expectedVersion }
    if (input.requestId) payload.requestId = input.requestId
    return toSavedMapping(await call('fn_mfin_import_mapping_save', 'p_payload', payload))
  },
}

export interface ServerField { key: string; kind: string; required: boolean; maxLength: number | null }

export interface ImportPreset {
  presetCode: string
  sourceSystem: string
  name: string
  description: string | null
  /** COMMUNITY: not yet checked against a real export — the screen says so. */
  confidence: 'DOCUMENTED' | 'COMMUNITY'
  mapping: Record<string, string[]>
  transforms: ImportTransforms
}

export interface SavedMapping {
  mappingId: string
  name: string
  version: number
  basedOnPresetCode: string | null
  mapping: Record<string, string[]>
  transforms: ImportTransforms
}

function namesOf(raw: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (Array.isArray(v)) out[k] = v.filter((x): x is string => typeof x === 'string')
    }
  }
  return out
}

function toSavedMapping(x: Record<string, unknown>): SavedMapping {
  return {
    mappingId: String(x.mappingId), name: String(x.name), version: num(x.version),
    basedOnPresetCode: str(x.basedOnPresetCode), mapping: namesOf(x.mapping), transforms: readTransforms(x.transforms),
  }
}
