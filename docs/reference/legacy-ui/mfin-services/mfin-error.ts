/**
 * The one typed error MFIN v2 screens and services throw and render (Sprint 1.3).
 *
 * ⚠️ `{ code, field?, message }`, and `message` is ALREADY plain language: it is shown to the user as
 *    is. Services throw it; screens render it inline (field errors) or in a retryable error state.
 *    Toasts are for success only, so nothing here is toast-shaped.
 *
 * The server speaks the same vocabulary: a v2 SQL function raises `'<CODE>: <plain message>'`
 * (for example `'PERIOD_CLOSED: The period Sep 2026 is closed. Choose a date in an open period.'`)
 * and `toMfinError` turns that, or any other thrown value, into one of these. An unrecognised
 * failure becomes UNKNOWN with a generic message; raw database text is never passed on, because it
 * can carry ids and organization names.
 */
export const MFIN_ERROR_CODES = [
  'VALIDATION',
  'NOT_FOUND',
  'PERMISSION_DENIED',
  'VERSION_CONFLICT',
  'PERIOD_CLOSED',
  'OVERPAID',
  'CONFIRMATION_REQUIRED',
  'DUPLICATE',
  'UNKNOWN',
] as const

export type MfinErrorCode = (typeof MFIN_ERROR_CODES)[number]

const GENERIC = 'That did not work. Try again.'

export class MfinError extends Error {
  readonly code: MfinErrorCode
  readonly field?: string

  constructor({ code, field, message }: { code: MfinErrorCode; field?: string; message: string }) {
    super(message)
    this.name = 'MfinError'
    this.code = code
    this.field = field
  }
}

export const isMfinError = (value: unknown): value is MfinError => value instanceof MfinError

const WIRE = new RegExp(`^(${MFIN_ERROR_CODES.filter((c) => c !== 'UNKNOWN').join('|')}):\\s*(.+)$`, 's')

/** Passes an MfinError through, reads the server's `CODE: message` shape, and otherwise says nothing specific. */
export function toMfinError(value: unknown): MfinError {
  if (isMfinError(value)) return value
  const text = value instanceof Error ? value.message : typeof value === 'string' ? value : ''
  const wire = WIRE.exec(text.trim())
  if (wire) return new MfinError({ code: wire[1] as MfinErrorCode, message: wire[2].trim() })
  return new MfinError({ code: 'UNKNOWN', message: GENERIC })
}
