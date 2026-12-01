import { rethrowIntegrityError } from './mfin-integrity-errors'
import { logSupabaseError } from '../../../lib/supabase-error'
import { normalizeCode, normalizeName, normalizeRequiredName, normalizeSearch } from './text-normalize'
import { saveParty } from '../../parties/services/party.service'
import type { Customer, PartyInput, PartyKind, Vendor } from '../../parties/types/party.types'
import type {
  CustomerInput, CustomerRecord, MfinListQuery, MfinPage, VendorInput, VendorRecord,
} from './mfin-contracts'
import { dbFrom } from '../../../lib/db'

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * THE ONE PART OF MFIN THAT READS AND WRITES REAL DATA.
 * ═════════════════════════════════════════════════════════════════════════════
 *
 * `customer` and `vendor` are the only MFIN business tables with RLS policies.
 * `20260911133000_register_mfin_parties.sql` gives each of them four, every one
 * keyed to the same privilege model the frontend asks about:
 *
 *     using (fn_has_interface_privilege_in_org(organization_id,
 *                                              array['CUSTOMERS'], 'READ'))
 *
 * Every other MFIN table has RLS ENABLED and NO POLICY, so a browser read of one
 * returns zero rows — indistinguishable from an empty tenant. Those stay on
 * `pendingDataGateway`, which says "not connected" instead of lying. This file
 * exists because these two tables are genuinely different.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ THE GRANT THE DATABASE CHECKS IS NOT THE GRANT THE PAGE CHECKS
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The Money In Customer page is gated on `MFIN_MI_CUSTOMER`. The RLS policy is
 * keyed to `CUSTOMERS` — the hidden security anchor 20260912100000 kept alive
 * for exactly this reason. They are different interface codes, and today's roles
 * happen to hold both.
 *
 * A user holding only `MFIN_MI_CUSTOMER` therefore passes the route guard, loads
 * the screen, and gets zero rows from a policy that refused them. That is the
 * "empty vs blocked" confusion this product has spent several passes removing,
 * so `RLS_ANCHOR_CODE` below names the code the DATABASE will check and
 * `useMfinPartyGateway` refuses to pretend: no anchor grant, `notConnected`.
 *
 * ⚠️ THAT IS A REPORT, NOT A BYPASS. It never widens access — it only declines
 *    to render an empty grid as though the tenant had no customers.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ TENANT SCOPING: THE DATABASE DECIDES WHAT MAY BE SEEN; THE ACTIVE
 *    ORGANIZATION DECIDES WHAT IS SHOWN
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The SELECT policy evaluates the caller's privilege per row, so a user sees
 * only organizations they are granted in — that is the security boundary and
 * nothing here widens it. But a user granted in TWO organizations used to get
 * both tenants' customers mixed in one list while every write went to one of
 * them. Since issues #35–#46 the list is narrowed to the ACTIVE organization
 * (`resolveMfinOrganizationId`) whenever one is resolved: not added security,
 * the cross-cutting rule "every read is scoped to the active organization".
 * With no resolved organization nothing is filtered and the database's answer
 * stands.
 *
 * Writes are the other direction: `organization_id` is a COLUMN the insert
 * supplies, and the INSERT policy checks the caller holds CREATE in whatever
 * organization that column names. See `organizationIdFor`.
 */

/**
 * The interface code the customer/vendor RLS policies actually evaluate.
 *
 * ⚠️ CHANGED FROM `CUSTOMERS` / `VENDORS` (2026-09-24, found by a live browser
 *    test). The live policies no longer name the hidden anchors — they read
 *    `mfin.fn_mfin_privileged_orgs(array['MFIN_MI_CUSTOMER'], …)` and
 *    `array['MFIN_MO_VENDOR']`. An MFIN tenant admin (who holds every MFIN
 *    interface and neither anchor) was told "Customers is not connected to a data
 *    source yet" while the database would have returned their rows. Still a
 *    report, never a bypass: the code named here is the one the database checks.
 *    If the policies change again, change this with them (probe:
 *    `select qual from pg_policies where tablename = 'customer'`).
 */
export const RLS_ANCHOR_CODE = { customer: 'MFIN_MI_CUSTOMER', vendor: 'MFIN_MO_VENDOR' } as const

const table = (kind: PartyKind) => dbFrom(kind)

