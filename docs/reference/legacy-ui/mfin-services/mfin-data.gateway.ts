import { useMemo } from 'react'
import { useAuth } from '../../auth/context/AuthContext'
import { RLS_ANCHOR_CODE, createMfinPartyGateway } from './mfin-party.gateway'
import { MASTER_DATA_INTERFACE, createMfinMasterDataGateway } from './mfin-master-data.gateway'
import { REPORT_INTERFACE, createMfinLedgerGateway } from './mfin-ledger.gateway'
import { createMfinDocumentGateway } from './mfin-documents.service'
import { resolveMfinOrganizationId } from './mfin-organization'
import {
  MfinNotConnectedError, pendingDashboard, pendingPage, pendingReport,
  type CollectionsSummary,
  type MasterDataKind, type MasterDataRecord, type MfinDataGateway, type MfinListQuery,
  type ReportQuery, type ReportResult,
} from './mfin-contracts'

/**
 * The MFIN data gateway as it stands: contracts in place, no backend behind them.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ EVERY READ RETURNS EMPTY AND SAYS SO. EVERY WRITE THROWS.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * This is not a stub waiting to be filled with sample rows — it is the correct
 * behaviour for software whose database does not exist yet, and it is what lets
 * thirty screens be built, reviewed and tested without a single fabricated
 * customer, invoice or balance entering the product.
 *
 * Two rules it exists to enforce:
 *
 *   1. A read returns `notConnected: true`, so a screen can say "not connected
 *      yet" rather than the subtly different and currently untrue "no records".
 *   2. A write THROWS. It must never resolve. A form that reports success for a
 *      record that was never stored is the worst failure mode available to an
 *      unfinished finance screen, because the user has no way to tell.
 *
 * ── Replacing it ─────────────────────────────────────────────────────────────
 *
 * Write an implementation of `MfinDataGateway` against the real tables and change
 * which one `useMfinData()` returns. No screen changes — that is what the
 * contract bought.
 */
