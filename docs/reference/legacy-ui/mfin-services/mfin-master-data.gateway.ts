import { integrityErrorMessage } from './mfin-integrity-errors'
import { supabase } from '../../../lib/supabase'
import { normalizeRequiredName, normalizeSearch } from './text-normalize'
import { logSupabaseError } from '../../../lib/supabase-error'
import {
  MfinReadOnlyError, MfinSchemaMismatchError,
  type AccountInput, type AccountRecord,
  type AccountingBookInput, type AccountingBookRecord, type MfinBookType,
  type AccountingPeriodInput, type AccountingPeriodRecord,
  type ChartOfAccountsInput, type ChartOfAccountsRecord,
  type CodeListRecord, type CodeValueInput, type CodeValueRecord,
  type DocumentSequenceInput, type DocumentSequenceRecord,
  type FiscalCalendarInput, type FiscalCalendarRecord,
  type FiscalYearInput, type FiscalYearRecord,
  type MasterDataInput, type MasterDataKind, type MasterDataRecord,
  type MfinListQuery, type MfinPage,
  type TaxRateInput, type TaxRateRecord,
} from './mfin-contracts'
import { dbFrom } from '../../../lib/db'

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * THE MFIN ADMINISTRATION MASTER DATA, AGAINST THE REAL TABLES.
 * ═════════════════════════════════════════════════════════════════════════════
 *
 * Stage 1 RLS (`20260913100000_mfin_master_data_rls.sql`) is live: eighteen
 * master-data tables now carry SELECT / INSERT / UPDATE / DELETE policies keyed
 * to the same privilege model the frontend asks about, so these screens can stop
 * saying "not connected" and start saying what the database says.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ WHAT "CONNECTED" MEANS HERE: READ / CREATE / UPDATE. NOT DELETE.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The flat collections are READ, CREATE and UPDATE connected. They are not
 * "fully CRUD connected", and the difference is not pedantry — it is the whole
 * reason there is no `deleteMasterDataRecord` on the interface below.
 *
 * ⚠️ DELETE IS ABSENT BY DECISION, NOT BY OMISSION. The RLS policy permits it;
 *    the PRODUCT has no delete workflow. No Administration screen has ever
 *    offered a delete control, and none of them has anything a delete would need
 *    settled first: whether removing a payment term that invoices reference is a
 *    hard delete or a deactivation, what happens to rows pointing at the deleted
 *    one, and whether "Inactive" — which every one of these screens already has
 *    — is the intended retirement path anyway. It almost certainly is.
 *
 *    Adding the method because the policy allows it would be implementing a
 *    business rule from a permission, which is exactly backwards. The absence of
 *    the method is what keeps that decision visible instead of pre-empted.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ EVERY COLUMN NAME IN THIS FILE IS DECLARED, ONCE, IN THE TABLE BELOW.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Not because declaring things is tidy — because of how PostgREST fails. ONE
 * unknown column rejects the WHOLE query. Not that column: the query. The screen
 * gets an error, or worse a zero-row result, and nothing on it says which of the
 * twenty names was wrong. This product has already shipped that bug once, when
 * `billing_email` was requested from `vendor`, which has no such column — it
 * would have emptied the entire Vendor list.
 *
 * So there is no `select('*')` here, and there is no column name anywhere else
 * in the frontend. `TABLES` is the single place a live column is named, and
 * `translateError` below turns PostgREST's 42703 into a message that says the
 * table and the column rather than a blank grid.
 *
 * ⚠️ The names come from the live audit supplied with this task. Where the audit
 *    did not enumerate a table, the entry says so in its own comment. A guess is
 *    marked as a guess; it is not laundered into a fact by being written down.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ TENANT SCOPING IS THE DATABASE'S JOB ON READ, AND OURS ON WRITE
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * No read below filters by `organization_id`. The SELECT policy evaluates
 * `fn_has_interface_privilege_in_org(organization_id, …)` per row, so the user
 * already sees exactly the organizations they are granted in. A client-side
 * `.eq('organization_id', …)` would add no security — it would only narrow an
 * already-correct answer, and become a second, weaker copy of a rule the
 * database owns.
 *
 * Writes are the other direction. `organization_id` is a COLUMN the insert
 * supplies, and the INSERT policy checks the caller holds CREATE in whatever
 * organization that column names. Which is why `tenancy` below is not
 * decoration:
 *
 *   'direct'  the table has `organization_id` → a write must supply it.
 *   'parent'  it does NOT → a write must NOT supply it, and its tenant is
 *             derived by the policy through its foreign key. Sending an
 *             `organization_id` to one of these is a 42703 on a column that was
 *             never there.
 *   'global'  no tenant at all (`currency`, `code_list`) → read-only, and the
 *             database revoked INSERT/UPDATE/DELETE from `authenticated` so a
 *             write is refused twice over.
 */

// ── The one place a live column is named ─────────────────────────────────────

type Tenancy = 'direct' | 'parent' | 'global'

interface ExtraColumnSpec {
  /** The live column this descriptor key maps to. */
  column: string
  /** Numbers are sent as numbers; everything else as-is. */
  numeric?: boolean
}

interface MasterTableSpec {
  table: string
  tenancy: Tenancy
  /** The primary key column. ⚠️ `currency` is keyed by its ISO code, not an id. */
  idColumn: string
  codeColumn: string
  nameColumn: string
  /**
   * ⚠️ NULL ON EVERY TABLE, AND THAT IS A FINDING RATHER THAN AN OVERSIGHT.
   *
   * Not one table in the live audit carries a description column — not
   * `payment_term` (confirmed previously), and not `legal_entity`,
   * `chart_of_accounts`, `accounting_book`, `fiscal_calendar`,
   * `document_sequence`, `code_list` or `code_value` in the audit supplied with
   * this task. The shared master-data screen renders a Description field by
   * default, so leaving this unset would have put an input in front of the user
   * whose value had nowhere to go and would have failed every insert.
   */
  descriptionColumn: string | null
  /** The literal select list. See the header: built once, never concatenated. */
  columns: string
  searchColumns: string[]
  /** Grid sort key → live column. Anything unrecognised falls back to the name. */
  sortColumns: Record<string, string>
  /** Descriptor extra-column key → live column. */
  extra: Record<string, ExtraColumnSpec>
  /** Global reference data: reads, never writes. */
  readOnly?: boolean
  /**
   * ⚠️ THERE IS DELIBERATELY NO PER-TABLE `stampsAudit` FLAG HERE.
   *
   * There was one, briefly, and `legal_entity` was the only entry that set it.
   * Then Administration → Payment Terms → Create returned
   *
   *     23502  null value in column "created_by" of relation "payment_term"
   *
   * which is the same failure from the same cause on a second table. Two tables
   * proven the same way are not two special cases; they are a convention whose
   * opt-in was shaped backwards. Audit stamping now lives in `insertRow` /
   * `updateRowById` and applies to every table, with the exclusion list
   * `TABLES_WITHOUT_AUDIT_COLUMNS` near those helpers as the only lever.
   */
  /**
   * For a PARENT-owned table: the embedded owner column to filter the ACTIVE
   * organization by (`chart_of_accounts.organization_id`). `columns` must embed
   * that parent with `!inner`, or the filter would only blank the embed rather
   * than drop the row.
   */
  organizationPath?: string
}

/**
 * ⚠️ `status` IS TEXT AND 'ACTIVE' IS THE ONLY VALUE THAT MEANS ACTIVE.
 *
 * Proven on six tables the app already queries: `customer` and `vendor` through
 * the party gateway, and `legal_entity`, `currency`, `payment_term` and
 * `account` through the four live `LookupField` calls in PartyForm, every one of
 * which passes `activeValue="ACTIVE"`.
 *
 * ⚠️ NOT `status !== 'INACTIVE'`. An unrecognised value — a state some later
 *    migration introduces — must not silently read as active on a screen that
 *    shows an Active/Inactive pill.
 *
 * (MFIN's LEGACY `mfin` schema used `status smallint`, 1/0. That convention does
 * NOT apply here and conflating the two would make every row read as inactive.)
 */
const ACTIVE = 'ACTIVE'
const INACTIVE = 'INACTIVE'
const isActive = (status: string | null) => status === ACTIVE
const statusFor = (active: boolean) => (active ? ACTIVE : INACTIVE)