/**
 * The columns each list reads.
 *
 * ⚠️ A LITERAL per kind, not a built string: supabase-js infers the row type from
 *    the string, so a runtime-joined value erases it. And ⚠️ every name here must
 *    exist — PostgREST rejects the whole query for one unknown column.
 *
 * `select('*')` would have been shorter and is what `party.service.ts` uses. It is
 * avoided here because a list screen that selects `*` silently starts shipping
 * every column a later migration adds, including ones nobody meant to expose.
 */
const CUSTOMER_COLUMNS =
  'id, organization_id, customer_code, customer_name, legal_name, customer_description, legal_entity_id, ' +
  'payment_term_id, receivable_account_id, default_currency_code, tax_identifier, billing_email, ' +
  'bank_name, bank_account_last4, image_url, website_url, fax_number, status, ' +
  'address_line_1, address_line_2, country_id, state_id, city_id, postal_code, ' +
  'primary_contact_name, primary_contact_email, primary_contact_phone, primary_contact_mobile'

const VENDOR_COLUMNS =
  // ⚠️ `legal_name` is here because 20260922100000 ADDED IT AND WAS APPLIED.
  //    Naming it before that would have been `42703` on the whole query, which
  //    is a blank Vendor list with no stated cause — the reason the frontend was
  //    held back until the column existed rather than shipped hopefully.
  'id, organization_id, vendor_code, vendor_name, legal_name, vendor_description, legal_entity_id, ' +
  // ⚠️ No `billing_email`: the vendor table has no such column (see party.types.ts).
  //    Its organization-level address is `vendor_email`, which is a different field
  //    with a different meaning, and PostgREST rejects the whole query for one
  //    unknown column — so asking for it would have broken the Vendor list entirely.
  'payment_term_id, payable_account_id, default_currency_code, tax_identifier, ' +
  'vendor_email, is_1099, w9_status, bank_name, bank_account_last4, image_url, website_url, ' +
  'fax_number, status, address_line_1, address_line_2, country_id, state_id, city_id, postal_code, ' +
  'primary_contact_name, primary_contact_email, primary_contact_phone, primary_contact_mobile'

/**
 * `status` is a string on both tables, and 'ACTIVE' is the only value that means active.
 *
 * ⚠️ Not `status !== 'INACTIVE'`. An unrecognised value — a new state a later
 *    migration introduces — must not silently read as active on a screen that
 *    shows an Active/Inactive pill.
 */
const ACTIVE = 'ACTIVE'
const isActive = (status: string) => status === ACTIVE

function toCustomer(row: Customer): CustomerRecord {
  return {
    // ⚠️ The raw uuid, not the `c:14` prefix the contract's older comment describes.
    //    That prefix belongs to the in-memory prototype adapter, which mints its own
    //    ids; a real row already has a unique key and inventing a second spelling of
    //    it would mean two ways to name the same customer.
    id: row.id,
    customerId: row.id,
    organizationId: row.organization_id,
    code: row.customer_code,
    name: row.customer_name,
    legalName: row.legal_name ?? null,
    description: row.customer_description,
    legalEntityId: row.legal_entity_id ?? null,
    paymentTermId: row.payment_term_id ?? null,
    receivableAccountId: row.receivable_account_id ?? null,
    defaultCurrencyCode: row.default_currency_code ?? null,
    taxIdentifier: row.tax_identifier,
    billingEmail: row.billing_email,
    bankName: row.bank_name,
    bankAccountLast4: row.bank_account_last4,
    imageUrl: row.image_url,
    websiteUrl: row.website_url,
    faxNumber: row.fax_number,
    active: isActive(row.status),
    addressLine1: row.address_line_1,
    addressLine2: row.address_line_2,
    countryId: row.country_id,
    stateId: row.state_id,
    cityId: row.city_id,
    postalCode: row.postal_code,
    primaryContactName: row.primary_contact_name,
    primaryContactEmail: row.primary_contact_email,
    primaryContactPhone: row.primary_contact_phone,
    primaryContactMobile: row.primary_contact_mobile,
  }
}

