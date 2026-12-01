/**
 * Which accounting period an invoice date belongs to (MFIN v2, Sprint 1.2: historical invoices).
 *
 * ⚠️ THE PERIOD FOLLOWS THE DATE. The server requires the chosen accounting period to COVER the
 *    document's posting date (C16-1, trg_mfin_*_invoice_posting_period). The form used to leave the
 *    period on whatever was picked first, so an invoice dated September 2026 created in November
 *    went in with the November period and was refused. The form now derives the covering period when
 *    the date or the legal entity changes, and says so in words when none is open.
 *
 * ⚠️ DATES ARE STRINGS. `YYYY-MM-DD` from the input to here, compared lexicographically (which is
 *    chronological for that shape). Never `new Date('YYYY-MM-DD')`: it parses as UTC midnight and
 *    reads one day early in time zones west of Greenwich.
 *
 * A period with no dates is "unknown", not "wrong": it is never derived, and an explicit choice of
 * one is left to the server rather than refused here.
 *
 * Only OPEN periods are ever offered (mfin-invoice-options.ts filters), so a date in a closed
 * period matches nothing here and the user is told no open period covers it. Keeping invoice date,
 * service period, posting period and due date as separate fields is deliberate; this module only
 * relates the first to the third.
 */

export interface DatedPeriod {
  id: string
  label: string
  /** Inclusive, `YYYY-MM-DD`. Absent or null on a period whose dates were never read: it is never matched.
   *  Optional so the form's own option type (which carries them only for periods) is assignable. */
  startDate?: string | null
  endDate?: string | null
}

const dated = (p: DatedPeriod): boolean => !!p.startDate && !!p.endDate

const covers = (p: DatedPeriod, date: string): boolean =>
  dated(p) && p.startDate! <= date && date <= p.endDate!

/**
 * The period id the form should hold for `date`. Keeps `current` when it already covers the date,
 * otherwise the first covering period, otherwise '' (never a wrong period: an empty id makes the
 * required-field rule speak).
 */
export function periodIdForDate(periods: readonly DatedPeriod[], date: string, current: string): string {
  if (!date) return ''
  const chosen = periods.find((p) => p.id === current)
  // A chosen period with no dates cannot be shown to be wrong, so the user's own choice stands
  // (the server still decides); it is just never DERIVED from.
  if (chosen && (!dated(chosen) || covers(chosen, date))) return chosen.id
  return periods.find((p) => covers(p, date))?.id ?? ''
}

/** The inline error for the period field, shaped to be merged into the form's field-error map. */
export function periodFieldError(
  periods: readonly DatedPeriod[],
  periodId: string,
  date: string,
): { accountingPeriodId?: string } {
  if (!date) return periodId ? {} : { accountingPeriodId: 'Select an accounting period.' }
  const chosen = periods.find((p) => p.id === periodId)
  if (chosen) {
    return !dated(chosen) || covers(chosen, date)
      ? {}
      : { accountingPeriodId: `The period ${chosen.label} does not cover ${date}. Choose a date inside it, or another open period.` }
  }
  return periods.some((p) => covers(p, date))
    ? { accountingPeriodId: 'Select an accounting period.' }
    : { accountingPeriodId: `No open accounting period covers ${date}. Choose a date in an open period.` }
}

/**
 * The periods worth OFFERING for `date`: those that cover it, plus any whose dates are unknown. A
 * period that does not cover the date is not a valid choice (C16-1), so it is not on the list at
 * all; that is what stops a stale selection such as March for a November invoice.
 */
export function coveringPeriods<P extends DatedPeriod>(periods: readonly P[], date: string): P[] {
  return periods.filter((p) => !dated(p) || !date || covers(p, date))
}