const TABLES: Readonly<Record<MasterDataKind, MasterTableSpec>> = Object.freeze({
  'legal-entity': {
    table: 'legal_entity',
    tenancy: 'direct',
    idColumn: 'id',
    // ⚠️ `legal_name`, NOT `legal_entity_name`. This table is the one exception
    //    to the <thing>_code / <thing>_name pairing every other table follows,
    //    and it is proven by the live LookupField in PartyForm.tsx.
    codeColumn: 'legal_entity_code',
    nameColumn: 'legal_name',
    descriptionColumn: null,
    /**
     * ⚠️ `country_id` AND `functional_currency_code` ARE SELECTED BECAUSE THEY
     *    ARE NOW WRITTEN. Both are NOT NULL on the live table, both were absent
     *    from this list and from `extra`, and every create was therefore refused
     *    with 23502. Reading them back is what lets the edit form round-trip the
     *    stored values instead of blanking them on the next save.
     *
     * The full live row is wider than this: `parent_legal_entity_id`,
     * `registration_number`, `tax_registration_number`, `incorporation_date` and
     * the four audit columns are all real and all deliberately unread — no
     * descriptor renders them, and the subset rule applies here as everywhere.
     */
    columns: 'id, organization_id, legal_entity_code, legal_name, country_id, ' +
             'functional_currency_code, status',
    searchColumns: ['legal_entity_code', 'legal_name'],
    sortColumns: { code: 'legal_entity_code', name: 'legal_name', status: 'status' },
    extra: {
      // ⚠️ `numeric: true` — `country_id` is a bigint FK to `country(country_id)`.
      //    Sending the picker's string would be a 22P02 on an integer column.
      countryId: { column: 'country_id', numeric: true },
      // char(3) FK to `currency(currency_code)`. Text, sent exactly as chosen.
      functionalCurrencyCode: { column: 'functional_currency_code' },
    },
  },

  location: {
    table: 'organization_location',
    tenancy: 'direct',
    idColumn: 'id',
    /**
     * ⚠️ AUDITED. An earlier revision of this entry marked these two names
     *    INFERRED — the first audit enumerated twelve tables and this was not
     *    one of them, so `location_code` / `location_name` rested only on the
     *    pairing every other table follows. That caution was right for its
     *    evidence and the evidence has arrived: both are confirmed live columns.
     *
     * The full live row is wider than what this screen reads:
     *
     *     id, organization_id, legal_entity_id, parent_location_id,
     *     location_code, location_name, location_type,
     *     country_id, state_id, city_id, address_line1, status, + audit columns
     *
     * ⚠️ THE SELECT BELOW IS A DELIBERATE SUBSET, NOT AN OVERSIGHT. A column is
     *    read only when a descriptor renders it, and `LOCATION_DESCRIPTOR`
     *    declares no extra columns today. Selecting `location_type`, the
     *    geography triple or `parent_location_id` would ship data no screen
     *    shows — and the address block in particular needs a decision (see
     *    mfin-admin-descriptors.ts) rather than a column list.
     */
    codeColumn: 'location_code',
    nameColumn: 'location_name',
    descriptionColumn: null,
    columns: 'id, organization_id, location_code, location_name, status',
    searchColumns: ['location_code', 'location_name'],
    sortColumns: { code: 'location_code', name: 'location_name', status: 'status' },
    extra: {},
  },

  project: {
    table: 'project',
    tenancy: 'direct',
    idColumn: 'id',
    /**
     * ⚠️ AUDITED, as `organization_location` above. `project_code` was already
     *    proven by the two unique constraints on `(organization_id,
     *    project_code)` that `database-design-current.md` records;
     *    `project_name` rested on the pairing and is now confirmed live.
     *
     * The full live row:
     *
     *     id, organization_id, legal_entity_id, customer_id,
     *     project_code, project_name, billing_type_code, payment_term_id,
     *     billing_currency_code, customer_bill_rate, total_hours,
     *     billable_hours, budget_amount, start_date, end_date, status,
     *     + audit columns
     *
     * ⚠️ A DELIBERATE SUBSET, for the same reason. `PROJECT_DESCRIPTOR` declares
     *    no extra columns, so nothing on screen would render the billing or
     *    hours figures — and `customer_bill_rate`, `budget_amount`,
     *    `total_hours` and `billable_hours` are money and effort. Shipping them
     *    to a browser that displays none of them is the kind of quiet widening
     *    the explicit column list exists to prevent.
     */
    codeColumn: 'project_code',
    nameColumn: 'project_name',
    descriptionColumn: null,
    /**
     * ⚠️ `legal_entity_id` IS SELECTED BECAUSE IT IS NOW WRITTEN. It is NOT NULL
     *    on the live table — proven by the live refusal
     *
     *        23502  null value in column "legal_entity_id" of relation "project"
     *
     *    and it was absent from this list and from `extra`, so every create was
     *    refused. Reading it back is what lets the edit form round-trip the
     *    stored entity instead of blanking it on the next save.
     *
     * ⚠️ AND `customer_id`, `payment_term_id` AND `billing_currency_code` JOINED
     *    IT, BECAUSE THE LIVE AUDIT ANSWERED WHAT THE FIRST PASS HAD TO GUESS.
     *
     * `information_schema` reports TEN columns on `project` that are NOT NULL
     * with no default. A 23502 names only the FIRST one in declaration order,
     * so the live error naming `legal_entity_id` said nothing about the other
     * six — and fixing one at a time is how `legal_entity` took five round
     * trips. `supabase/audits/master_data_contract_audit.sql` §1 replaced that
     * loop with one read.
     *
     * ⚠️ `billing_type_code` IS THE ONE THAT IS DELIBERATELY NEITHER READ NOR
     *    WRITTEN. It is NOT NULL with no default and NO legal value is
     *    established anywhere — no CHECK, no enum, no `code_list` row, no
     *    function — so supplying one from here would invent the vocabulary.
     *    A consumer trace found nothing reads it either: the only production
     *    read of this table is `fn_mfin_assert_tenant_fk`, selecting
     *    `organization_id`. It is therefore a reserved field, and
     *    `supabase/migrations/20260918100000_mfin_project_billing_type_nullable.sql`
     *    (PROPOSED, NOT APPLIED) drops that one NOT NULL rather than having
     *    this gateway guess a code. Selecting it back would put an
     *    undefined classification on the wire for a screen that renders none.
     *    See `PROJECT_DESCRIPTOR`, which states the missing contract in full.
     *
     * The money and effort columns stay unread for the same reason as before:
     * no control renders them.
     */
    // ⚠️ + the financial columns (issue #39, MFIN-07). All nullable live; the
    //    239000 CHECKs refuse an end before the start and negative money.
    columns: 'id, organization_id, legal_entity_id, customer_id, project_code, ' +
             'project_name, payment_term_id, billing_currency_code, billing_type_code, ' +
             'customer_bill_rate, budget_amount, start_date, end_date, status, lifecycle_status_code',
    // ⚠️ `lifecycle_status_code` EXISTS ONLY FROM 20260930239100. Apply that
    //    migration before this build reaches users, or every project read is a
    //    PostgREST 400 for an unknown column.
    searchColumns: ['project_code', 'project_name'],
    sortColumns: { code: 'project_code', name: 'project_name', status: 'status' },
    extra: {
      // ⚠️ All uuids and a char(3). NONE takes `numeric: true`, which would
      //    turn a uuid into NaN — `country_id` on the sibling screen genuinely
      //    IS numeric, so the two are one copy-paste apart.
      legalEntityId: { column: 'legal_entity_id' },
      customerId: { column: 'customer_id' },
      paymentTermId: { column: 'payment_term_id' },
      billingCurrencyCode: { column: 'billing_currency_code' },
      // A BILLING_MODEL code-list value (TM, FIXED, …), stored as the code.
      billingTypeCode: { column: 'billing_type_code' },
      // The lifecycle stage, a PROJECT_STATUS code (20260930239100). `status` is
      // derived from it by the server; the screen sends both, consistently.
      lifecycleStatusCode: { column: 'lifecycle_status_code' },
      customerBillRate: { column: 'customer_bill_rate', numeric: true },
      budgetAmount: { column: 'budget_amount', numeric: true },
      startDate: { column: 'start_date' },
      endDate: { column: 'end_date' },
    },
  },

  /**
   * Products & Services (issue #36, MFIN-04). Live table `service_item`.
   *
   * ⚠️ PARENT-OWNED: no `organization_id`; the chart of accounts owns it, and the
   *    239000 policies read the tenant through `chart_of_accounts_id`. The code
   *    is unique per chart (`service_item_chart_code_norm_uq`) and the default
   *    accounts must be active, postable, non-control accounts in the same chart
   *    (`fn_mfin_service_item_guard`).
   */
  'service-item': {
    table: 'service_item',
    tenancy: 'parent',
    organizationPath: 'chart_of_accounts.organization_id',
    idColumn: 'id',
    codeColumn: 'item_code',
    nameColumn: 'item_name',
    descriptionColumn: null,
    columns: 'id, chart_of_accounts_id, item_code, item_name, unit_code, billing_model_code, ' +
             'default_revenue_account_id, default_cogs_account_id, project_required, status, ' +
             'chart_of_accounts!inner(organization_id)',
    searchColumns: ['item_code', 'item_name'],
    sortColumns: { code: 'item_code', name: 'item_name', status: 'status' },
    extra: {
      chartOfAccountsId: { column: 'chart_of_accounts_id' },
      unitCode: { column: 'unit_code' },
      billingModelCode: { column: 'billing_model_code' },
      defaultRevenueAccountId: { column: 'default_revenue_account_id' },
      defaultCogsAccountId: { column: 'default_cogs_account_id' },
      projectRequired: { column: 'project_required' },
    },
  },

  'payment-term': {
    table: 'payment_term',
    tenancy: 'direct',
    idColumn: 'id',
    codeColumn: 'term_code',
    nameColumn: 'term_name',
    // ⚠️ Audited column by column, and there is no description. See the
    //    descriptor's own note.
    descriptionColumn: null,
    columns: 'id, organization_id, term_code, term_name, due_days, discount_days, discount_percent, status',
    searchColumns: ['term_code', 'term_name'],
    sortColumns: { code: 'term_code', name: 'term_name', dueDays: 'due_days', status: 'status' },
    extra: {
      dueDays: { column: 'due_days', numeric: true },
      discountDays: { column: 'discount_days', numeric: true },
      discountPercent: { column: 'discount_percent', numeric: true },
    },
  },

  'tax-regime': {
    table: 'tax_regime',
    tenancy: 'direct',
    idColumn: 'id',
    codeColumn: 'regime_code',
    nameColumn: 'regime_name',
    descriptionColumn: null,
    columns: 'id, organization_id, regime_code, regime_name, regime_type_code, country_id, status',
    searchColumns: ['regime_code', 'regime_name', 'regime_type_code'],
    sortColumns: { code: 'regime_code', name: 'regime_name', status: 'status' },
    extra: {
      regimeTypeCode: { column: 'regime_type_code' },
      countryId: { column: 'country_id', numeric: true },
    },
  },

  'tax-jurisdiction': {
    // ⚠️ PARENT-OWNED. `tax_jurisdiction` has NO `organization_id`; its tenant
    //    comes from `tax_regime_id → tax_regime.organization_id`. A write must
    //    not send an organization — see the header.
    table: 'tax_jurisdiction',
    tenancy: 'parent',
    idColumn: 'id',
    codeColumn: 'jurisdiction_code',
    nameColumn: 'jurisdiction_name',
    descriptionColumn: null,
    columns:
      'id, tax_regime_id, parent_jurisdiction_id, jurisdiction_code, jurisdiction_name, ' +
      'jurisdiction_level_code, country_id, state_id, city_id, status',
    searchColumns: ['jurisdiction_code', 'jurisdiction_name', 'jurisdiction_level_code'],
    sortColumns: { code: 'jurisdiction_code', name: 'jurisdiction_name', status: 'status' },
    extra: {
      taxRegimeId: { column: 'tax_regime_id' },
      parentJurisdictionId: { column: 'parent_jurisdiction_id' },
      jurisdictionLevelCode: { column: 'jurisdiction_level_code' },
      countryId: { column: 'country_id', numeric: true },
      stateId: { column: 'state_id', numeric: true },
      cityId: { column: 'city_id', numeric: true },
    },
  },

  'tax-category': {
    // ⚠️ PARENT-OWNED, same as tax_jurisdiction.
    table: 'tax_category',
    tenancy: 'parent',
    idColumn: 'id',
    codeColumn: 'category_code',
    nameColumn: 'category_name',
    descriptionColumn: null,
    columns: 'id, tax_regime_id, category_code, category_name, recoverable, status',
    searchColumns: ['category_code', 'category_name'],
    sortColumns: { code: 'category_code', name: 'category_name', status: 'status' },
    extra: {
      taxRegimeId: { column: 'tax_regime_id' },
      recoverable: { column: 'recoverable' },
    },
  },

  currency: {
    /**
     * ⚠️ GLOBAL AND READ-ONLY, IN THE DATABASE AND THEREFORE HERE.
     *
     * `currency` has no `organization_id`. The Stage 1 migration gave it a
     * SELECT policy for active app users and REVOKED insert/update/delete from
     * `authenticated` — so a write is refused by the missing grant even before a
     * missing policy could refuse it. The screen hides New and Edit and this
     * gateway throws, which are two independent statements of the same fact and
     * both are wanted: the first is courtesy, the second is correctness.
     *
     * ⚠️ Keyed by `currency_code`. There is no `id` column, so asking for one
     *    would reject the whole query.
     */
    table: 'currency',
    tenancy: 'global',
    idColumn: 'currency_code',
    codeColumn: 'currency_code',
    nameColumn: 'currency_name',
    descriptionColumn: null,
    columns: 'currency_code, currency_name, status',
    searchColumns: ['currency_code', 'currency_name'],
    sortColumns: { code: 'currency_code', name: 'currency_name', status: 'status' },
    extra: {},
    readOnly: true,
  },
})

