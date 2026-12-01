import { createMfinMasterDataGateway } from './mfin-master-data.gateway'

/**
 * What the Legal Entity screen's READ-ONLY "Financial controls" panel shows (MFIN v2 Phase A close-out):
 * each of the entity's accounting books, the fiscal calendar it uses, and that calendar's years and
 * accounting periods with their stored statuses. Nothing here writes, and nothing is inferred.
 *
 * ⚠️ THE POSTING LOCK IS NOT A DATE ON THE ENTITY. A document may only be posted into an OPEN
 *    accounting period that covers its date (C16-1 and the period guard); the periods below are that
 *    control. No column holding a business start date, a books-open date or a books-closed-through
 *    date is read anywhere in this code, so the panel says "source not determined" for those instead
 *    of showing a value it made up. `docs/mfin-v2/diagnose-periods.sql` is how to find where, if
 *    anywhere, such a value is stored.
 */
const PAGE = { page: 1, pageSize: 200, search: '' } as const

export interface ControlPeriod { id: string; name: string; startDate: string | null; endDate: string | null; status: string }
export interface ControlYear { id: string; name: string; startDate: string | null; endDate: string | null; status: string; periods: ControlPeriod[] }
export interface ControlBook {
  id: string
  label: string
  currency: string | null
  calendarName: string | null
  years: ControlYear[]
}

const word = (s: string | null): string => s?.trim() || 'not stored'

export async function loadFinancialControls(organizationId: number, legalEntityId: string): Promise<ControlBook[]> {
  const gateway = createMfinMasterDataGateway(organizationId)
  const [books, calendars] = await Promise.all([gateway.listAccountingBooks(PAGE), gateway.listFiscalCalendars(PAGE)])
  const mine = books.rows.filter((b) => b.legalEntityId === legalEntityId)
  const calendarIds = [...new Set(mine.map((b) => b.fiscalCalendarId).filter((id): id is string => !!id))]
  const years = new Map<string, ControlYear[]>()
  await Promise.all(calendarIds.map(async (calendarId) => {
    const yearRows = (await gateway.listFiscalYears(calendarId, PAGE)).rows
    years.set(calendarId, await Promise.all(yearRows.map(async (y) => ({
      id: y.id, name: y.fiscalYearName, startDate: y.startDate, endDate: y.endDate, status: word(y.statusCode),
      periods: (await gateway.listAccountingPeriods(y.id, PAGE)).rows.map((p) => ({
        id: p.id, name: p.periodName, startDate: p.startDate, endDate: p.endDate, status: word(p.statusCode),
      })),
    }))))
  }))
  return mine.map((b) => ({
    id: b.id,
    label: b.bookCode && b.bookName ? `${b.bookCode} — ${b.bookName}` : b.bookName || b.bookCode,
    currency: b.functionalCurrencyCode,
    calendarName: calendars.rows.find((c) => c.id === b.fiscalCalendarId)?.calendarName ?? null,
    years: (b.fiscalCalendarId ? years.get(b.fiscalCalendarId) : undefined) ?? [],
  }))
}