function toVendor(row: Vendor): VendorRecord {
  return {
    id: row.id,
    vendorId: row.id,
    organizationId: row.organization_id,
    code: row.vendor_code,
    name: row.vendor_name,
    legalName: row.legal_name ?? null,
    description: row.vendor_description,
    vendorEmail: row.vendor_email,
    legalEntityId: row.legal_entity_id ?? null,
    paymentTermId: row.payment_term_id ?? null,
    payableAccountId: row.payable_account_id ?? null,
    // ⚠️ `?? null`, not `Boolean(...)`. "Not recorded" is a third answer the
    //    screen renders distinctly — see the TriState note in PartyScreen.
    is1099: row.is_1099 ?? null,
    w9Status: row.w9_status ?? null,
    defaultCurrencyCode: row.default_currency_code ?? null,
    taxIdentifier: row.tax_identifier,
    // ⚠️ Always null for a vendor, and that is the truth rather than a gap:
    //    `MfinPartyProfile.billingEmail` is shared by both parties but only
    //    `customer` has the column. The screen shows "—", which is correct.
    billingEmail: null,
    bankName: row.bank_name,
    bankAccountLast4: row.bank_account_last4,
    imageUrl: row.image_url,
    websiteUrl: row.website_url,
    faxNumber: row.fax_number,
    active: isActive(row.status),
    addressLine1: row.address_line_1,
    addressLine2: row.address_line_2,
    countryId: row.country_id,
    stateId: row.state_id,
    cityId: row.city_id,
    postalCode: row.postal_code,
    primaryContactName: row.primary_contact_name,
    primaryContactEmail: row.primary_contact_email,
    primaryContactPhone: row.primary_contact_phone,
    primaryContactMobile: row.primary_contact_mobile,
  }
}

/** The columns a text search scans, per kind. Server-side, so paging stays correct. */
const SEARCH_COLUMNS: Readonly<Record<PartyKind, string[]>> = {
  customer: ['customer_code', 'customer_name', 'primary_contact_name', 'billing_email', 'tax_identifier'],
  // ⚠️ `vendor_email`, not `billing_email` — the vendor table has no billing_email.
  vendor: ['vendor_code', 'vendor_name', 'primary_contact_name', 'vendor_email', 'tax_identifier'],
}

/** Sort keys the grid offers → the column each one means. Anything else falls back to name. */
const SORT_COLUMNS: Readonly<Record<PartyKind, Readonly<Record<string, string>>>> = {
  customer: { code: 'customer_code', name: 'customer_name', currency: 'default_currency_code', status: 'status' },
  vendor: { code: 'vendor_code', name: 'vendor_name', currency: 'default_currency_code', status: 'status' },
}

const DEFAULT_PAGE_SIZE = 25

/**
 * One list query, applied server-side.
 *
 * ⚠️ SEARCH, STATUS, SORT AND PAGING ALL RUN IN THE DATABASE. Fetching every row
 *    and filtering in the browser would produce a `total` that counts the page
 *    rather than the collection, and would ship every customer to every user's
 *    machine on a screen whose whole point is that the server decides what they
 *    may see.
 *
 * ⚠️ `count: 'exact'` is what makes `total` honest. Without it a screen showing
 *    "25 of 25" for a tenant with 900 customers is not a rounding error, it is a
 *    false statement about the size of the book.
 */
async function listParty<TRow, TOut>(
  kind: PartyKind,
  columns: string,
  map: (row: TRow) => TOut,
  query: MfinListQuery,
  organizationId: number | null = null,
): Promise<MfinPage<TOut>> {
  const page = Math.max(1, query.page ?? 1)
  const pageSize = Math.max(1, query.pageSize ?? DEFAULT_PAGE_SIZE)
  const from = (page - 1) * pageSize

  let request = table(kind).select(columns, { count: 'exact' })
  if (organizationId != null) request = request.eq('organization_id', organizationId)

  const search = normalizeSearch(query.search)
  if (search) {
    // ⚠️ Commas and parentheses are `or()` syntax to PostgREST, so a search for
    //    "Smith, J (Ltd)" would be parsed as filter structure rather than text.
    //    Stripped rather than escaped: PostgREST has no escape for them here.
    const safe = normalizeSearch(search.replace(/[(),*]/g, ' '))
    if (safe) {
      request = request.or(SEARCH_COLUMNS[kind].map((column) => `${column}.ilike.%${safe}%`).join(','))
    }
  }

  if (query.status === 'active') request = request.eq('status', ACTIVE)
  else if (query.status === 'inactive') request = request.neq('status', ACTIVE)

  const sortColumn = SORT_COLUMNS[kind][query.sortKey ?? ''] ?? SORT_COLUMNS[kind].name
  request = request.order(sortColumn, { ascending: query.sortDir !== 'desc' })

  const { data, error, count } = await request.range(from, from + pageSize - 1)
  if (error) {
    logSupabaseError(`mfinParty:list:${kind}`, error)
    // ⚠️ THROWN, NOT SWALLOWED INTO AN EMPTY PAGE. A failed read must never
    //    render as "no records" — the screen has a separate error state and a
    //    retry, and this is what reaches it.
    throw error
  }

  return {
    rows: (data as TRow[] ?? []).map(map),
    total: count ?? 0,
    page,
    pageSize,
    // ⚠️ Absent, not false-y by accident: these rows came from a real table, so
    //    an empty result here genuinely means the tenant has none.
  }
}