/** Which interface code each collection's grant is checked against. */
export const MASTER_DATA_INTERFACE: Readonly<Record<MasterDataKind, string>> = Object.freeze({
  'legal-entity': 'MFIN_ADM_ENTITY',
  location: 'MFIN_ADM_LOCATION',
  project: 'MFIN_ADM_PROJECT',
  'payment-term': 'MFIN_ADM_PAYTERM',
  'service-item': 'MFIN_ADM_SERVICE_ITEM',
  'tax-regime': 'MFIN_ADM_TAX_REGIME',
  'tax-jurisdiction': 'MFIN_ADM_TAX_JURIS',
  'tax-category': 'MFIN_ADM_TAX_CAT',
  currency: 'MFIN_ADM_CURRENCY',
})

// ── Errors that say which of the two things went wrong ───────────────────────

/**
 * PostgREST's answer → an error a screen can render honestly.
 *
 * ⚠️ THE THREE OUTCOMES ARE DIFFERENT SENTENCES AND MUST STAY DIFFERENT.
 *
 *   42501  the policy refused this caller. "You do not have access", not "there
 *          are none" — the user is entitled to know they were blocked.
 *   42703  a column this file named does not exist. The ONLY failure mode that
 *          is our bug rather than the user's permissions, and the one PostgREST
 *          reports least helpfully, so it gets a message naming the table and
 *          quoting the column.
 *   42P01  the table itself is missing.
 *
 * Everything else is re-thrown as-is. ⚠️ Nothing here returns an empty page: a
 * failed read that renders as "no records" is the defect this whole product is
 * built to avoid.
 */
function translateError(operation: string, table: string, error: unknown): never {
  logSupabaseError(`mfinMasterData:${operation}:${table}`, error)
  const code = (error as { code?: string } | null)?.code
  const message = (error as { message?: string } | null)?.message ?? ''

  if (code === '42501') {
    /**
     * ⚠️ `tax_rate` GETS ITS OWN SENTENCE, BECAUSE 42501 HAS TWO CAUSES HERE.
     *
     * Every other table refuses a write for one reason: the caller lacks the
     * privilege. `tax_rate` refuses for that reason OR because the category and
     * the jurisdiction resolve to different organizations — the dual-path rule
     * in `fn_mfin_org_of_tax_rate`. Both surface as the same code and the same
     * "violates row-level security policy" text.
     *
     * Telling a user they lack a permission they actually hold sends them to an
     * administrator who will find nothing wrong. Naming both possibilities is
     * the only honest message this layer can produce, since it cannot tell which
     * one applied without reading two tables it may not be able to read.
     */
    if (table === 'tax_rate' && operation !== 'list') {
      throw new Error(
        'The database refused this tax rate. Either the category and the jurisdiction belong to ' +
        'different organizations — a tax rate may not span two, and one with a missing half belongs ' +
        'to none — or you do not hold Tax Rates access in that organization. Nothing was saved.',
      )
    }
    throw new Error(
      `You do not have permission to ${operation === 'list' || operation === 'get' ? 'read' : 'write'} ` +
      `${table}. This is a refusal, not an empty list — ask an administrator for access to this screen.`,
    )
  }
  /**
   * ═══════════════════════════════════════════════════════════════════════════
   * ⚠️ 23502 — A NOT NULL COLUMN THIS SCREEN DOES NOT COLLECT.
   * ═══════════════════════════════════════════════════════════════════════════
   *
   * PostgreSQL names the column, and that name is the entire diagnosis, so it is
   * lifted out of the message rather than left inside a sentence written for a
   * DBA. Three of these have now been met live — `legal_entity.country_id`,
   * `payment_term.created_by`, `fiscal_year.status_code` — and each time the raw
   * string reached the user unchanged.
   *
   * ⚠️ THE FAILURE IS NOT SUPPRESSED AND NOTHING IS INVENTED TO AVOID IT. A
   *    client that filled in a value to make the error go away would be choosing
   *    a value the schema does not establish, which is the mistake this whole
   *    file is written against. It is translated, not handled.
   *
   * ─────────────────────────────────────────────────────────────────────────
   * ⚠️ `status_code` USED TO HAVE ITS OWN SENTENCE HERE. IT IS GONE ON PURPOSE.
   * ─────────────────────────────────────────────────────────────────────────
   *
   * While `fiscal_year.status_code` and `accounting_period.status_code` were
   * `NOT NULL` with no default and no vocabulary, this branch explained that
   * creation was blocked on an undefined lifecycle. Migration
   * `20260917100000_mfin_fiscal_status_code_nullable` made both columns
   * nullable, so that message now describes a contract the database no longer
   * has — and a stale explanation is worse than none, because it sends the
   * reader looking for a constraint that is not there.
   *
   * ⚠️ IF IT EVER FIRES AGAIN, THE ROLLBACK HAS BEEN RUN. The generic branch
   *    below then names `status_code` and the table, which is the right amount
   *    to say: the cause is a schema state, not something the user did, and the
   *    fix is never to make the client send a guess.
   */
  if (code === '23502') {
    const column = /null value in column "([^"]+)"/.exec(message)?.[1] ?? null
    throw new Error(
      column
        ? `The database requires a value for "${column}" on ${table}, and this screen does not ` +
          `collect one. Nothing was saved — this is a gap in the form, not something you did.`
        : `${table} requires a column this screen does not send. Nothing was saved. (${message})`,
    )
  }
  // 23505 / 23514 from the 239000 integrity rules: a duplicate code, a
  // hierarchy loop, an account from another chart. A sentence, not a DBA error.
  const integrity = integrityErrorMessage(error)
  if (integrity) throw new Error(integrity)
  if (code === '42703') {
    throw new MfinSchemaMismatchError(table, message)
  }
  if (code === '42P01') {
    throw new MfinSchemaMismatchError(table, `the table does not exist in this schema (${message})`)
  }
  throw error
}

