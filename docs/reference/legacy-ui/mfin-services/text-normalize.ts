/**
 * One canonical form for human text (issues #35–#46, cross-cutting rule).
 *
 * Names, labels and free-text search values are trimmed and runs of whitespace
 * collapse to one space; an empty result is `null`. Codes are NOT collapsed —
 * spaces inside a code may be meaningful — they are trimmed only.
 *
 * ⚠️ THE DATABASE DOES THE SAME ON ITS OWN WRITE PATH (20260930239000,
 *    `mfin.fn_mfin_norm_text` in the master-data and document triggers). This
 *    copy exists so the screen validates and previews exactly what will be
 *    stored ("   " is refused before the round trip, and a duplicate check sees
 *    the stored form); it is not the rule's only line of defence.
 */
export function normalizeName(value: string | null | undefined): string | null {
  if (value == null) return null
  const collapsed = value.replace(/\s+/g, ' ').trim()
  return collapsed === '' ? null : collapsed
}

/** `normalizeName` for a value the caller has already required. */
export function normalizeRequiredName(value: string): string {
  return normalizeName(value) ?? ''
}

/** Codes: trimmed, internal spacing preserved. */
export function normalizeCode(value: string | null | undefined): string {
  return (value ?? '').trim()
}

/** Search text: the same collapse, so "acme   corp" finds "Acme Corp". */
export function normalizeSearch(value: string | null | undefined): string {
  return normalizeName(value) ?? ''
}