async function getParty<TRow, TOut>(
  kind: PartyKind,
  columns: string,
  map: (row: TRow) => TOut,
  id: string,
): Promise<TOut | null> {
  const { data, error } = await table(kind).select(columns).eq('id', id).maybeSingle()
  if (error) {
    logSupabaseError(`mfinParty:get:${kind}`, error)
    throw error
  }
  return data ? map(data as TRow) : null
}

/**
 * The MFIN form's shape → the shape `party.service.ts` already writes.
 *
 * ⚠️ Reuses `saveParty` rather than issuing its own insert. That function owns
 *    the geography consistency checks (a city must belong to its state, a state
 *    to its country) and stamps `created_by` / `updated_by` from the session.
 *    A second write path here would be a second place for those rules to live,
 *    and the one that forgot them would be this one.
 */
function toPartyInput(kind: PartyKind, input: CustomerInput | VendorInput, organizationId: number): PartyInput {
  const vendor = kind === 'vendor' ? (input as VendorInput) : null
  const customer = kind === 'customer' ? (input as CustomerInput) : null
  return {
    organization_id: organizationId,
    /**
     * ⚠️ `?? null`, NEVER `?? ''`. THIS LINE WAS THE CUSTOMER-CREATE DEFECT.
     *
     * These four are `uuid` / code columns, and every one of them used to be
     * coerced to an empty string because `PartyInput` typed them as bare
     * `string`. The MFIN party form cannot offer a picker for any of them unless
     * the user holds the Administration read grant, so on a normal create all
     * four arrived null — and the insert went out as
     *
     *     legal_entity_id: ''   payment_term_id: ''   receivable_account_id: ''
     *
     * which PostgreSQL refuses outright:
     *
     *     22P02  invalid input syntax for type uuid: ""
     *
     * Not an RLS refusal, not a validation failure, not a race — a payload the
     * database could never accept, on every attempt, for every user. The row was
     * never written and never could be.
     *
     * `null` is what "the user did not supply this" means. Where the column is
     * NOT NULL the database answers `23502` and NAMES THE COLUMN, which the form
     * can show; `22P02` named nothing and was the same message whichever field
     * was missing.
     */
    legal_entity_id: input.legalEntityId ?? null,
    code: normalizeCode(input.code),
    // Canonical form (trim + collapse); the 239000 trigger stores the same.
    name: normalizeRequiredName(input.name),
    // ⚠️ BOTH PARTIES, since 20260922100000. `payload()` spreads the key on
    //    each branch, so `undefined` still means "leave the stored value alone".
    legal_name: normalizeName(vendor ? vendor.legalName : customer?.legalName),
    description: input.description,
    tax_identifier: input.taxIdentifier,
    default_currency_code: input.defaultCurrencyCode ?? null,
    payment_term_id: input.paymentTermId ?? null,
    account_id: (vendor ? vendor.payableAccountId : customer?.receivableAccountId) ?? null,
    bank_name: normalizeName(input.bankName),
    bank_account_last4: input.bankAccountLast4,
    billing_email: input.billingEmail,
    vendor_email: vendor?.vendorEmail ?? null,
    // ⚠️ `is_1099` is NOT NULL on the vendor table while the form's third state is
    //    "not recorded". Null becomes false at the boundary and the screen keeps
    //    showing "not recorded" from its own null — the column cannot hold the
    //    distinction, so the frontend does, and this is the only place they meet.
    is_1099: vendor?.is1099 ?? false,
    /**
     * ⚠️ `'NOT_REQUIRED'`, NOT `''`. `vendor.w9_status` is NOT NULL with no
     *    default (live probe), so an empty string satisfies the constraint and
     *    means nothing — and the Administration form, which has been writing
     *    this table successfully all along, sends
     *    `values.w9Status.trim() || 'NOT_REQUIRED'`. Two writers to one column
     *    disagreeing about its resting value is how a CHECK constraint or a
     *    report finds one of them later. This adopts the existing semantic
     *    rather than inventing a second one, and adds no database default.
     */
    w9_status: vendor?.w9Status?.trim() || 'NOT_REQUIRED',
    status: input.active ? ACTIVE : 'INACTIVE',
    address_line_1: normalizeName(input.addressLine1),
    address_line_2: normalizeName(input.addressLine2),
    country_id: input.countryId,
    state_id: input.stateId,
    city_id: input.cityId,
    postal_code: input.postalCode,
    image_url: input.imageUrl,
    website_url: input.websiteUrl,
    primary_contact_name: normalizeName(input.primaryContactName),
    primary_contact_email: input.primaryContactEmail,
    primary_contact_phone: input.primaryContactPhone,
    primary_contact_mobile: input.primaryContactMobile,
    fax_number: input.faxNumber,
  }
}

