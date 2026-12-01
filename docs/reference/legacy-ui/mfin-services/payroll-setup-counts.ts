import { dbFrom } from '../../../lib/db'
import { logSupabaseError } from '../../../lib/supabase-error'
import { listBankAccounts, type BankAccountRecord } from './bank-account.service'

/**
 * Counts Payroll > Setup shows so a step says what already exists instead of "later" (owner walkthrough, 13 Nov 2026, setup steps 8 and 10).
 * Read only, through the same tables and row level security as the Bank accounts and Chart of accounts pages: a count never shows anything
 * the caller could not already open on those pages.
 */

/** The organization's own bank accounts (not customers' or vendors'), active first. */
export async function listCompanyBankAccounts(): Promise<BankAccountRecord[]> {
  const page = await listBankAccounts()
  return page.rows
    .filter((a) => a.ownerType === 'ORGANIZATION')
    .sort((a, b) => Number(b.status === 'ACTIVE') - Number(a.status === 'ACTIVE') || a.accountCode.localeCompare(b.accountCode))
}

/** How many ledger accounts the organization's charts of accounts hold, and how many charts. */
export async function countLedgerAccounts(): Promise<{ accounts: number; charts: number }> {
  const [accounts, charts] = await Promise.all([
    dbFrom('account').select('*', { count: 'exact', head: true }),
    dbFrom('chart_of_accounts').select('*', { count: 'exact', head: true }),
  ])
  if (accounts.error) { logSupabaseError('countLedgerAccounts', accounts.error); throw accounts.error }
  if (charts.error) { logSupabaseError('countLedgerAccounts', charts.error); throw charts.error }
  return { accounts: accounts.count ?? 0, charts: charts.count ?? 0 }
}
