/**
 * Loads the accounting context the Stage 2B invoice RPCs demand.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ WHY THIS FILE EXISTS AT ALL
 * ─────────────────────────────────────────────────────────────────────────────
 * `fn_mfin_create_ar_invoice` requires a legal entity, an accounting book, an
 * accounting period, a payment term, and per line a project and an account —
 * every one a uuid, every one asserted against the caller's organization inside
 * a SECURITY DEFINER where RLS does not run. The ported MFIN form collected
 * none of them, so before this file there was no way to build a payload the
 * server would accept.
 *
 * Every read here is an ordinary RLS-gated SELECT through gateways that already
 * existed. Nothing new is granted, and nothing is filtered by tenant in the
 * client: `mfin-master-data.gateway` states the rule — tenant scoping is the
 * database's job.
 *
 * ⚠️ THE PERIOD → ENTITY JOIN IS THE REASON THIS IS NOT THREE LINES.
 *    An accounting period does not name its legal entity. It reaches one by
 *    `accounting_period → fiscal_year → fiscal_calendar → legal_entity_id`.
 *    Resolving that here, once, is what lets the form filter with a simple
 *    equality instead of performing joins in a render.
 */

import { useCallback, useEffect, useState } from 'react'
import { createMfinMasterDataGateway } from './mfin-master-data.gateway'
import { createMfinPartyGateway } from './mfin-party.gateway'
import { accountLabel, getPostableAccounts } from './account-semantics'
import type { InvoiceFormOptions, InvoiceOption, InvoicePartyOption, InvoiceServiceItemOption } from '../screens/InvoiceFormModal'
import { OTHER_VENDOR_CODE, OTHER_VENDOR_KEY } from './mfin-other-vendor'

/** Enough rows to populate a dropdown; more than this needs a search field. */
const PAGE = { page: 1, pageSize: 200, search: '' } as const

/**
 * ⚠️ AR posts revenue, AP posts expense, cost of revenue or a (non-control) asset.
 *
 *    EXACTLY the database's rule (20260930239000, `fn_mfin_document_line_guard`):
 *    the line trigger refuses any other `account_type_code` — including a
 *    missing one — so offering an unclassified or differently-typed account here
 *    only produced an error after the invoice was filled in. (This used to be a
 *    case-insensitive prefix match that also offered unclassified accounts on
 *    both sides.) Control accounts are removed by `getPostableAccounts`.
 */
const LINE_ACCOUNT_TYPES: Record<'ar' | 'ap', readonly string[]> = {
  ar: ['REVENUE'],
  ap: ['EXPENSE', 'COST_OF_REVENUE', 'ASSET'],
}
export function accountMatches(direction: 'ar' | 'ap', accountTypeCode: string | null): boolean {
  if (!accountTypeCode) return false
  return LINE_ACCOUNT_TYPES[direction].includes(accountTypeCode.trim().toUpperCase())
}

export interface InvoiceOptionsState {
  options: InvoiceFormOptions
  /**
   * ⚠️ REAL customers or vendors, keyed by UUID.
   *
   *    The prototype snapshot's `c:14` party keys are a different id space
   *    entirely, and its arrays are empty in production by design. The RPC
   *    casts the party id with `::uuid`, so the prefixed key cannot be used --
   *    it is not a spelling difference, it is a different value.
   */
  parties: InvoicePartyOption[]
  loading: boolean
  /**
   * ⚠️ An error here is NOT an empty dropdown.
   *
   *    A refused read and an empty table look identical once you coalesce them
   *    to `[]`, and the user is then told "there are no legal entities" when
   *    the truth is "you were not allowed to look". The screen must show this
   *    message instead of rendering a form that cannot be completed.
   */
  error: string | null
  reload: () => void
}

const EMPTY_PARTIES: InvoicePartyOption[] = []

const EMPTY: InvoiceFormOptions = {
  legalEntities: [], accountingBooks: [], accountingPeriods: [],
  paymentTerms: [], projects: [], accounts: [],
}

export async function loadInvoiceParties(
  organizationId: number,
  direction: 'ar' | 'ap',
): Promise<InvoicePartyOption[]> {
  const gateway = createMfinPartyGateway(organizationId)
  // ⚠️ `status: 'active'` ON THE SERVER. Filtering after a 200-row page used to
  //    drop active parties that sorted after 200 inactive ones; the database also
  //    refuses an inactive party on a new document (20260930239000).
  if (direction === 'ar') {
    const page = await gateway.listCustomers({ ...PAGE, status: 'active' })
    return page.rows.filter(r => r.active).map(r => ({
      // ⚠️ `customerId` -- the raw uuid -- NOT `id`, which the contract still
      //    documents as the prototype's prefixed key.
      id: r.customerId,
      name: r.code ? `${r.code} — ${r.name}` : r.name,
      organizationId: r.organizationId,
      paymentTermsDays: null,
      // The customer's default term — it pre-selects the form's term, whose
      // `due_days` then sets the due date.
      paymentTermId: r.paymentTermId ?? null,
      // Below the project (invoice-project-actions.ts): the customer's own legal entity and currency.
      legalEntityId: r.legalEntityId ?? null,
      defaultCurrencyCode: r.defaultCurrencyCode ?? null,
    }))
  }
  const page = await gateway.listVendors({ ...PAGE, status: 'active' })
  const vendors: InvoicePartyOption[] = page.rows.filter(r => r.active).map(r => ({
    id: r.vendorId,
    name: r.code ? `${r.code} — ${r.name}` : r.name,
    organizationId: r.organizationId,
    paymentTermsDays: null,
    paymentTermId: r.paymentTermId ?? null,
    isOther: (r.code ?? '').trim().toUpperCase() === OTHER_VENDOR_CODE,
  }))
  return vendors
}

