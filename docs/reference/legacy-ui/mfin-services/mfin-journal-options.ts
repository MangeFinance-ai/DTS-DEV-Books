import { createMfinMasterDataGateway } from './mfin-master-data.gateway'
import { createMfinPartyGateway } from './mfin-party.gateway'
import { getPostableAccounts, accountLabel } from './account-semantics'
import { mfinFormatBookWithType } from './mfin-contracts'

/**
 * What the manual-journal form offers (issue #45, MFIN-14).
 *
 * ⚠️ BY CODE, BECAUSE THE RPC RESOLVES BY CODE. `fn_mfin_create_manual_journal`
 *    takes `bookCode`, `accountCode`, `projectCode`, `customerCode` and
 *    `vendorCode` and looks each one up inside the caller's organization and
 *    the book's chart. The options carry the code as their value and
 *    `CODE — Name` as their label (an id is never shown) — except books, whose
 *    label is `CODE · Primary/Secondary` (`mfinFormatBookWithType`), the one
 *    shared composed form used wherever a book is a single reference.
 *
 * ⚠️ ACCOUNTS ARE THE BOOK'S CHART'S, AND ONLY THE HAND-POSTABLE ONES.
 *    The server posts to the first active chart of the book's legal entity, so
 *    accounts are grouped by legal entity, and filtered through the one shared
 *    rule (`getPostableAccounts`, purpose 'manual-journal'): active, postable,
 *    manual posting allowed, never a control account.
 */
export interface JournalCodeOption { code: string; label: string; legalEntityId: string | null }

export interface JournalAccountOption extends JournalCodeOption {
  projectRequired: boolean
  customerRequired: boolean
  vendorRequired: boolean
}

export interface ManualJournalOptions {
  books: JournalCodeOption[]
  /** Keyed by legal entity id: the accounts of that entity's active chart. */
  accountsByLegalEntity: ReadonlyMap<string, JournalAccountOption[]>
  projects: JournalCodeOption[]
  customers: JournalCodeOption[]
  vendors: JournalCodeOption[]
}

const PAGE = { page: 1, pageSize: 200, search: '', status: 'active' as const }
const label = (code: string, name: string) => (code && name ? `${code} — ${name}` : name || code)

export async function loadManualJournalOptions(organizationId: number | null): Promise<ManualJournalOptions> {
  const master = createMfinMasterDataGateway(organizationId)
  const parties = createMfinPartyGateway(organizationId)
  const [books, charts, projects, customers, vendors] = await Promise.all([
    master.listAccountingBooks(PAGE),
    master.listChartsOfAccounts(PAGE),
    master.listMasterData('project', PAGE),
    parties.listCustomers(PAGE),
    parties.listVendors(PAGE),
  ])

  // One chart per legal entity — the first active one, as the server picks it.
  const chartByEntity = new Map<string, string>()
  for (const chart of charts.rows) {
    if (chart.active && chart.legalEntityId && !chartByEntity.has(chart.legalEntityId)) {
      chartByEntity.set(chart.legalEntityId, chart.id)
    }
  }
  const accountsByLegalEntity = new Map<string, JournalAccountOption[]>()
  await Promise.all([...chartByEntity].map(async ([entityId, chartId]) => {
    const page = await master.listAccounts(chartId, { ...PAGE, pageSize: 1000 })
    accountsByLegalEntity.set(entityId, getPostableAccounts(page.rows, { purpose: 'manual-journal' })
      .sort((a, b) => a.accountCode.localeCompare(b.accountCode))
      .map((a) => ({
        code: a.accountCode, label: accountLabel(a), legalEntityId: entityId,
        projectRequired: a.projectRequired === true,
        customerRequired: a.customerRequired === true,
        vendorRequired: a.vendorRequired === true,
      })))
  }))

  return {
    // The book picker's label is "<code> · Primary/Secondary", the one shared composed form for
    // a book shown as a single reference — not `label()`'s generic "code — name", since the book's
    // type (not its name) is what distinguishes one from another in a legal entity with both.
    books: books.rows.filter((b) => b.active)
      .map((b) => ({ code: b.bookCode, label: mfinFormatBookWithType(b.bookCode, b.bookType), legalEntityId: b.legalEntityId })),
    accountsByLegalEntity,
    projects: projects.rows.filter((p) => p.active)
      .map((p) => ({
        code: p.code, label: label(p.code, p.name),
        legalEntityId: typeof p.extra.legalEntityId === 'string' ? p.extra.legalEntityId : null,
      })),
    customers: customers.rows.filter((c) => c.active)
      .map((c) => ({ code: c.code, label: label(c.code, c.name), legalEntityId: c.legalEntityId ?? null })),
    vendors: vendors.rows.filter((v) => v.active)
      .map((v) => ({ code: v.code, label: label(v.code, v.name), legalEntityId: v.legalEntityId ?? null })),
  }
}