export const pendingDataGateway: MfinDataGateway = {
  // ── Money In ───────────────────────────────────────────────────────────────
  async listCustomers(query: MfinListQuery) { return pendingPage(query) },
  async getCustomer() { return null },
  // ⚠️ The parameters are omitted rather than named-and-ignored. `MfinDataGateway`
  //    on the object above supplies each signature contextually, so dropping an
  //    argument this implementation never reads changes no type — and a body that
  //    only throws has nothing to read.
  async createCustomer(): Promise<{ id: string }> { throw new MfinNotConnectedError('Creating a customer') },
  async updateCustomer(): Promise<{ id: string }> { throw new MfinNotConnectedError('Updating a customer') },

  async listReceipts(_direction, query) { return pendingPage(query) },
  async listCollections(query) { return pendingPage(query) },
  async getCollectionsSummary(): Promise<CollectionsSummary> {
    // Zeroes, not invented totals — and `notConnected` so the band knows those
    // zeroes are an absence rather than a measurement. ⚠️ The zeroes alone are
    // not enough: a tenant with nothing outstanding reports the same figures,
    // and telling that user "—" would be as wrong as telling this one "$0.00".
    return {
      notConnected: true,
      currency: null,
      totalOutstanding: 0,
      overdueAmount: 0,
      invoiceCount: 0,
      buckets: [
        { key: 'current', label: 'Current', amount: 0, count: 0 },
        { key: '1-30', label: '1–30 days', amount: 0, count: 0 },
        { key: '31-60', label: '31–60 days', amount: 0, count: 0 },
        { key: '61-90', label: '61–90 days', amount: 0, count: 0 },
        { key: '90+', label: '90+ days', amount: 0, count: 0 },
      ],
    }
  },

  // ── Money Out ──────────────────────────────────────────────────────────────
  async listVendors(query) { return pendingPage(query) },
  async getVendor() { return null },
  async createVendor(): Promise<{ id: string }> { throw new MfinNotConnectedError('Creating a vendor') },
  async updateVendor(): Promise<{ id: string }> { throw new MfinNotConnectedError('Updating a vendor') },

  async listExpenses(query) { return pendingPage(query) },

  // ── Accounting ─────────────────────────────────────────────────────────────
  async listJournalEntries(query) { return pendingPage(query) },
  async getJournalEntry() { return null },
  async listPostingBatches(query) { return pendingPage(query) },
  async getPostingBatch() { return null },
  async getBatchReviewSummary() { return null },
  async queryGeneralLedger(query) { return pendingPage(query) },

  // ── Reporting ──────────────────────────────────────────────────────────────
  async runReport(): Promise<ReportResult> { return pendingReport() },

  // ── Dashboard and setup ────────────────────────────────────────────────────
  async getDashboardSummary() { return pendingDashboard() },
  async getMfinSetupStatus() { return null },
  async setUpMfin(): Promise<Record<string, unknown>> { throw new MfinNotConnectedError('Setting up MFIN') },

  // ── Documents ──────────────────────────────────────────────────────────────
  async listDocumentFolders() { return pendingPage() },
  async listDocuments(_folderId, query) { return pendingPage(query) },
  async uploadDocument(): Promise<{ documentId: string }> { throw new MfinNotConnectedError('Uploading a document') },
  async createDocumentFolder(): Promise<{ folderId: string }> { throw new MfinNotConnectedError('Creating a folder') },
  async createDocumentDownloadUrl(): Promise<string> { throw new MfinNotConnectedError('Downloading a document') },

  // ── Administration ─────────────────────────────────────────────────────────
  //
  // ⚠️ THE FALLBACK, NOT THE IMPLEMENTATION. Stage 1 RLS is live and
  //    `mfin-master-data.gateway.ts` reads these tables for real — see
  //    `useMfinData` below, which substitutes the live methods in per collection.
  //
  //    These entries are what a user WITHOUT the READ grant for a given screen
  //    gets. That distinction matters: a user who cannot read `tax_rate` must be
  //    told the screen is not available to them, not shown an empty grid that
  //    reads as "this organization has set no tax rates".
  async listFiscalCalendars(query) { return pendingPage(query) },
  async listFiscalYears(_calendarId, query) { return pendingPage(query) },
  async listAccountingPeriods(_yearId, query) { return pendingPage(query) },
  async listCodeLists(query) { return pendingPage(query) },
  async listCodeValues(_listId, query) { return pendingPage(query) },
  async listTaxRates(query) { return pendingPage(query) },
  async listAccountingBooks(query) { return pendingPage(query) },
  async listChartsOfAccounts(query) { return pendingPage(query) },
  async listAccounts(_chartId, query) { return pendingPage(query) },
  async listDocumentSequences(query) { return pendingPage(query) },

  // ⚠️ EVERY ONE OF THESE THROWS. They are what a user WITHOUT the screen's READ
  //    grant gets, and a write that resolved without storing anything is the
  //    worst failure mode available to a finance screen — the user sees a closed
  //    modal and a record that exists nowhere. `MfinFormModal` renders the throw
  //    and keeps their input.
  async createCodeValue(): Promise<{ id: string }> { throw new MfinNotConnectedError('Creating a code value') },
  async updateCodeValue(): Promise<{ id: string }> { throw new MfinNotConnectedError('Updating a code value') },
  async createAccountingBook(): Promise<{ id: string }> { throw new MfinNotConnectedError('Creating an accounting book') },
  async updateAccountingBook(): Promise<{ id: string }> { throw new MfinNotConnectedError('Updating an accounting book') },
  async createChartOfAccounts(): Promise<{ id: string }> { throw new MfinNotConnectedError('Creating a chart of accounts') },
  async updateChartOfAccounts(): Promise<{ id: string }> { throw new MfinNotConnectedError('Updating a chart of accounts') },
  async createAccount(): Promise<{ id: string }> { throw new MfinNotConnectedError('Creating an account') },
  async updateAccount(): Promise<{ id: string }> { throw new MfinNotConnectedError('Updating an account') },
  async createFiscalCalendar(): Promise<{ id: string }> { throw new MfinNotConnectedError('Creating a fiscal calendar') },
  async updateFiscalCalendar(): Promise<{ id: string }> { throw new MfinNotConnectedError('Updating a fiscal calendar') },
  async createFiscalYear(): Promise<{ id: string }> { throw new MfinNotConnectedError('Creating a fiscal year') },
  async updateFiscalYear(): Promise<{ id: string }> { throw new MfinNotConnectedError('Updating a fiscal year') },
  async createAccountingPeriod(): Promise<{ id: string }> { throw new MfinNotConnectedError('Creating an accounting period') },
  async updateAccountingPeriod(): Promise<{ id: string }> { throw new MfinNotConnectedError('Updating an accounting period') },
  async createTaxRate(): Promise<{ id: string }> { throw new MfinNotConnectedError('Creating a tax rate') },
  async updateTaxRate(): Promise<{ id: string }> { throw new MfinNotConnectedError('Updating a tax rate') },
  async createDocumentSequence(): Promise<{ id: string }> { throw new MfinNotConnectedError('Creating a numbering scheme') },
  async updateDocumentSequence(): Promise<{ id: string }> { throw new MfinNotConnectedError('Updating a numbering scheme') },

  async listMasterData(_kind, query) { return pendingPage(query) },
  async getMasterDataRecord() { return null },
  // `kind` IS read here — it names the record type in the message the form shows.
  async createMasterDataRecord(kind: MasterDataKind): Promise<{ id: string }> {
    throw new MfinNotConnectedError(`Creating a ${kind} record`)
  },
  async updateMasterDataRecord(kind: MasterDataKind): Promise<{ id: string }> {
    throw new MfinNotConnectedError(`Updating a ${kind} record`)
  },
}