/**
 * The BILL form's vendor list: every organization can bill a one-time supplier (20261109110000). Until its Other vendor
 * exists, it is offered anyway; saving the bill creates it (fn_mfin_ensure_other_vendor) and files the bill against it.
 * ⚠️ Bills only. Payment forms share `loadInvoiceParties` and must never offer a vendor that does not exist yet.
 */
export function withOtherVendorOption(vendors: InvoicePartyOption[], organizationId: number): InvoicePartyOption[] {
  if (vendors.some(v => v.isOther)) return vendors
  return [...vendors, { id: OTHER_VENDOR_KEY, name: 'Other (one-time supplier)', organizationId, paymentTermsDays: null, paymentTermId: null, isOther: true }]
}

export async function loadInvoiceFormOptions(
  organizationId: number,
  direction: 'ar' | 'ap',
): Promise<InvoiceFormOptions> {
  const gateway = createMfinMasterDataGateway(organizationId)

  const [entities, terms, projects, books, calendars, charts, items] = await Promise.all([
    gateway.listMasterData('legal-entity', PAGE),
    gateway.listMasterData('payment-term', PAGE),
    gateway.listMasterData('project', PAGE),
    gateway.listAccountingBooks(PAGE),
    gateway.listFiscalCalendars(PAGE),
    gateway.listChartsOfAccounts(PAGE),
    // Products & Services (issue #36) are a convenience on the line: a read the
    // user may not be granted (or a 239000 not yet applied) must not take the
    // whole invoice form down with it.
    gateway.listMasterData('service-item', { ...PAGE, status: 'active' }).catch(() => null),
  ])

  const label = (code: string, name: string): string =>
    code && name ? `${code} — ${name}` : name || code

  // ── Periods: the three-hop join, resolved once ─────────────────────────────
  // calendar → its entity; year → its calendar; period → its year.
  const calendarEntity = new Map<string, string | null>(
    calendars.rows.map(c => [c.id, c.legalEntityId]),
  )
  const yearPages = await Promise.all(
    calendars.rows.map(c => gateway.listFiscalYears(c.id, PAGE).then(p => ({ calendarId: c.id, rows: p.rows }))),
  )
  const periodPages = await Promise.all(
    yearPages.flatMap(y =>
      y.rows.map(year =>
        gateway.listAccountingPeriods(year.id, PAGE).then(p => ({
          entityId: calendarEntity.get(y.calendarId) ?? null,
          yearName: year.fiscalYearName,
          rows: p.rows,
        })),
      ),
    ),
  )
  const accountingPeriods: InvoiceOption[] = periodPages.flatMap(p =>
    p.rows
      // ⚠️ OPEN periods only: a CLOSED period refuses the posting at commit
      //    (trg_mfin_guard_journal_period), after the form was filled in.
      .filter(r => r.active && (r.statusCode ?? 'OPEN').toUpperCase() === 'OPEN')
      .map(r => ({
        id: r.id,
        // The year is part of the label because period names repeat every year
        // and "Period 3" alone is ambiguous across two open years.
        label: `${p.yearName} · ${r.periodName}`,
        legalEntityId: p.entityId,
        // The period's own dates, so the form can put an invoice in the period that covers its date
        // (mfin-invoice-period.ts) instead of leaving the period on whatever was picked first.
        startDate: r.startDate,
        endDate: r.endDate,
      })),
  )

  // ── Accounts: through the chart, which is what carries the entity ──────────
  const accountPages = await Promise.all(
    charts.rows.map(coa =>
      gateway.listAccounts(coa.id, PAGE).then(p => ({ entityId: coa.legalEntityId, rows: p.rows })),
    ),
  )
  const accounts: InvoiceOption[] = accountPages.flatMap(p =>
    // ⚠️ ONE SHARED RULE, NOT A COPY OF IT. `getPostableAccounts` is the same
    //    function `mfin-settlement-options.ts` calls: a heading in the tree is
    //    not somewhere an entry may post, and offering one produces a refusal at
    //    journal time that nobody can act on from an invoice screen. This file
    //    and that one used to hold the expression separately, which is how they
    //    would have drifted.
    getPostableAccounts(p.rows)
      // The AR/AP type question stays HERE. It is about which side of the
      // business this form is on, not about whether the account can be posted
      // to at all, and no other caller wants it.
      .filter(r => accountMatches(direction, r.accountTypeCode))
      .map(r => ({
        id: r.id,
        label: accountLabel(r),
        legalEntityId: p.entityId,
        accountTypeCode: r.accountTypeCode ?? null,
      })),
  )

  // ── Products & Services: the item's chart names its entity ─────────────────
  const chartEntity = new Map(charts.rows.map(c => [c.id, c.legalEntityId]))
  const offeredAccounts = new Set(accounts.map(a => a.id))
  const serviceItems: InvoiceServiceItemOption[] = (items?.rows ?? [])
    .filter(r => r.active)
    .map(r => {
      const raw = direction === 'ar' ? r.extra.defaultRevenueAccountId : r.extra.defaultCogsAccountId
      const accountId = typeof raw === 'string' && offeredAccounts.has(raw) ? raw : null
      const chartId = typeof r.extra.chartOfAccountsId === 'string' ? r.extra.chartOfAccountsId : null
      return {
        id: r.id, label: label(r.code, r.name), name: r.name, accountId,
        legalEntityId: chartId ? chartEntity.get(chartId) ?? null : null,
      }
    })

  return {
    legalEntities: entities.rows.filter(r => r.active).map(r => ({ id: r.id, label: label(r.code, r.name) })),
    // ⚠️ `dueDays` travels with the term: it is what turns "Net 45" into a due
    //    date. It used to be dropped here, so every invoice was due in 30 days.
    paymentTerms: terms.rows.filter(r => r.active).map(r => ({
      id: r.id,
      label: label(r.code, r.name),
      dueDays: typeof r.extra.dueDays === 'number' ? r.extra.dueDays : null,
    })),
    // ⚠️ Tagged with the project's legal entity (issue #39): the form offers a
    //    line only the chosen entity's projects.
    projects: projects.rows.filter(r => r.active).map(r => ({
      id: r.id, label: label(r.code, r.name),
      legalEntityId: typeof r.extra.legalEntityId === 'string' ? r.extra.legalEntityId : null,
      // The project's own billing settings (mfin-invoice-project-defaults.ts). They were READ by the
      // gateway all along and dropped here, which is why a project's rate of 45 never reached the line.
      customerId: typeof r.extra.customerId === 'string' ? r.extra.customerId : null,
      paymentTermId: typeof r.extra.paymentTermId === 'string' ? r.extra.paymentTermId : null,
      billingCurrencyCode: typeof r.extra.billingCurrencyCode === 'string' ? r.extra.billingCurrencyCode : null,
      billingTypeCode: typeof r.extra.billingTypeCode === 'string' ? r.extra.billingTypeCode : null,
      billRate: r.extra.customerBillRate == null ? null : String(r.extra.customerBillRate),
    })),
    accountingBooks: books.rows
      .filter(r => r.active)
      // MFIN-001: the book's functional currency IS the invoice's currency (the
      // server derives it from the book), so the form shows it read-only.
      .map(r => ({
        id: r.id, label: label(r.bookCode, r.bookName), legalEntityId: r.legalEntityId,
        currencyCode: r.functionalCurrencyCode?.trim() || null,
      })),
    accountingPeriods,
    accounts,
    serviceItems,
  }
}

