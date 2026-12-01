/**
 * The service period: the dates the work was DONE (FROM and TO, typed by the person: a consulting engagement can run 15 Oct to 14 Nov), which is
 * not the invoice date and not the accounting period. It sets the default line description AND the service period, nothing else.
 * ⚠️ NEVER SNAPPED TO A CALENDAR MONTH. The builder once took a month and invented its first and last day, which was wrong for any engagement that
 *    does not run on calendar months. The month helpers below remain only to NAME a period that happens to be one whole month.
 *
 * ⚠️ Strings only (`YYYY-MM` in, `YYYY-MM-DD` out): never `new Date('YYYY-MM-DD')`, which parses as
 *    UTC and reads a day early west of Greenwich.
 */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const parse = (month: string): { y: number; m: number } | null => {
  const hit = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month)
  return hit ? { y: Number(hit[1]), m: Number(hit[2]) } : null
}

/** 'Consulting services - October 2026'. */
export function serviceDescription(month: string): string | null {
  const p = parse(month)
  return p ? `Consulting services - ${MONTHS[p.m - 1]} ${p.y}` : null
}

/** First to last day of the month, or null when `month` is not `YYYY-MM`. */
export function servicePeriodFor(month: string): { start: string; end: string } | null {
  const p = parse(month)
  if (!p) return null
  const last = new Date(Date.UTC(p.y, p.m, 0)).getUTCDate() // day 0 of the next month = last day of this one
  const mm = String(p.m).padStart(2, '0')
  return { start: `${p.y}-${mm}-01`, end: `${p.y}-${mm}-${String(last).padStart(2, '0')}` }
}

const ISO = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

/** Words for a half-filled or reversed period; null when both are empty or both are set in order. */
export function servicePeriodError(start: string, end: string): string | null {
  if (!start && !end) return null
  if (!start || !end) return 'Enter both the From and the To date, or clear both.'
  if (!ISO.test(start) || !ISO.test(end)) return 'Enter the service period as dates.'
  return end < start ? 'The To date cannot be before the From date.' : null
}

/** The saved shape: both dates, or null while the period is empty or not valid. */
export function servicePeriodOf(start: string, end: string): { start: string; end: string } | null {
  return start && end && servicePeriodError(start, end) === null ? { start, end } : null
}

const fmt = (iso: string): string => `${MONTHS[Number(iso.slice(5, 7)) - 1].slice(0, 3)} ${Number(iso.slice(8, 10))}, ${iso.slice(0, 4)}`

/** 'Consulting services - October 2026' for one whole calendar month, otherwise 'Consulting services - Oct 15, 2026 to Nov 14, 2026'. */
export function periodDescription(start: string, end: string): string | null {
  const period = servicePeriodOf(start, end)
  if (!period) return null
  const whole = servicePeriodFor(start.slice(0, 7))
  if (whole && whole.start === start && whole.end === end) return serviceDescription(start.slice(0, 7))
  return `Consulting services - ${fmt(start)} to ${fmt(end)}`
}
