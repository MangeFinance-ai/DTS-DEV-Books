/**
 * WHAT WAS IMPORTED, AND WHAT HAPPENED TO EACH ROW.
 *
 * ═════════════════════════════════════════════════════════════════════════════
 * ⚠️ THIS HISTORY LIVES IN THE PAGE, NOT IN THE DATABASE, AND THE SCREEN SAYS SO.
 * ═════════════════════════════════════════════════════════════════════════════
 *
 * The original MFIN persisted this properly: `import_job`, `import_row`,
 * `import_row_issue`, `import_row_result` and `import_row_commit_issue`, read
 * back through `list_import_jobs` / `get_import_job` / `get_import_rows`. Six
 * migrations and six SQL test files.
 *
 * DruthionOne has none of those tables, and IMPORT-1 is a frontend stage — so
 * this keeps the same SHAPE in memory and is honest about the consequence:
 * **a reload loses it.** The alternative considered and rejected was
 * `localStorage`, which would look like a system record while being one
 * browser's private copy: two people would see two different "histories" of the
 * same organization's imports, and neither could be audited. A visible
 * limitation beats an invisible lie.
 *
 * The exact backend contract this wants is named in the IMPORT-1 report. The
 * types below are deliberately the ones such a table would return, so the day it
 * exists this file becomes a gateway call and nothing above it changes.
 */

import type { ImportRunResult } from './import-runner'
import type { ImportEntityCode } from './import-contract'

export type ImportJobStatus = 'completed' | 'completed_with_errors' | 'failed'

export interface ImportJobRecord {
  /** Unique within the session. Not a database id and never shown as one. */
  jobId: string
  entityCode: ImportEntityCode
  entityLabel: string
  fileName: string
  /** Display name of whoever ran it, from the session. Never an id. */
  startedBy: string
  startedAt: string
  completedAt: string
  totalRows: number
  created: number
  warnings: number
  skipped: number
  failed: number
  status: ImportJobStatus
  result: ImportRunResult
}

export function jobStatusFor(result: ImportRunResult): ImportJobStatus {
  if (result.created === 0 && (result.failed > 0 || result.skipped > 0)) return 'failed'
  if (result.failed > 0 || result.skipped > 0) return 'completed_with_errors'
  return 'completed'
}

export const IMPORT_JOB_STATUS_LABEL: Readonly<Record<ImportJobStatus, string>> = Object.freeze({
  completed: 'Completed',
  completed_with_errors: 'Completed with errors',
  failed: 'Nothing imported',
})

/**
 * ⚠️ A COUNTER, NOT A RANDOM ID. Nothing persists these, so they only have to be
 *    unique within one page. `crypto.randomUUID()` would put a uuid-shaped
 *    string on screen, which is the one thing every reference in this product is
 *    careful not to do.
 */
let sequence = 0

export function newImportJob(input: {
  entityCode: ImportEntityCode
  entityLabel: string
  fileName: string
  startedBy: string
  startedAt: string
  totalRows: number
  result: ImportRunResult
}): ImportJobRecord {
  sequence += 1
  return {
    jobId: `import-${sequence}`,
    entityCode: input.entityCode,
    entityLabel: input.entityLabel,
    fileName: input.fileName,
    startedBy: input.startedBy,
    startedAt: input.startedAt,
    completedAt: new Date().toISOString(),
    totalRows: input.totalRows,
    created: input.result.created,
    warnings: input.result.warnings,
    skipped: input.result.skipped,
    failed: input.result.failed,
    status: jobStatusFor(input.result),
    result: input.result,
  }
}

/** Newest first, which is the order somebody checking on an import wants. */
export function addJob(
  history: readonly ImportJobRecord[], job: ImportJobRecord,
): ImportJobRecord[] {
  return [job, ...history]
}

/** ⚠️ Reset between tests. Exported for that and for nothing else. */
export function resetImportJobSequence(): void {
  sequence = 0
}