/**
 * Loads the options for one organization.
 *
 * ⚠️ `organizationId` may be null — a user granted in several organizations has
 *    no single answer to "which tenant is this invoice for", and this app has
 *    no organization switcher to ask them with. `useMfinData` already refuses
 *    to guess in exactly that case; so does this.
 */
export function useInvoiceFormOptions(
  organizationId: number | null,
  direction: 'ar' | 'ap',
): InvoiceOptionsState {
  const [options, setOptions] = useState<InvoiceFormOptions>(EMPTY)
  const [parties, setParties] = useState<InvoicePartyOption[]>(EMPTY_PARTIES)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [token, setToken] = useState(0)
  const reload = useCallback(() => setToken(t => t + 1), [])

  useEffect(() => {
    if (organizationId === null) {
      setOptions(EMPTY)
      setParties(EMPTY_PARTIES)
      setError('This invoice form needs one organization, and your account is granted in more than one (or none).')
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    Promise.all([
      loadInvoiceFormOptions(organizationId, direction),
      loadInvoiceParties(organizationId, direction),
    ])
      .then(([loaded, loadedParties]) => {
        if (cancelled) return
        setOptions(loaded)
        setParties(direction === 'ap' ? withOtherVendorOption(loadedParties, organizationId) : loadedParties)
        setError(null)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        // ⚠️ Options are cleared AND the error is set. Leaving stale options on
        //    screen beside an error message invites a save built from data the
        //    app has just admitted it cannot vouch for.
        setOptions(EMPTY)
        setParties(EMPTY_PARTIES)
        setError(err instanceof Error ? err.message : 'Could not load the invoice form’s reference data.')
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [organizationId, direction, token])

  return { options, parties, loading, error, reload }
}