/**
 * The gateway MFIN screens use.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ WHICH GROUPS ARE LIVE (each behind its own READ grant): customers, vendors,
 *    the Administration collections, and — since 20260930232000 — the ledger,
 *    reports, collections, expenses and the dashboard. Receipts (this gateway's
 *    `listReceipts`) and documents stay on the pending gateway.
 *    (The paragraphs below were written when only customers and vendors were live.)
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * `customer` and `vendor` are the only MFIN business tables carrying RLS
 * policies (`20260911133000_register_mfin_parties.sql`), so they are the only
 * ones a browser can read without the result being a silent empty. Their eight
 * methods come from `createMfinPartyGateway`; everything else stays on
 * `pendingDataGateway` and keeps saying "not connected", which remains the
 * correct answer rather than a placeholder.
 *
 * ── The two conditions, and why each one gates rather than assumes ───────────
 *
 * 1. THE ANCHOR GRANT. The RLS policies evaluate `CUSTOMERS` / `VENDORS`, not
 *    the `MFIN_MI_CUSTOMER` / `MFIN_MO_VENDOR` codes that gate the pages. A user
 *    holding the page grant but not the anchor passes the route guard and then
 *    gets zero rows from a policy that refused them. Rather than render that as
 *    an empty book, this falls back to the pending gateway for the party in
 *    question — "we cannot show you this", which is true.
 *
 * 2. A RESOLVED ORGANIZATION. Reads never need it (the SELECT policy scopes per
 *    row), but a write has to name the organization it files into. One active
 *    organization is unambiguous; none or several is not, and
 *    `createMfinPartyGateway` throws a message the form can show rather than
 *    inventing a tenant.
 *
 * ⚠️ NEITHER CHECK WIDENS ANYTHING. Both can only reduce what this gateway
 *    offers; the database decides every row either way.
 */