export interface MfinPartyGateway {
  listCustomers(query: MfinListQuery): Promise<MfinPage<CustomerRecord>>
  getCustomer(id: string): Promise<CustomerRecord | null>
  createCustomer(input: CustomerInput): Promise<{ id: string }>
  updateCustomer(id: string, input: CustomerInput): Promise<{ id: string }>
  listVendors(query: MfinListQuery): Promise<MfinPage<VendorRecord>>
  getVendor(id: string): Promise<VendorRecord | null>
  createVendor(input: VendorInput): Promise<{ id: string }>
  updateVendor(id: string, input: VendorInput): Promise<{ id: string }>
}

/**
 * Builds the gateway for one authenticated session.
 *
 * `organizationId` comes from the caller, which reads it from `useAuth()`. It is
 * a parameter rather than a module constant precisely so that nothing in this
 * file can hardcode a tenant.
 */
export function createMfinPartyGateway(organizationId: number | null): MfinPartyGateway {
  /**
   * ⚠️ REFUSES RATHER THAN GUESSING. With no resolved organization — auth still
   *    loading, or a user whose grants span several and who has not been asked
   *    which — there is no correct value to write, and the INSERT policy would
   *    refuse whatever was invented anyway. Throwing here produces a message the
   *    form shows with the user's input intact, which beats a PostgREST 42501.
   */
  function organizationIdFor(): number {
    if (organizationId == null) {
      throw new Error(
        'No single organization is resolved for this session, so there is nowhere to file this record. ' +
        'Ask an administrator which organization you should be working in.',
      )
    }
    return organizationId
  }

  return {
    listCustomers: (query) => listParty<Customer, CustomerRecord>('customer', CUSTOMER_COLUMNS, toCustomer, query, organizationId),
    getCustomer: (id) => getParty<Customer, CustomerRecord>('customer', CUSTOMER_COLUMNS, toCustomer, id),
    async createCustomer(input) {
      const row = await saveParty('customer', undefined, toPartyInput('customer', input, organizationIdFor()))
        .catch(rethrowIntegrityError)
      return { id: row.id }
    },
    async updateCustomer(id, input) {
      const row = await saveParty('customer', id, toPartyInput('customer', input, organizationIdFor()))
        .catch(rethrowIntegrityError)
      return { id: row.id }
    },

    listVendors: (query) => listParty<Vendor, VendorRecord>('vendor', VENDOR_COLUMNS, toVendor, query, organizationId),
    getVendor: (id) => getParty<Vendor, VendorRecord>('vendor', VENDOR_COLUMNS, toVendor, id),
    async createVendor(input) {
      const row = await saveParty('vendor', undefined, toPartyInput('vendor', input, organizationIdFor()))
        .catch(rethrowIntegrityError)
      return { id: row.id }
    },
    async updateVendor(id, input) {
      const row = await saveParty('vendor', id, toPartyInput('vendor', input, organizationIdFor()))
        .catch(rethrowIntegrityError)
      return { id: row.id }
    },
  }
}
