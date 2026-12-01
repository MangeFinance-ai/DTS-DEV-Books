import { dbFrom } from '../../../lib/db'

/**
 * HOW MANY HELD INVOICES (saved in the builder, not in the ledger yet) ARE DATED IN EACH ACCOUNTING PERIOD. Read only, and only after the
 * capability probe found `ar_invoice.posting_hold`: a database without migration A would refuse the column, so the caller never asks then.
 *
 * ⚠️ "Dated in a period" is `accounting_period_id`, which the server derives from the invoice date (the builder never names a period, and the
 *    held edit re-derives it when the date moves). Held = `posting_hold` and DRAFT with no journal entry, the same definition as everywhere else
 *    in the UI. A failed read throws: it must never look like "no held invoices".
 */
export async function countHeldInvoicesByPeriod(periodIds: string[]): Promise<Map<string, number>> {
  const counts = new Map<string, number>()
  if (periodIds.length === 0) return counts
  const { data, error } = await dbFrom('ar_invoice').select('accounting_period_id')
    .eq('posting_hold', true).eq('status_code', 'DRAFT').is('posted_journal_entry_id', null).in('accounting_period_id', periodIds)
  if (error) throw new Error(error.message || 'The held invoices could not be counted.')
  for (const r of (data ?? []) as unknown as { accounting_period_id: string | null }[]) {
    if (r.accounting_period_id) counts.set(r.accounting_period_id, (counts.get(r.accounting_period_id) ?? 0) + 1)
  }
  return counts
}

/** The sentence shown next to a period's Close action when N > 0. Blocks nothing. */
export function heldInPeriodNote(n: number): string {
  return n === 1
    ? '1 held invoice dated in this period is not in the ledger. If it is closed first, its payments will be refused until the period is reopened.'
    : `${n} held invoices dated in this period are not in the ledger. If it is closed first, their payments will be refused until the period is reopened.`
}