// ── Query plumbing, shared by every list on this gateway ─────────────────────

const DEFAULT_PAGE_SIZE = 25
const from = (table: string) => dbFrom(table)

/**
 * ⚠️ Commas, parentheses and stars are `or()` GRAMMAR to PostgREST, so a search
 *    for "Smith, J (Ltd)" parses as filter structure rather than as text.
 *    Stripped rather than escaped — PostgREST offers no escape for them here.
 */
function safeSearch(search: string | undefined): string | null {
  // Collapsed like stored names (239000), so "acme   corp" finds "Acme Corp".
  const trimmed = normalizeSearch(search)
  if (!trimmed) return null
  const safe = normalizeSearch(trimmed.replace(/[(),*]/g, ' '))
  return safe || null
}

interface ListOptions<TRow, TOut> {
  operation: string
  table: string
  columns: string
  map: (row: TRow) => TOut
  query: MfinListQuery
  searchColumns: string[]
  sortColumn: string
  ascending: boolean
  /** Restrict to one parent's children — the master/detail reads. */
  parent?: { column: string; value: string }
  /**
   * Extra equality filters — the ACTIVE organization, mainly. RLS admits every
   * organization the user holds the privilege in, so a user in two tenants saw
   * both tenants' rows mixed in one list (issues #35–#46, cross-cutting rule).
   */
  filters?: Record<string, string | number>
  /** Secondary ordering, so a list with a repeated sort key is still stable. */
  thenBy?: string
}

/**
 * One list query, applied SERVER-SIDE.
 *
 * ⚠️ Search, status, sort and paging all run in the database. Fetching every row
 *    and filtering in the browser would make `total` count the page rather than
 *    the collection, and would ship every row to every user's machine on a
 *    screen whose entire point is that the server decides what they may see.
 *
 * ⚠️ `count: 'exact'` is what makes `total` honest. "25 of 25" for a tenant with
 *    900 projects is not a rounding error, it is a false statement.
 */
async function listRows<TRow, TOut>(options: ListOptions<TRow, TOut>): Promise<MfinPage<TOut>> {
  const { query } = options
  const page = Math.max(1, query.page ?? 1)
  const pageSize = Math.max(1, query.pageSize ?? DEFAULT_PAGE_SIZE)
  const offset = (page - 1) * pageSize

  let request = from(options.table).select(options.columns, { count: 'exact' })

  if (options.parent) request = request.eq(options.parent.column, options.parent.value)
  for (const [column, value] of Object.entries(options.filters ?? {})) request = request.eq(column, value)

  const search = safeSearch(query.search)
  if (search && options.searchColumns.length > 0) {
    request = request.or(options.searchColumns.map((column) => `${column}.ilike.%${search}%`).join(','))
  }

  if (query.status === 'active') request = request.eq('status', ACTIVE)
  else if (query.status === 'inactive') request = request.neq('status', ACTIVE)

  request = request.order(options.sortColumn, { ascending: options.ascending })
  if (options.thenBy && options.thenBy !== options.sortColumn) {
    request = request.order(options.thenBy, { ascending: true })
  }

  const { data, error, count } = await request.range(offset, offset + pageSize - 1)
  if (error) translateError(options.operation, options.table, error)

  return {
    rows: ((data ?? []) as TRow[]).map(options.map),
    total: count ?? 0,
    page,
    pageSize,
    // ⚠️ `notConnected` deliberately ABSENT. These rows came from a real table,
    //    so an empty result here genuinely means the collection is empty — which
    //    is a different sentence from "we cannot know", and the screens phrase
    //    them differently.
  }
}

// ── Flat master data ─────────────────────────────────────────────────────────

type Row = Record<string, unknown>

const text = (value: unknown): string => (value === null || value === undefined ? '' : String(value))
const nullableText = (value: unknown): string | null =>
  value === null || value === undefined ? null : String(value)
const nullableNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : null
}

function toMasterData(spec: MasterTableSpec, row: Row): MasterDataRecord {
  const extra: MasterDataRecord['extra'] = {}
  for (const [key, column] of Object.entries(spec.extra)) {
    const value = row[column.column]
    if (value === null || value === undefined) { extra[key] = null; continue }
    if (typeof value === 'boolean') { extra[key] = value; continue }
    extra[key] = column.numeric ? nullableNumber(value) : String(value)
  }
  return {
    id: text(row[spec.idColumn]),
    code: text(row[spec.codeColumn]),
    name: text(row[spec.nameColumn]),
    description: spec.descriptionColumn ? nullableText(row[spec.descriptionColumn]) : null,
    active: isActive(nullableText(row.status)),
    extra,
  }
}

/**
 * The form's input → the row the table actually has.
 *
 * ⚠️ `organization_id` is supplied for a 'direct' table and OMITTED for a
 *    'parent' one. Sending it to `tax_category` would be a 42703 on a column
 *    that does not exist, and the RLS policy for those tables reads the tenant
 *    through the foreign key anyway — see the header.
 *
 * ⚠️ An empty code is DROPPED rather than sent as ''. The server derives a code
 *    from the name when one is not supplied (the same convention the party
 *    screens use), and an explicit empty string would defeat that by storing a
 *    blank natural key.
 */
function toRow(
  spec: MasterTableSpec,
  input: MasterDataInput,
  organizationId: number | null,
): Row {
  const row: Row = {
    // Canonical form (trim + collapse), the form the 239000 triggers store.
    [spec.nameColumn]: normalizeRequiredName(input.name),
    status: statusFor(input.active),
  }

  const code = input.code.trim()
  if (code) row[spec.codeColumn] = code

  if (spec.descriptionColumn) row[spec.descriptionColumn] = input.description

  if (spec.tenancy === 'direct') {
    if (organizationId == null) {
      throw new Error(
        'No single organization is resolved for this session, so there is nowhere to file this record. ' +
        'Ask an administrator which organization you should be working in.',
      )
    }
    row.organization_id = organizationId
  }

  for (const [key, column] of Object.entries(spec.extra)) {
    // ⚠️ `in` rather than a truthiness test: `false` and `0` are values the user
    //    chose, and skipping them would silently drop a "Recoverable: No".
    if (!(key in input.extra)) continue
    const value = input.extra[key]
    if (value === null || value === '') { row[column.column] = null; continue }
    row[column.column] = column.numeric ? Number(value) : value
  }

  return row
}

function assertWritable(spec: MasterTableSpec, operation: string): void {
  if (spec.readOnly) {
    // ⚠️ Thrown, never resolved. The database would refuse this too — the grant
    //    was revoked — but a message the form can show beats a PostgREST 42501,
    //    and a write that resolves without storing anything is the single worst
    //    failure mode available to a finance screen.
    throw new MfinReadOnlyError(spec.table, operation)
  }
}

// ── Hierarchies, each mapped from its own live columns ───────────────────────

const CHART_OF_ACCOUNTS_COLUMNS =
  'id, organization_id, legal_entity_id, coa_code, coa_name, status'

// ⚠️ THE NINE SEMANTIC COLUMNS ARE SELECTED EXPLICITLY, and they exist:
//    `20260923100000_mfin_oob_foundation.sql` adds them NOT NULL, and the DB-3
//    provisioning run wrote 62 accounts carrying per-account values for them,
//    which it could not have done otherwise. A database that predates that
//    migration returns the row without these keys, and `toAccount` maps a
//    missing key to null -- "not recorded" -- rather than to false.
const ACCOUNT_COLUMNS =
  'id, chart_of_accounts_id, parent_account_id, account_code, account_name, ' +
  'account_type_code, normal_balance_code, allow_posting, allow_manual_posting, ' +
  'control_account, customer_required, vendor_required, project_required, ' +
  'department_required, resource_required, tax_code_required, ' +
  'reconciliation_required, status'

const FISCAL_CALENDAR_COLUMNS =
  'id, organization_id, legal_entity_id, calendar_code, calendar_name, ' +
  'year_start_month, year_start_day, status'

const FISCAL_YEAR_COLUMNS =
  'id, fiscal_calendar_id, fiscal_year_name, start_date, end_date, status_code, ' +
  'opened_at, closed_at, status'

const ACCOUNTING_PERIOD_COLUMNS =
  'id, fiscal_year_id, period_number, period_name, start_date, end_date, status_code, ' +
  'opened_at, closed_at, status'

const ACCOUNTING_BOOK_COLUMNS =
  'id, organization_id, legal_entity_id, book_code, book_name, book_type, ' +
  'functional_currency_code, fiscal_calendar_id, status'

// ⚠️ NO `organization_id`. `code_list` is a GLOBAL definition table and has no
//    such column; asking for one rejects the whole query.
const CODE_LIST_COLUMNS = 'id, list_code, list_name, status'

const CODE_VALUE_COLUMNS =
  'id, code_list_id, organization_id, value_code, value_label, display_order, status'

const TAX_RATE_COLUMNS =
  'id, tax_category_id, tax_jurisdiction_id, rate_percent, effective_from, effective_to, status'

const DOCUMENT_SEQUENCE_COLUMNS =
  'id, organization_id, legal_entity_id, document_type_code, fiscal_year_id, ' +
  'prefix, suffix, next_number, padding_length, reset_frequency, status'