export function useMfinData(): MfinDataGateway {
  const { organizations, activeOrganizationId, hasPrivilege } = useAuth()

  return useMemo(() => {
    // ⚠️ Never `[0]`. The active organization (the one the user switched to, which
    //    is also the one the server resolves), else the only one, else null — see
    //    resolveMfinOrganizationId. Picking the first would file records into a
    //    tenant nobody chose.
    const organizationId = resolveMfinOrganizationId(organizations, activeOrganizationId)

    const party = createMfinPartyGateway(organizationId)
    const canReadCustomers = hasPrivilege(RLS_ANCHOR_CODE.customer, 'READ')
    const canReadVendors = hasPrivilege(RLS_ANCHOR_CODE.vendor, 'READ')

    const admin = createMfinMasterDataGateway(organizationId)
    const ledger = createMfinLedgerGateway()
    const documents = createMfinDocumentGateway(organizationId)
    // The Document Vault's interface code. Spelled here rather than imported from
    // the screen, so a service never depends on a component file.
    const DOCUMENT_VAULT = 'MFIN_DOC_VAULT'
    const canRead = (code: string) => hasPrivilege(code, 'READ')

    /**
     * ⚠️ ONE GATE PER SCREEN, NOT ONE FOR THE SECTION.
     *
     * A user may hold Payment Terms and not Tax Rates. Gating all fourteen on a
     * single check would blank a screen they are entitled to, and gating none of
     * them would render "no records" over a policy that refused them. Both are
     * the same defect the party gateway's anchor check exists to prevent.
     *
     * ⚠️ AND THE GATE ONLY EVER NARROWS. Passing it does not grant anything: the
     *    RLS policy still decides every row and refuses every write. This
     *    chooses which SENTENCE an unauthorised user sees — "not connected"
     *    rather than an empty book — and nothing more.
     */
    const flat = canRead(MASTER_DATA_INTERFACE['legal-entity'])
      || canRead(MASTER_DATA_INTERFACE.location)
      || canRead(MASTER_DATA_INTERFACE.project)
      || canRead(MASTER_DATA_INTERFACE['payment-term'])
      || canRead(MASTER_DATA_INTERFACE['tax-regime'])
      || canRead(MASTER_DATA_INTERFACE['tax-jurisdiction'])
      || canRead(MASTER_DATA_INTERFACE['tax-category'])
      || canRead(MASTER_DATA_INTERFACE.currency)

    return {
      ...pendingDataGateway,
      ...(canReadCustomers
        ? {
            listCustomers: party.listCustomers,
            getCustomer: party.getCustomer,
            createCustomer: party.createCustomer,
            updateCustomer: party.updateCustomer,
          }
        : {}),
      ...(canReadVendors
        ? {
            listVendors: party.listVendors,
            getVendor: party.getVendor,
            createVendor: party.createVendor,
            updateVendor: party.updateVendor,
          }
        : {}),

      /**
       * ⚠️ EACH DOCUMENT METHOD HAS ITS OWN GRANT. Reading the vault does not
       *    entitle a user to upload or to fetch a file. The gate only chooses
       *    between a live method and the not-connected one; the database still
       *    re-checks every call.
       */
      ...(hasPrivilege(DOCUMENT_VAULT, 'READ')
        ? {
            listDocumentFolders: documents.listDocumentFolders,
            listDocuments: documents.listDocuments,
          }
        : {}),
      ...(hasPrivilege(DOCUMENT_VAULT, 'READ') && hasPrivilege(DOCUMENT_VAULT, 'CREATE')
        ? { uploadDocument: documents.uploadDocument, createDocumentFolder: documents.createDocumentFolder }
        : {}),
      ...(hasPrivilege(DOCUMENT_VAULT, 'READ') && hasPrivilege(DOCUMENT_VAULT, 'DOWNLOAD')
        ? { createDocumentDownloadUrl: documents.createDocumentDownloadUrl }
        : {}),

      /**
       * The flat collections share four gateway methods keyed by `kind`, so the
       * per-kind grant is checked INSIDE them rather than by swapping the method
       * out. A user with Projects but not Currencies gets live projects and a
       * not-connected Currencies screen from the same four functions.
       */
      ...(flat
        ? {
            listMasterData: (kind: MasterDataKind, query: MfinListQuery) => (
              canRead(MASTER_DATA_INTERFACE[kind])
                ? admin.listMasterData(kind, query)
                : Promise.resolve(pendingPage<MasterDataRecord>(query))
            ),
            getMasterDataRecord: (kind: MasterDataKind, id: string) => (
              canRead(MASTER_DATA_INTERFACE[kind])
                ? admin.getMasterDataRecord(kind, id)
                : Promise.resolve(null)
            ),
            // ⚠️ Writes are NOT gated here beyond the read grant. `MfinCan` hides
            //    the buttons on CREATE/UPDATE and the RLS policy refuses the
            //    statement; adding a third frontend check would be a fourth place
            //    for the answer to drift, and the two that matter are already in
            //    place. What this must never do is swallow the refusal.
            createMasterDataRecord: admin.createMasterDataRecord,
            updateMasterDataRecord: admin.updateMasterDataRecord,
          }
        : {}),

      /**
       * ⚠️ READS AND WRITES MOVE TOGETHER, GATED ON THE SAME `READ` GRANT.
       *
       * Not because a read grant implies a write one — it does not, and the RLS
       * policy checks CREATE and UPDATE separately for every statement. It is
       * because a screen the user cannot READ is a screen they never reach, so
       * substituting its writes changes nothing they can see; and because the
       * alternative — gating writes on CREATE here as well — would put a third
       * copy of the permission rule in the frontend, beside `MfinCan` (which
       * hides the buttons) and the database (which is the one that matters).
       *
       * ⚠️ Passing this gate GRANTS NOTHING. It chooses which sentence an
       *    unauthorised user sees, and nothing else.
       */
      ...(canRead('MFIN_ADM_COA')
        ? {
            listChartsOfAccounts: admin.listChartsOfAccounts,
            listAccounts: admin.listAccounts,
            createChartOfAccounts: admin.createChartOfAccounts,
            updateChartOfAccounts: admin.updateChartOfAccounts,
            createAccount: admin.createAccount,
            updateAccount: admin.updateAccount,
          }
        : {}),
      ...(canRead('MFIN_ADM_PERIOD')
        ? {
            listFiscalCalendars: admin.listFiscalCalendars,
            listFiscalYears: admin.listFiscalYears,
            listAccountingPeriods: admin.listAccountingPeriods,
            createFiscalCalendar: admin.createFiscalCalendar,
            updateFiscalCalendar: admin.updateFiscalCalendar,
            createFiscalYear: admin.createFiscalYear,
            updateFiscalYear: admin.updateFiscalYear,
            createAccountingPeriod: admin.createAccountingPeriod,
            updateAccountingPeriod: admin.updateAccountingPeriod,
          }
        : {}),
      ...(canRead('MFIN_ADM_CODELIST')
        ? {
            listCodeLists: admin.listCodeLists,
            listCodeValues: admin.listCodeValues,
            // ⚠️ VALUES ONLY. There is no createCodeList / updateCodeList to
            //    substitute — `code_list` is a global definition table and the
            //    database revoked write access to it. The asymmetry is the shape
            //    of the Code Lists screen, not an omission here.
            createCodeValue: admin.createCodeValue,
            updateCodeValue: admin.updateCodeValue,
          }
        : {}),
      ...(canRead('MFIN_ADM_TAX_RATE')
        ? {
            listTaxRates: admin.listTaxRates,
            createTaxRate: admin.createTaxRate,
            updateTaxRate: admin.updateTaxRate,
          }
        : {}),
      ...(canRead('MFIN_ADM_BOOK')
        ? {
            listAccountingBooks: admin.listAccountingBooks,
            createAccountingBook: admin.createAccountingBook,
            updateAccountingBook: admin.updateAccountingBook,
          }
        : {}),
      ...(canRead('MFIN_ADM_SEQUENCE')
        ? {
            listDocumentSequences: admin.listDocumentSequences,
            createDocumentSequence: admin.createDocumentSequence,
            updateDocumentSequence: admin.updateDocumentSequence,
          }
        : {}),

      /**
       * ⚠️ THE LEDGER, THE REPORTS AND THE DASHBOARD ARE CONNECTED NOW — through
       *    RPCs, not table reads (20260930232000). `journal_entry`,
       *    `journal_entry_line` and `posting_batch` still have no SELECT policy,
       *    and a browser must not compute a trial balance from rows anyway.
       *
       *    Same discipline as above: ONE READ grant per screen chooses between the
       *    live answer and "not connected"; the server checks the same code again
       *    and is the one that decides.
       */
      runReport: (reportKey: string, query: ReportQuery) => (
        REPORT_INTERFACE[reportKey] && canRead(REPORT_INTERFACE[reportKey])
          ? ledger.runReport(reportKey, query)
          : Promise.resolve(pendingReport())
      ),
      ...(canRead('MFIN_DASHBOARD')
        ? {
            getDashboardSummary: ledger.getDashboardSummary,
            getMfinSetupStatus: ledger.getMfinSetupStatus,
            setUpMfin: ledger.setUpMfin,
          }
        : {}),
      ...(canRead('MFIN_ACC_JOURNAL')
        ? { listJournalEntries: ledger.listJournalEntries, getJournalEntry: ledger.getJournalEntry }
        : {}),
      ...(canRead('MFIN_ACC_BATCH')
        ? {
            listPostingBatches: ledger.listPostingBatches,
            getPostingBatch: ledger.getPostingBatch,
            getBatchReviewSummary: ledger.getBatchReviewSummary,
          }
        : {}),
      ...(canRead('MFIN_ACC_LEDGER') ? { queryGeneralLedger: ledger.queryGeneralLedger } : {}),
      ...(canRead('MFIN_MI_COLLECTIONS')
        ? { listCollections: ledger.listCollections, getCollectionsSummary: ledger.getCollectionsSummary }
        : {}),
      ...(canRead('MFIN_MO_EXPENSE') ? { listExpenses: ledger.listExpenses } : {}),
    }
  }, [organizations, activeOrganizationId, hasPrivilege])
}