function toChartOfAccounts(row: Row): ChartOfAccountsRecord {
  return {
    id: text(row.id),
    organizationId: Number(row.organization_id),
    legalEntityId: nullableText(row.legal_entity_id),
    coaCode: text(row.coa_code),
    coaName: text(row.coa_name),
    active: isActive(nullableText(row.status)),
  }
}

function toAccount(row: Row): AccountRecord {
  return {
    id: text(row.id),
    chartOfAccountsId: text(row.chart_of_accounts_id),
    parentAccountId: nullableText(row.parent_account_id),
    accountCode: text(row.account_code),
    accountName: text(row.account_name),
    accountTypeCode: nullableText(row.account_type_code),
    normalBalanceCode: nullableText(row.normal_balance_code),
    // ⚠️ `?? null`, not `Boolean(...)`. A null `allow_posting` is "not recorded",
    //    which is a third answer the screen renders distinctly — the same
    //    discipline as `is_1099` on the vendor screen.
    allowPosting: flagOrNull(row.allow_posting),
    allowManualPosting: flagOrNull(row.allow_manual_posting),
    controlAccount: flagOrNull(row.control_account),
    customerRequired: flagOrNull(row.customer_required),
    vendorRequired: flagOrNull(row.vendor_required),
    projectRequired: flagOrNull(row.project_required),
    departmentRequired: flagOrNull(row.department_required),
    resourceRequired: flagOrNull(row.resource_required),
    taxCodeRequired: flagOrNull(row.tax_code_required),
    reconciliationRequired: flagOrNull(row.reconciliation_required),
    active: isActive(nullableText(row.status)),
  }
}

/**
 * A boolean column, or null when the row did not carry one.
 *
 * ⚠️ `typeof === 'boolean'`, never `Boolean(value)`. The coercion turns both
 *    null and undefined into false, which would report "this account forbids
 *    manual posting" about a database that has never been asked the question.
 */
function flagOrNull(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null
}

function toFiscalCalendar(row: Row): FiscalCalendarRecord {
  return {
    id: text(row.id),
    organizationId: Number(row.organization_id),
    legalEntityId: nullableText(row.legal_entity_id),
    calendarCode: text(row.calendar_code),
    calendarName: text(row.calendar_name),
    yearStartMonth: nullableNumber(row.year_start_month),
    yearStartDay: nullableNumber(row.year_start_day),
    active: isActive(nullableText(row.status)),
  }
}

function toFiscalYear(row: Row): FiscalYearRecord {
  return {
    id: text(row.id),
    fiscalCalendarId: text(row.fiscal_calendar_id),
    fiscalYearName: text(row.fiscal_year_name),
    startDate: nullableText(row.start_date),
    endDate: nullableText(row.end_date),
    // ⚠️ `status_code` and `status` are DIFFERENT COLUMNS and both are carried.
    //    `status` is the row's active flag; `status_code` is the OPEN/CLOSED
    //    accounting state, uninterpreted — whether a closed year may be reopened
    //    is period-close workflow that no column proves.
    statusCode: nullableText(row.status_code),
    openedAt: nullableText(row.opened_at),
    closedAt: nullableText(row.closed_at),
    active: isActive(nullableText(row.status)),
  }
}

function toAccountingPeriod(row: Row): AccountingPeriodRecord {
  return {
    id: text(row.id),
    fiscalYearId: text(row.fiscal_year_id),
    periodNumber: nullableNumber(row.period_number),
    periodName: text(row.period_name),
    startDate: nullableText(row.start_date),
    endDate: nullableText(row.end_date),
    statusCode: nullableText(row.status_code),
    openedAt: nullableText(row.opened_at),
    closedAt: nullableText(row.closed_at),
    active: isActive(nullableText(row.status)),
  }
}

function toAccountingBook(row: Row): AccountingBookRecord {
  return {
    id: text(row.id),
    organizationId: Number(row.organization_id),
    legalEntityId: nullableText(row.legal_entity_id),
    bookCode: text(row.book_code),
    bookName: text(row.book_name),
    // `chk_mfin_accounting_book_type` (confirmed applied 2026-10-31) now enforces exactly these
    // two values in production — see mfin-contracts.ts's MfinBookType.
    bookType: nullableText(row.book_type) as MfinBookType | null,
    functionalCurrencyCode: nullableText(row.functional_currency_code),
    fiscalCalendarId: nullableText(row.fiscal_calendar_id),
    active: isActive(nullableText(row.status)),
  }
}

function toCodeList(row: Row): CodeListRecord {
  return {
    id: text(row.id),
    listCode: text(row.list_code),
    listName: text(row.list_name),
    active: isActive(nullableText(row.status)),
  }
}

function toCodeValue(row: Row): CodeValueRecord {
  return {
    id: text(row.id),
    codeListId: text(row.code_list_id),
    organizationId: Number(row.organization_id),
    valueCode: text(row.value_code),
    valueLabel: text(row.value_label),
    displayOrder: nullableNumber(row.display_order),
    active: isActive(nullableText(row.status)),
  }
}

function toTaxRate(row: Row): TaxRateRecord {
  return {
    id: text(row.id),
    taxCategoryId: nullableText(row.tax_category_id),
    taxJurisdictionId: nullableText(row.tax_jurisdiction_id),
    ratePercent: nullableNumber(row.rate_percent),
    effectiveFrom: nullableText(row.effective_from),
    // ⚠️ null means STILL IN FORCE, not missing. The screen renders it as an
    //    open end rather than as a blank.
    effectiveTo: nullableText(row.effective_to),
    active: isActive(nullableText(row.status)),
  }
}

function toDocumentSequence(row: Row): DocumentSequenceRecord {
  return {
    id: text(row.id),
    organizationId: Number(row.organization_id),
    legalEntityId: nullableText(row.legal_entity_id),
    documentTypeCode: text(row.document_type_code),
    fiscalYearId: nullableText(row.fiscal_year_id),
    prefix: nullableText(row.prefix),
    suffix: nullableText(row.suffix),
    nextNumber: nullableNumber(row.next_number),
    paddingLength: nullableNumber(row.padding_length),
    resetFrequency: nullableText(row.reset_frequency),
    active: isActive(nullableText(row.status)),
  }
}

// ── Writing the structured collections ───────────────────────────────────────

/**
 * ⚠️ THE ROW BUILDERS NAME COLUMNS A SECOND TIME, AND THAT IS ACCEPTED ON PURPOSE.
 *
 * The select lists above are what a screen READS; these are what it WRITES, and
 * the two are not the same set — a read includes server-owned columns
 * (`opened_at`, `status_code`) that a write must never touch. Deriving one from
 * the other would mean a single list that is wrong for both jobs, and the
 * columns this product must not write are exactly the ones it most needs to
 * display. So they are stated separately and each says what it is for.
 */

/** Null for an empty string; the stored value otherwise. */
const orNull = (value: string | null): string | null => {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

/**
 * ⚠️ CALL THIS INSIDE AN `async` BODY, NEVER WHILE BUILDING AN ARGUMENT.
 *
 * It throws, and a throw raised while evaluating the arguments to a
 * promise-returning expression escapes SYNCHRONOUSLY — the caller gets an
 * exception instead of a rejected promise. Every method on this gateway is
 * declared as returning `Promise<{id}>`, so a synchronous throw breaks
 * `.catch()` and `await`-in-Promise.all callers even though a plain
 * `try { await … }` happens to catch it. The direct-tenancy writes below are
 * therefore `async` methods rather than arrow expressions; a test caught this.
 */
function requireOrganization(organizationId: number | null): number {
  if (organizationId == null) {
    throw new Error(
      'No single organization is resolved for this session, so there is nowhere to file this record. ' +
      'Ask an administrator which organization you should be working in.',
    )
  }
  return organizationId
}

/**
 * The signed-in Supabase auth UUID, for `created_by` / `updated_by`.
 *
 * ⚠️ THE SAME MECHANISM `party.service.ts` HAS ALWAYS USED — `supabase.auth
 *    .getUser()`, refusing when there is no session — rather than a second
 *    convention. These columns are `uuid`, and the id that belongs in them is
 *    `auth.users.id` -- there is no other user id. Stamping anything else
 *    is a 22P02 at best and a foreign key pointing at a different person at
 *    worst.
 *
 * ⚠️ It is NOT read from a form, a prop or a context. A user-supplied "who did
 *    this" is not an audit trail.
 */
async function auditActor(): Promise<string> {
  const { data } = await supabase.auth.getUser()
  if (!data.user) throw new Error('Authentication is required.')
  return data.user.id
}

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * ⚠️ AUDIT STAMPING IS ON BY DEFAULT, AND THE DEFAULT IS THE WHOLE FIX.
 * ═════════════════════════════════════════════════════════════════════════════
 *
 * It started off, with `legal_entity` opted IN one table at a time. Payment
 * Terms then failed live with the identical error:
 *
 *     23502  null value in column "created_by" of relation "payment_term"
 *            violates not-null constraint
 *
 * Two tables proven the same way is not two special cases — it is a convention
 * with an opt-in shaped backwards. `database-design-current.md`, read live from
 * `pg_catalog`, records `created_at/by` + `updated_at/by` as the audit columns
 * of the MFIN schema this one is a port of; `legal_entity` and `payment_term`
 * are proven by their own 23502s, and `customer` / `vendor` by the fact that
 * `party.service.ts` has always stamped them and those writes work. Four tables
 * for, none against.
 *
 * So the default is ON for every table this gateway writes, and the opt-out is
 * the single list below. Opting in per table meant discovering the same defect
 * seventeen times, once per screen, in production.
 *
 * ── The two failure modes, and why this direction is the safer one ───────────
 *
 *   default OFF, table HAS the columns  →  23502, names the column, INSERT LOST
 *   default ON,  table LACKS them       →  42703 → MfinSchemaMismatchError,
 *                                          names the column, INSERT LOST
 *
 * Both are loud and both name the column, so neither corrupts anything. The
 * difference is the base rate: on the evidence, "has them" is the rule and
 * "lacks them" is the exception nobody has found yet.
 */
const TABLES_WITHOUT_AUDIT_COLUMNS: ReadonlySet<string> = new Set<string>(Object.freeze([
  // ⚠️ EMPTY, AND IT IS NOW LIVE-AUDIT-BACKED RATHER THAN INFERRED.
  //
  //    The reasoning above was a convention plus four proven tables. It has
  //    since been MEASURED: `supabase/audits/master_data_contract_audit.sql`
  //    §2 was run against the live database and reports `created_by` AND
  //    `updated_by` present on EVERY audited Administration table. Not one
  //    lacks them.
  //
  //    So this set stays empty, and adding an entry now requires contradicting
  //    a live read rather than merely supplying one. A 42703 naming the column
  //    is still what would send you here — but on this evidence, a 42703 is far
  //    more likely to mean the table name is wrong than that the column is
  //    missing.
]))

/** Does this table carry `created_by` / `updated_by`? True unless proven otherwise. */
export function stampsAuditColumns(table: string): boolean {
  return !TABLES_WITHOUT_AUDIT_COLUMNS.has(table)
}

/** Exported so a test can assert the exclusion list is the only lever. */
export const MASTER_DATA_TABLES_WITHOUT_AUDIT_COLUMNS = TABLES_WITHOUT_AUDIT_COLUMNS

async function insertRow(table: string, idColumn: string, row: Row): Promise<{ id: string }> {
  // ⚠️ Resolved ONCE. `created_by` and `updated_by` are the same person on an
  //    insert, and two `getUser()` calls would be two round trips for one fact.
  const actor = stampsAuditColumns(table) ? await auditActor() : null
  const payload = actor ? { ...row, created_by: actor, updated_by: actor } : row
  const { data, error } = await from(table).insert(payload).select(idColumn).single()
  if (error) translateError('create', table, error)
  return { id: text((data as unknown as Row)[idColumn]) }
}

async function updateRowById(table: string, idColumn: string, id: string, row: Row): Promise<{ id: string }> {
  // ⚠️ `updated_by` ONLY, NEVER `created_by`. Rewriting it on an edit would
  //    erase who actually created the row — the same rule `saveParty` follows,
  //    and the reason this helper builds the payload rather than the callers.
  const payload = stampsAuditColumns(table) ? { ...row, updated_by: await auditActor() } : row
  const { data, error } = await from(table).update(payload).eq(idColumn, id).select(idColumn).single()
  if (error) translateError('update', table, error)
  return { id: text((data as unknown as Row)[idColumn]) }
}

/**
 * The audited insert/update, for the few writes that live beside this gateway
 * rather than in it (legal-entity currencies, issue #41). One stamping path —
 * see the note on `insertRow`.
 */
export const auditedWrite = Object.freeze({ insert: insertRow, update: updateRowById })

// ── The gateway ──────────────────────────────────────────────────────────────

export interface MfinMasterDataGateway {
  listMasterData(kind: MasterDataKind, query: MfinListQuery): Promise<MfinPage<MasterDataRecord>>
  getMasterDataRecord(kind: MasterDataKind, id: string): Promise<MasterDataRecord | null>
  createMasterDataRecord(kind: MasterDataKind, input: MasterDataInput): Promise<{ id: string }>
  updateMasterDataRecord(kind: MasterDataKind, id: string, input: MasterDataInput): Promise<{ id: string }>

  listChartsOfAccounts(query: MfinListQuery): Promise<MfinPage<ChartOfAccountsRecord>>
  listAccounts(chartOfAccountsId: string, query: MfinListQuery): Promise<MfinPage<AccountRecord>>

  listFiscalCalendars(query: MfinListQuery): Promise<MfinPage<FiscalCalendarRecord>>
  listFiscalYears(fiscalCalendarId: string, query: MfinListQuery): Promise<MfinPage<FiscalYearRecord>>
  listAccountingPeriods(fiscalYearId: string, query: MfinListQuery): Promise<MfinPage<AccountingPeriodRecord>>

  listCodeLists(query: MfinListQuery): Promise<MfinPage<CodeListRecord>>
  listCodeValues(codeListId: string, query: MfinListQuery): Promise<MfinPage<CodeValueRecord>>

  listTaxRates(query: MfinListQuery): Promise<MfinPage<TaxRateRecord>>
  listAccountingBooks(query: MfinListQuery): Promise<MfinPage<AccountingBookRecord>>
  listDocumentSequences(query: MfinListQuery): Promise<MfinPage<DocumentSequenceRecord>>

  createCodeValue(input: CodeValueInput): Promise<{ id: string }>
  updateCodeValue(id: string, input: CodeValueInput): Promise<{ id: string }>
  createAccountingBook(input: AccountingBookInput): Promise<{ id: string }>
  updateAccountingBook(id: string, input: AccountingBookInput): Promise<{ id: string }>
  createChartOfAccounts(input: ChartOfAccountsInput): Promise<{ id: string }>
  updateChartOfAccounts(id: string, input: ChartOfAccountsInput): Promise<{ id: string }>
  createAccount(input: AccountInput): Promise<{ id: string }>
  updateAccount(id: string, input: AccountInput): Promise<{ id: string }>
  createFiscalCalendar(input: FiscalCalendarInput): Promise<{ id: string }>
  updateFiscalCalendar(id: string, input: FiscalCalendarInput): Promise<{ id: string }>
  createFiscalYear(input: FiscalYearInput): Promise<{ id: string }>
  updateFiscalYear(id: string, input: FiscalYearInput): Promise<{ id: string }>
  createAccountingPeriod(input: AccountingPeriodInput): Promise<{ id: string }>
  updateAccountingPeriod(id: string, input: AccountingPeriodInput): Promise<{ id: string }>
  createTaxRate(input: TaxRateInput): Promise<{ id: string }>
  updateTaxRate(id: string, input: TaxRateInput): Promise<{ id: string }>
  createDocumentSequence(input: DocumentSequenceInput): Promise<{ id: string }>
  updateDocumentSequence(id: string, input: DocumentSequenceInput): Promise<{ id: string }>
}

/**
 * Builds the gateway for one authenticated session.
 *
 * `organizationId` is a PARAMETER, read by the caller from `useAuth()`, precisely
 * so that nothing in this file can hardcode a tenant. Null when auth is still
 * resolving or when the user is granted in several organizations and nobody has
 * asked them which — in which case a write refuses with a sentence rather than
 * filing a record into a tenant nobody chose.
 */
export function createMfinMasterDataGateway(organizationId: number | null): MfinMasterDataGateway {
  function specFor(kind: MasterDataKind): MasterTableSpec {
    const spec = TABLES[kind]
    if (!spec) throw new Error(`No live table is declared for the "${kind}" collection.`)
    return spec
  }

  return {
    listMasterData(kind, query) {
      const spec = specFor(kind)
      return listRows<Row, MasterDataRecord>({
        operation: 'list',
        table: spec.table,
        columns: spec.columns,
        map: (row) => toMasterData(spec, row),
        query,
        searchColumns: spec.searchColumns,
        sortColumn: spec.sortColumns[query.sortKey ?? ''] ?? spec.nameColumn,
        ascending: query.sortDir !== 'desc',
        thenBy: spec.codeColumn,
        // ⚠️ The ACTIVE organization only. A parent-owned table has no column
        //    to filter on; it declares the path to its owner instead.
        filters: organizationId == null ? undefined
          : spec.tenancy === 'direct' ? { organization_id: organizationId }
          : spec.organizationPath ? { [spec.organizationPath]: organizationId }
          : undefined,
      })
    },

    async getMasterDataRecord(kind, id) {
      const spec = specFor(kind)
      const { data, error } = await from(spec.table)
        .select(spec.columns).eq(spec.idColumn, id).maybeSingle()
      if (error) translateError('get', spec.table, error)
      return data ? toMasterData(spec, data as unknown as Row) : null
    },

    /**
     * ⚠️ ROUTED THROUGH `insertRow` RATHER THAN ISSUING ITS OWN `.insert()`.
     *
     * It used to build the statement inline, which is why the audit stamping
     * added to `insertRow` did not reach the eight flat collections — the
     * shared write helper existed and this method went around it. One insert
     * path, so there is one place the audit columns are decided.
     */
    async createMasterDataRecord(kind, input) {
      const spec = specFor(kind)
      assertWritable(spec, 'Creating')
      return insertRow(spec.table, spec.idColumn, toRow(spec, input, organizationId))
    },

    async updateMasterDataRecord(kind, id, input) {
      const spec = specFor(kind)
      assertWritable(spec, 'Updating')
      // ⚠️ The code is NOT sent on update. It is the natural key other records
      //    reference and the form renders it read-only when editing; including
      //    it here would let a stale form value rewrite a key something else
      //    points at.
      const row = toRow(spec, input, organizationId)
      delete row[spec.codeColumn]
      return updateRowById(spec.table, spec.idColumn, id, row)
    },

    // ── Chart of Accounts: the chart, then the accounts in it ───────────────
    listChartsOfAccounts: (query) => listRows<Row, ChartOfAccountsRecord>({
      operation: 'list', table: 'chart_of_accounts', columns: CHART_OF_ACCOUNTS_COLUMNS,
      map: toChartOfAccounts, query,
      searchColumns: ['coa_code', 'coa_name'],
      sortColumn: ({ code: 'coa_code', name: 'coa_name', status: 'status' } as Record<string, string>)[query.sortKey ?? ''] ?? 'coa_code',
      ascending: query.sortDir !== 'desc',
    }),

    listAccounts: (chartOfAccountsId, query) => listRows<Row, AccountRecord>({
      operation: 'list', table: 'account', columns: ACCOUNT_COLUMNS,
      map: toAccount, query,
      parent: { column: 'chart_of_accounts_id', value: chartOfAccountsId },
      searchColumns: ['account_code', 'account_name', 'account_type_code'],
      sortColumn: ({
        code: 'account_code', name: 'account_name', type: 'account_type_code', status: 'status',
      } as Record<string, string>)[query.sortKey ?? ''] ?? 'account_code',
      ascending: query.sortDir !== 'desc',
    }),

    // ── fiscal_calendar → fiscal_year → accounting_period ───────────────────
    listFiscalCalendars: (query) => listRows<Row, FiscalCalendarRecord>({
      operation: 'list', table: 'fiscal_calendar', columns: FISCAL_CALENDAR_COLUMNS,
      map: toFiscalCalendar, query,
      searchColumns: ['calendar_code', 'calendar_name'],
      sortColumn: ({ code: 'calendar_code', name: 'calendar_name', status: 'status' } as Record<string, string>)[query.sortKey ?? ''] ?? 'calendar_code',
      ascending: query.sortDir !== 'desc',
    }),

    listFiscalYears: (fiscalCalendarId, query) => listRows<Row, FiscalYearRecord>({
      operation: 'list', table: 'fiscal_year', columns: FISCAL_YEAR_COLUMNS,
      map: toFiscalYear, query,
      parent: { column: 'fiscal_calendar_id', value: fiscalCalendarId },
      searchColumns: ['fiscal_year_name'],
      sortColumn: ({
        name: 'fiscal_year_name', startDate: 'start_date', endDate: 'end_date', status: 'status',
      } as Record<string, string>)[query.sortKey ?? ''] ?? 'start_date',
      ascending: query.sortDir !== 'desc',
    }),

    listAccountingPeriods: (fiscalYearId, query) => listRows<Row, AccountingPeriodRecord>({
      operation: 'list', table: 'accounting_period', columns: ACCOUNTING_PERIOD_COLUMNS,
      map: toAccountingPeriod, query,
      parent: { column: 'fiscal_year_id', value: fiscalYearId },
      searchColumns: ['period_name'],
      // ⚠️ Default sort is `period_number`, not the name. A fiscal year's periods
      //    have an order that is theirs, and sorting "April, August, December…"
      //    alphabetically would present the year scrambled.
      sortColumn: ({
        periodNumber: 'period_number', name: 'period_name', startDate: 'start_date', status: 'status',
      } as Record<string, string>)[query.sortKey ?? ''] ?? 'period_number',
      ascending: query.sortDir !== 'desc',
    }),

    // ── code_list (global) → code_value (tenant) ────────────────────────────
    listCodeLists: (query) => listRows<Row, CodeListRecord>({
      operation: 'list', table: 'code_list', columns: CODE_LIST_COLUMNS,
      map: toCodeList, query,
      searchColumns: ['list_code', 'list_name'],
      sortColumn: ({ listCode: 'list_code', listName: 'list_name', status: 'status' } as Record<string, string>)[query.sortKey ?? ''] ?? 'list_code',
      ascending: query.sortDir !== 'desc',
    }),

    listCodeValues: (codeListId, query) => listRows<Row, CodeValueRecord>({
      operation: 'list', table: 'code_value', columns: CODE_VALUE_COLUMNS,
      map: toCodeValue, query,
      parent: { column: 'code_list_id', value: codeListId },
      // code_value is per organization; RLS alone admits every one the user holds.
      filters: organizationId == null ? undefined : { organization_id: organizationId },
      searchColumns: ['value_code', 'value_label'],
      // ⚠️ `display_order` IS the order the values are offered in, so it is the
      //    default sort. Sorting by code would silently reorder somebody's
      //    dropdown.
      sortColumn: ({
        displayOrder: 'display_order', valueCode: 'value_code', valueLabel: 'value_label', status: 'status',
      } as Record<string, string>)[query.sortKey ?? ''] ?? 'display_order',
      ascending: query.sortDir !== 'desc',
      thenBy: 'value_code',
    }),

    listTaxRates: (query) => listRows<Row, TaxRateRecord>({
      operation: 'list', table: 'tax_rate', columns: TAX_RATE_COLUMNS,
      map: toTaxRate, query,
      // ⚠️ NO search columns. `tax_rate` carries no code and no name — there is
      //    no text on the row to match, and an `ilike` against a numeric or a
      //    date column would reject the whole query.
      searchColumns: [],
      sortColumn: ({
        ratePercent: 'rate_percent', effectiveFrom: 'effective_from', effectiveTo: 'effective_to', status: 'status',
      } as Record<string, string>)[query.sortKey ?? ''] ?? 'effective_from',
      ascending: query.sortDir !== 'desc',
    }),

    listAccountingBooks: (query) => listRows<Row, AccountingBookRecord>({
      operation: 'list', table: 'accounting_book', columns: ACCOUNTING_BOOK_COLUMNS,
      map: toAccountingBook, query,
      searchColumns: ['book_code', 'book_name', 'book_type'],
      sortColumn: ({
        bookCode: 'book_code', bookName: 'book_name', bookType: 'book_type', status: 'status',
      } as Record<string, string>)[query.sortKey ?? ''] ?? 'book_code',
      ascending: query.sortDir !== 'desc',
    }),

    listDocumentSequences: (query) => listRows<Row, DocumentSequenceRecord>({
      operation: 'list', table: 'document_sequence', columns: DOCUMENT_SEQUENCE_COLUMNS,
      map: toDocumentSequence, query,
      searchColumns: ['document_type_code', 'prefix', 'suffix'],
      sortColumn: ({
        documentTypeCode: 'document_type_code', nextNumber: 'next_number', status: 'status',
      } as Record<string, string>)[query.sortKey ?? ''] ?? 'document_type_code',
      ascending: query.sortDir !== 'desc',
    }),

    // ── code_value: DIRECT (it carries its own organization_id) ─────────────
    //
    // ⚠️ `code_list_id` is the parent, but it is NOT where the tenant comes from.
    //    The list is global and shared, so scoping values through it would show
    //    every tenant's values to every other tenant. The organization comes from
    //    the session, as it does for any direct table.
    async createCodeValue(input) {
      return insertRow('code_value', 'id', codeValueRow(input, requireOrganization(organizationId)))
    },
    async updateCodeValue(id, input) {
      return updateRowById('code_value', 'id', id, codeValueRow(input, requireOrganization(organizationId)))
    },

    // ── accounting_book: DIRECT ─────────────────────────────────────────────
    async createAccountingBook(input) {
      return insertRow('accounting_book', 'id', accountingBookRow(input, requireOrganization(organizationId)))
    },
    async updateAccountingBook(id, input) {
      return updateRowById('accounting_book', 'id', id, accountingBookRow(input, requireOrganization(organizationId)))
    },

    // ── chart_of_accounts: DIRECT · account: PARENT-OWNED ───────────────────
    //
    // ⚠️ The pair that makes the distinction concrete. The chart carries
    //    `organization_id`; the account does NOT, and sending one would be a
    //    42703 on a column that was never there. An account's tenant is the
    //    chart's, resolved by the policy through `chart_of_accounts_id`.
    async createChartOfAccounts(input) {
      return insertRow('chart_of_accounts', 'id', chartOfAccountsRow(input, requireOrganization(organizationId)))
    },
    async updateChartOfAccounts(id, input) {
      return updateRowById('chart_of_accounts', 'id', id, chartOfAccountsRow(input, requireOrganization(organizationId)))
    },
    createAccount: (input) => insertRow('account', 'id', accountRow(input)),
    updateAccount: (id, input) => updateRowById('account', 'id', id, accountRow(input)),

    // ── fiscal_calendar: DIRECT · year and period: PARENT-OWNED ─────────────
    async createFiscalCalendar(input) {
      return insertRow('fiscal_calendar', 'id', fiscalCalendarRow(input, requireOrganization(organizationId)))
    },
    async updateFiscalCalendar(id, input) {
      return updateRowById('fiscal_calendar', 'id', id, fiscalCalendarRow(input, requireOrganization(organizationId)))
    },
    createFiscalYear: (input) => insertRow('fiscal_year', 'id', fiscalYearRow(input)),
    updateFiscalYear: (id, input) => updateRowById('fiscal_year', 'id', id, fiscalYearRow(input)),
    createAccountingPeriod: (input) => insertRow('accounting_period', 'id', accountingPeriodRow(input)),
    updateAccountingPeriod: (id, input) => updateRowById('accounting_period', 'id', id, accountingPeriodRow(input)),

    // ── tax_rate: PARENT-OWNED THROUGH TWO KEYS AT ONCE ─────────────────────
    //
    // ⚠️ No organization is sent and none could be: the policy resolves the
    //    tenant through the category's regime AND the jurisdiction's regime, and
    //    admits the row only when both give the SAME organization. A pair
    //    spanning two tenants is refused here by the database — see
    //    `translateError`, which says so in words rather than leaving a raw
    //    row-level-security message on screen.
    createTaxRate: (input) => insertRow('tax_rate', 'id', taxRateRow(input)),
    updateTaxRate: (id, input) => updateRowById('tax_rate', 'id', id, taxRateRow(input)),

    // ── document_sequence: DIRECT ──────────────────────────────────────────
    async createDocumentSequence(input) {
      return insertRow('document_sequence', 'id', documentSequenceRow(input, requireOrganization(organizationId)))
    },
    async updateDocumentSequence(id, input) {
      return updateRowById('document_sequence', 'id', id, documentSequenceRow(input, requireOrganization(organizationId)))
    },
  }
}

// ── Row builders ─────────────────────────────────────────────────────────────
//
// ⚠️ EACH ONE IS THE COMPLETE WRITABLE SET FOR ITS TABLE. A column absent from a
//    builder is a column this product does not write — not one it forgot.

function codeValueRow(input: CodeValueInput, organizationId: number): Row {
  return {
    organization_id: organizationId,
    code_list_id: input.codeListId,
    value_code: input.valueCode.trim(),
    value_label: normalizeRequiredName(input.valueLabel),
    display_order: input.displayOrder,
    status: statusFor(input.active),
  }
}

function accountingBookRow(input: AccountingBookInput, organizationId: number): Row {
  return {
    organization_id: organizationId,
    legal_entity_id: orNull(input.legalEntityId),
    book_code: input.bookCode.trim(),
    book_name: normalizeRequiredName(input.bookName),
    book_type: orNull(input.bookType),
    functional_currency_code: orNull(input.functionalCurrencyCode),
    fiscal_calendar_id: orNull(input.fiscalCalendarId),
    status: statusFor(input.active),
  }
}

function chartOfAccountsRow(input: ChartOfAccountsInput, organizationId: number): Row {
  return {
    organization_id: organizationId,
    legal_entity_id: orNull(input.legalEntityId),
    coa_code: input.coaCode.trim(),
    coa_name: normalizeRequiredName(input.coaName),
    status: statusFor(input.active),
  }
}

function accountRow(input: AccountInput): Row {
  return {
    // ⚠️ No organization_id — the tenant is the chart's. See above.
    chart_of_accounts_id: input.chartOfAccountsId,
    parent_account_id: orNull(input.parentAccountId),
    account_code: input.accountCode.trim(),
    account_name: normalizeRequiredName(input.accountName),
    account_type_code: orNull(input.accountTypeCode),
    normal_balance_code: orNull(input.normalBalanceCode),
    // ⚠️ THE KEY IS OMITTED, NOT SENT AS NULL, when the form has no value.
    //
    //    `account.allow_posting` is NOT NULL in the live schema, so an explicit
    //    null is not "leave it unrecorded" -- it is a constraint violation, and
    //    the insert fails. Omitting the key lets the column default apply on
    //    INSERT and leaves the stored value untouched on UPDATE, which is the
    //    closest the database allows to the three-valued intent this comment
    //    used to describe. The account form no longer offers the third option
    //    for exactly this reason.
    ...(input.allowPosting === null ? {} : { allow_posting: input.allowPosting }),
    // The nine semantic columns are NOT NULL, and `AccountInput` types them as
    // plain booleans so there is nothing here to coalesce.
    allow_manual_posting: input.allowManualPosting,
    control_account: input.controlAccount,
    customer_required: input.customerRequired,
    vendor_required: input.vendorRequired,
    project_required: input.projectRequired,
    department_required: input.departmentRequired,
    resource_required: input.resourceRequired,
    tax_code_required: input.taxCodeRequired,
    reconciliation_required: input.reconciliationRequired,
    status: statusFor(input.active),
  }
}

function fiscalCalendarRow(input: FiscalCalendarInput, organizationId: number): Row {
  return {
    organization_id: organizationId,
    legal_entity_id: orNull(input.legalEntityId),
    calendar_code: input.calendarCode.trim(),
    calendar_name: normalizeRequiredName(input.calendarName),
    year_start_month: input.yearStartMonth,
    year_start_day: input.yearStartDay,
    status: statusFor(input.active),
  }
}

/**
 * ⚠️ NO `status_code`, NO `opened_at`, NO `closed_at`.
 *
 * They are live columns and the screen shows them. They are not written here
 * because opening and closing a fiscal year is period-close workflow that no
 * column establishes — see `FiscalYearInput`. Adding them to this object is what
 * a future "just let them set the status" change would look like, so the absence
 * is stated rather than left to be noticed.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ THE SCHEMA ONCE CONTRADICTED THAT DESIGN. IT HAS BEEN CORRECTED, NOT THIS.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The live definition, observed column by column:
 *
 *     status_code  text NULL       -- since 20260917100000; was NOT NULL
 *     status       text NOT NULL   DEFAULT 'ACTIVE'
 *     opened_at    timestamptz NULL
 *     closed_at    timestamptz NULL
 *
 * `status_code` was `NOT NULL` with no default, so every create failed with
 *
 *     23502  null value in column "status_code" of relation "fiscal_year"
 *
 * — a column demanding a value while defining none. The live audit found no
 * CHECK, no enum, no lookup, no trigger, no default and no function owning a
 * transition; the tables' only constraints are a primary key and one foreign
 * key each.
 *
 * ⚠️ THE FIX WAS THE SCHEMA, NOT THIS FILE, AND THE DISTINCTION IS THE POINT.
 *    Adding a line here would have invented the vocabulary: 'OPEN' written from
 *    a gateway becomes the convention by accident, and any later gate spelled
 *    `status_code <> 'CLOSED'` lets an unrecognised code straight through —
 *    *"a gate on a guessed value fails open"*. It would also contradict its own
 *    row, since a year created with `opened_at IS NULL` that calls itself OPEN
 *    has no record of ever having been opened.
 *
 * So `20260917100000_mfin_fiscal_status_code_nullable` dropped NOT NULL from
 * both fiscal `status_code` columns and commented them as RESERVED, and this
 * object still sends none of the three. NULL is the honest value: the lifecycle
 * state is not recorded because the lifecycle is not defined.
 *
 * ⚠️ THAT IS STILL TRUE. When the lifecycle contract is written it belongs in
 *    the database — a CHECK, and an owner for the initial state — and only then
 *    does anything belong here. See `claude/fiscal-year-status-code-trace.md`.
 */
function fiscalYearRow(input: FiscalYearInput): Row {
  return {
    fiscal_calendar_id: input.fiscalCalendarId,
    fiscal_year_name: normalizeRequiredName(input.fiscalYearName),
    start_date: input.startDate,
    end_date: input.endDate,
    status: statusFor(input.active),
  }
}

/** Same three exclusions, same reason. */
function accountingPeriodRow(input: AccountingPeriodInput): Row {
  return {
    fiscal_year_id: input.fiscalYearId,
    period_number: input.periodNumber,
    period_name: normalizeRequiredName(input.periodName),
    start_date: input.startDate,
    end_date: input.endDate,
    status: statusFor(input.active),
  }
}

function taxRateRow(input: TaxRateInput): Row {
  return {
    // ⚠️ No organization_id. Both keys together decide the tenant, and the
    //    database refuses the row unless they agree.
    tax_category_id: orNull(input.taxCategoryId),
    tax_jurisdiction_id: orNull(input.taxJurisdictionId),
    rate_percent: input.ratePercent,
    effective_from: input.effectiveFrom,
    // ⚠️ Null is written deliberately: it means "still in force", which is a
    //    value, not a missing field.
    effective_to: input.effectiveTo,
    status: statusFor(input.active),
  }
}

function documentSequenceRow(input: DocumentSequenceInput, organizationId: number): Row {
  return {
    organization_id: organizationId,
    legal_entity_id: orNull(input.legalEntityId),
    document_type_code: input.documentTypeCode.trim(),
    fiscal_year_id: orNull(input.fiscalYearId),
    prefix: orNull(input.prefix),
    suffix: orNull(input.suffix),
    next_number: input.nextNumber,
    padding_length: input.paddingLength,
    reset_frequency: orNull(input.resetFrequency),
    status: statusFor(input.active),
  }
}

/** Exported for the tests, which assert the declared columns rather than trusting them. */
export const MASTER_DATA_TABLES = TABLES
export const HIERARCHY_COLUMNS = Object.freeze({
  chart_of_accounts: CHART_OF_ACCOUNTS_COLUMNS,
  account: ACCOUNT_COLUMNS,
  fiscal_calendar: FISCAL_CALENDAR_COLUMNS,
  fiscal_year: FISCAL_YEAR_COLUMNS,
  accounting_period: ACCOUNTING_PERIOD_COLUMNS,
  accounting_book: ACCOUNTING_BOOK_COLUMNS,
  code_list: CODE_LIST_COLUMNS,
  code_value: CODE_VALUE_COLUMNS,
  tax_rate: TAX_RATE_COLUMNS,
  document_sequence: DOCUMENT_SEQUENCE_COLUMNS,
})
