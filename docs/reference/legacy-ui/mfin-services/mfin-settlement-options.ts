/**
 * The two things a settlement form needs that an invoice form does not.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ EVERYTHING ELSE IS REUSED, NOT REBUILT.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * `fn_mfin_create_payment` requires a legal entity, an accounting book, an
 * accounting period, a vendor, a bank/cash account and a payment method. The
 * first four already have a loader — `loadInvoiceFormOptions` and
 * `loadInvoiceParties` in `mfin-invoice-options.ts` — including the
 * `accounting_period → fiscal_year → fiscal_calendar → legal_entity_id` join
 * that is the reason that file is not three lines. Duplicating it here would
 * create a second answer to "which periods belong to this entity", free to drift
 * from the first.
 *
 * So this file adds exactly two things:
 *
 *   1. BANK / CASH ACCOUNTS. `loadInvoiceFormOptions` returns `accounts`
 *      filtered for what an invoice LINE posts to — revenue on AR, expense or
 *      asset on AP. A bank account is an asset, so it would slip through that
 *      AP filter by coincidence, alongside every other expense account. Asking a
 *      user to find their bank account in a list of expense accounts is not
 *      reuse, it is a different question wearing the same answer.
 *
 *   2. PAYMENT METHODS. See the long note on `loadPaymentMethodOptions`.
 */

import { useCallback, useEffect, useState } from 'react'
import { createMfinMasterDataGateway } from './mfin-master-data.gateway'
import { createMfinPartyGateway } from './mfin-party.gateway'
import { loadInvoiceFormOptions, loadInvoiceParties } from './mfin-invoice-options'
import type { InvoiceFormOptions, InvoiceOption, InvoicePartyOption } from '../screens/InvoiceFormModal'
import { accountLabel, getPostableAccounts } from './account-semantics'

/** Enough rows to populate a dropdown; more than this needs a search field. */
const PAGE = { page: 1, pageSize: 200, search: '' } as const

/**
 * Does this account look like somewhere money physically sits?
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ TWO MECHANISMS, AND ONLY ONE OF THEM IS A HEURISTIC.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * ⚠️ EXCLUSION IS AUTHORITATIVE. REGEX IS ONLY ORDERING.
 *    `excludeControlAndIncomeStatementAccounts` below removes accounts the
 *    schema itself identifies as wrong, using references the database really
 *    holds. The regex that follows never removes anything; it only decides
 *    which of the remaining accounts is offered first.
 *
 * `account_type_code` is free text — `ChartOfAccountsScreen` renders it as an
 * `<Input>`, `mfin-contracts` says outright that it "is not interpreted", and no
 * migration seeds a vocabulary. There is no `is_bank_account` flag and no
 * `bank_account` table anywhere in the schema, so there is nothing authoritative
 * to filter on.
 *
 * ⚠️ AND THE SERVER CANNOT HELP EITHER. `fn_mfin_assert_entity_alignment` aligns
 *    a bank account by LEGAL ENTITY (`account → chart_of_accounts →
 *    legal_entity_id`), because Stage 2C.1's repository preflight established
 *    that no accounting_book↔account path exists in this schema. "This account is
 *    a bank account" is not expressible server-side today either.
 *
 * So this narrows rather than decides: accounts whose type or name reads like
 * cash or bank are offered FIRST, and an account that matches nothing is still
 * offered — hiding it would be this file inventing a rule the database does not
 * have, and a tenant whose chart says `1010 · Operating Account` with a blank
 * type would otherwise have no selectable account at all.
 *
 * The real fix is a canonical cash-account classification. Recorded as a gap.
 */
export function looksLikeCashOrBank(accountTypeCode: string | null, accountName: string): boolean {
  const haystack = `${accountTypeCode ?? ''} ${accountName}`.toUpperCase()
  return /\b(BANK|CASH|PETTY|TREASURY|CLEARING|OPERATING ACCOUNT)\b/.test(haystack)
}

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * ⚠️ THE ACCOUNTS A SETTLEMENT MAY NEVER BE RECEIVED INTO OR PAID FROM.
 * ═════════════════════════════════════════════════════════════════════════════
 *
 * Money received from a customer is a DEBIT to cash and a CREDIT to Accounts
 * Receivable. Selecting the AR control account as the "received into" account
 * would debit the very account the receipt is meant to relieve — it doubles the
 * receivable instead of clearing it. The AP mirror is the same error.
 *
 * ⚠️ THE SCHEMA HAS NO `is_bank_account` FLAG — BUT IT DOES KNOW ITS CONTROL
 *    ACCOUNTS, AND THAT IS ENOUGH TO MAKE THE DANGEROUS CASE IMPOSSIBLE.
 *
 *    `customer.receivable_account_id` is, by the contract's own words, "the AR
 *    control account". `vendor.payable_account_id` is the AP one. Every account
 *    any party in this organization points at is therefore a control account
 *    BY THE DATABASE'S OWN RECORD, not by anybody's guess about its name — and
 *    every one of them is excluded here.
 *
 * ⚠️ AND INCOME-STATEMENT ACCOUNTS GO WITH THEM, USING THE VOCABULARY THIS REPO
 *    ALREADY USES RATHER THAN A NEW ONE. `mfin-invoice-options.ts:45-51` decides
 *    which accounts an invoice line may post to with exactly these prefixes:
 *    REVENUE / INCOME on the AR side, EXPENSE / ASSET / COST on the AP side.
 *    Reusing that convention keeps one answer to "what kind of account is this"
 *    in the codebase; inventing a second would be the thing that later disagrees.
 *
 * ⚠️ AN UNTYPED ACCOUNT IS STILL OFFERED, AND THAT IS DELIBERATE. The live chart
 *    holds only two distinct `account_type_code` values ('Asset', 'Revenue'),
 *    so most accounts have no type at all. Excluding untyped accounts would
 *    leave a tenant whose chart reads `1010 · Operating Account` with nothing
 *    selectable — a payment screen that cannot be used is worse than one that
 *    offers a choice the server then aligns. What is removed here is only what
 *    the database positively says is wrong.
 */
const INCOME_STATEMENT_PREFIXES = ['REVENUE', 'INCOME', 'EXPENSE', 'COST'] as const

export function isIncomeStatementAccount(accountTypeCode: string | null): boolean {
  if (!accountTypeCode) return false
  const code = accountTypeCode.trim().toUpperCase()
  return INCOME_STATEMENT_PREFIXES.some((prefix) => code.startsWith(prefix))
}

/**
 * Every account this organization's parties name as a receivable or payable
 * control account. Read from the parties themselves — the only place the schema
 * records the fact.
 */
export async function loadControlAccountIds(organizationId: number): Promise<Set<string>> {
  const party = createMfinPartyGateway(organizationId)
  const [customers, vendors] = await Promise.all([
    party.listCustomers(PAGE),
    party.listVendors(PAGE),
  ])
  const ids = new Set<string>()
  for (const c of customers.rows) if (c.receivableAccountId) ids.add(c.receivableAccountId)
  for (const v of vendors.rows) if (v.payableAccountId) ids.add(v.payableAccountId)
  return ids
}

export interface BankOrCashAccountOption extends InvoiceOption {
  /** True when this account reads as cash or bank rather than merely postable. */
  likelyCash: boolean
}

/**
 * Bank and cash accounts, by legal entity.
 *
 * ⚠️ The same `listAccounts` read the invoice options use, through the same
 *    gateway, with a different question asked of the rows. `allowPosting ===
 *    false` is excluded for the reason the invoice loader gives: a heading in
 *    the account tree is not somewhere an entry may post, and offering one
 *    produces a refusal at journal time nobody can act on from a payment screen.
 */
/**
 * ⚠️ WHY THIS RETURNS COUNTS AND NOT JUST A LIST.
 *
 * "No account to receive money into" and "every account was excluded" are
 * different facts with different remedies, and the payment screen disables
 * `Record payment` on an empty list either way. Live, the button was found
 * disabled with the sentence "Add a bank or cash account before recording a
 * payment" — which is correct advice for the first case and misleading for the
 * second, where accounts exist and the exclusions removed them all.
 *
 * ⚠️ THE EXCLUSIONS ARE NOT RELAXED TO MAKE THE BUTTON CLICKABLE. Offering the
 *    AR control account would let a receipt debit the balance it is meant to
 *    clear. What changes here is only that the screen can now say WHICH of the
 *    two situations it is in.
 */
export interface BankOrCashAccountSet {
  accounts: BankOrCashAccountOption[]
  /** Active, postable accounts found before any exclusion ran. */
  considered: number
  excludedAsControlAccount: number
  excludedAsIncomeStatement: number
}

export async function loadBankOrCashAccountOptions(
  organizationId: number,
): Promise<BankOrCashAccountSet> {
  const gateway = createMfinMasterDataGateway(organizationId)
  const [charts, controlAccountIds] = await Promise.all([
    gateway.listChartsOfAccounts(PAGE),
    loadControlAccountIds(organizationId),
  ])
  const pages = await Promise.all(
    charts.rows.map(coa =>
      gateway.listAccounts(coa.id, PAGE).then(p => ({ entityId: coa.legalEntityId, rows: p.rows })),
    ),
  )

  // ⚠️ THE SHARED RULE, from `account-semantics.ts`. Identical to the one the
  //    invoice options use; the two were separate copies of the same expression
  //    until this call replaced both.
  const postable = pages.flatMap(p => getPostableAccounts(p.rows)
    .map(r => ({ row: r, entityId: p.entityId })))

  const excludedAsControlAccount = postable.filter(x => controlAccountIds.has(x.row.id)).length
  const excludedAsIncomeStatement = postable
    .filter(x => !controlAccountIds.has(x.row.id) && isIncomeStatementAccount(x.row.accountTypeCode)).length

  const options = pages.flatMap(p =>
    // ⚠️ THE TWO AUTHORITATIVE EXCLUSIONS, UNCHANGED. `excludeIds` carries the
    //    party receivable/payable accounts into the shared filter; the
    //    income-statement test stays a separate `.filter` because it is about
    //    the account's TYPE, not about whether anything may post to it.
    //
    //    ⚠️ `excludeIds` is the PARTY reference -- customer.receivable_account_id
    //       and vendor.payable_account_id -- and NOT the new
    //       `account.control_account` column. That column is additive metadata
    //       about the account; these ids are where the schema records which
    //       account a party settles through, and swapping one for the other
    //       would change which accounts a receipt may be paid into.
    getPostableAccounts(p.rows, { excludeIds: controlAccountIds })
      .filter(r => !isIncomeStatementAccount(r.accountTypeCode))
      // ⚠️ AN ASSET, as the database requires of a bank or cash account since
      //    20260930239000 (`fn_mfin_settlement_guard`): liabilities, equity and
      //    unclassified accounts were offered here and refused on save.
      .filter(r => (r.accountTypeCode ?? '').trim().toUpperCase() === 'ASSET')
      .map<BankOrCashAccountOption>(r => ({
        id: r.id,
        label: accountLabel(r),
        legalEntityId: p.entityId,
        likelyCash: looksLikeCashOrBank(r.accountTypeCode, r.accountName),
      })),
  )

  // Cash-looking accounts first, then everything else, each alphabetically.
  // ⚠️ Ordering is the whole of the REGEX's effect. The exclusions above are
  //    what actually removes an account, and they are the part that can be
  //    justified from the schema.
  const accounts = options.sort((a, b) => {
    if (a.likelyCash !== b.likelyCash) return a.likelyCash ? -1 : 1
    return a.label.localeCompare(b.label)
  })
  return { accounts, considered: postable.length, excludedAsControlAccount, excludedAsIncomeStatement }
}

/**
 * The sentence the payment screen shows when there is nothing to receive into.
 * `null` when there is at least one eligible account.
 */
export function bankAccountBlockerFor(set: BankOrCashAccountSet): string | null {
  if (set.accounts.length > 0) return null
  const excluded = set.excludedAsControlAccount + set.excludedAsIncomeStatement
  if (set.considered === 0) {
    return 'Add a bank or cash account in Chart of Accounts before recording a payment.'
  }
  // ⚠️ NAMES WHAT WAS REMOVED AND WHY. Without this the operator sees "add a
  //    bank account" while looking at a chart that plainly has accounts in it,
  //    and has no way to tell that every one of them was a receivable/payable
  //    control account or a revenue/expense account.
  return `This chart has ${set.considered} postable account(s), and every one of them was excluded: `
    + `${set.excludedAsControlAccount} is/are a customer's receivable or a vendor's payable control account, `
    + `and ${set.excludedAsIncomeStatement} is/are revenue or expense accounts. `
    + 'Money cannot be received into any of those. Add a bank or cash asset account in Chart of Accounts.'
    + (excluded === set.considered ? '' : ' (Counts do not add up — re-run the account audit.)')
}

/**
 * Each accounting book's functional currency, by book id.
 *
 * ⚠️ WHY THIS IS NOT ON `InvoiceFormOptions.accountingBooks`.
 *
 *    That shape is `{ id, label, legalEntityId }` and it is Stage 2B's, already
 *    accepted. The invoice RPC derives the currency server-side and the invoice
 *    form never needed it, so nothing there carries it — but a payment DOES need
 *    it twice over: `fn_mfin_create_payment` refuses a transaction currency that
 *    is not the book's, and the allocation RPC refuses a bill whose currency
 *    differs from the payment's. Widening a Stage 2B type for a Stage 2C need
 *    would change a read model four screens share; a second map does not.
 */
export async function loadAccountingBookCurrencies(
  organizationId: number,
): Promise<Record<string, string>> {
  const gateway = createMfinMasterDataGateway(organizationId)
  const books = await gateway.listAccountingBooks(PAGE)
  const map: Record<string, string> = {}
  for (const book of books.rows) {
    // ⚠️ A book with no functional currency is left OUT rather than defaulted.
    //    The server raises "The selected accounting book has no functional
    //    currency" for exactly that row, and guessing 'USD' here would turn a
    //    legible refusal into a wrong saved figure.
    if (book.functionalCurrencyCode) map[book.id] = book.functionalCurrencyCode
  }
  return map
}

// ── Payment methods ──────────────────────────────────────────────────────────

export interface PaymentMethodOption {
  /** Goes to the server as `paymentMethodCode`. */
  code: string
  label: string
  /** False when this came from the built-in fallback rather than a code list. */
  configured: boolean
}

/**
 * ⚠️ THERE IS NO BUILT-IN FALLBACK LIST ANY MORE (production readiness).
 *
 *    This file used to offer six hardcoded methods (ACH, WIRE, CARD, CHECK,
 *    CASH, UPI) whenever no code list was configured. Every tenant now gets a
 *    `PAYMENT_METHOD` code list when MFIN is provisioned (20260930230000 — Wire,
 *    Check, Credit card, Cash, plus ACH for US or UPI/NEFT/RTGS/IMPS for India),
 *    so the fallback could only ever put words in a dropdown that the tenant's
 *    own list deliberately left out. With no configured values the payment form
 *    now says "Configure a payment method before recording a payment." — a
 *    sentence an administrator can act on.
 */
/**
 * Matches the code list an administrator would have created for this.
 *
 * ⚠️ A match over DATA, not a constant the schema guarantees. `code_list` is
 *    global and read-only to `authenticated` (Stage 1 RLS), no migration seeds a
 *    row, and its `list_code` is whatever whoever created it typed. The
 *    CodeLists screen's own header names "Payment Methods" as the archetypal
 *    example, so this looks for that shape and says plainly when it finds none.
 */
function isPaymentMethodList(listCode: string, listName: string): boolean {
  const haystack = `${listCode} ${listName}`.toUpperCase().replace(/[^A-Z]+/g, ' ')
  return /\bPAYMENT\b/.test(haystack) && /\bMETHOD/.test(haystack)
}

/**
 * The payment methods this organization actually offers.
 *
 * Returns the configured code list's active values, or nothing.
 */
export async function loadPaymentMethodOptions(
  organizationId: number,
): Promise<PaymentMethodOption[]> {
  const gateway = createMfinMasterDataGateway(organizationId)
  const lists = await gateway.listCodeLists(PAGE)
  const match = lists.rows.find(l => l.active && isPaymentMethodList(l.listCode, l.listName))
  if (!match) return []

  const values = await gateway.listCodeValues(match.id, PAGE)
  const configured = values.rows
    .filter(v => v.active)
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
    .map<PaymentMethodOption>(v => ({
      code: v.valueCode,
      label: v.valueLabel || v.valueCode,
      configured: true,
    }))

  // ⚠️ An EMPTY configured list is an empty answer. The Record payment button is
  //    then disabled with "Configure a payment method…", which is the truth.
  return configured
}

// ── The hook the payment form uses ───────────────────────────────────────────

export interface SettlementOptionsState {
  /** Legal entities, accounting books and periods — reused from the invoice loader. */
  options: InvoiceFormOptions
  /** Real vendors, keyed by uuid. Never the prototype's `v:14` party keys. */
  parties: InvoicePartyOption[]
  bankAccounts: BankOrCashAccountOption[]
  /**
   * ⚠️ Why `bankAccounts` is empty, when it is — in the operator's words.
   *    `null` whenever there is at least one eligible account. See
   *    `bankAccountBlockerFor`: "no accounts at all" and "every account was
   *    excluded" need different remedies and the screen could not tell them
   *    apart, which is how a correct exclusion read live as a broken button.
   */
  bankAccountBlocker: string | null
  paymentMethods: PaymentMethodOption[]
  /** Accounting book id → its functional currency code. See the loader's note. */
  bookCurrencies: Record<string, string>
  loading: boolean
  /**
   * ⚠️ An error here is NOT an empty dropdown. A refused read and an empty table
   *    look identical once coalesced to `[]`, and the user is then told "there
   *    are no accounting books" when the truth is "you were not allowed to look".
   */
  error: string | null
  reload: () => void
}

const EMPTY_OPTIONS: InvoiceFormOptions = {
  legalEntities: [], accountingBooks: [], accountingPeriods: [],
  paymentTerms: [], projects: [], accounts: [],
}
const EMPTY_PARTIES: InvoicePartyOption[] = []
const EMPTY_ACCOUNTS: BankOrCashAccountOption[] = []
const EMPTY_METHODS: PaymentMethodOption[] = []
const EMPTY_CURRENCIES: Record<string, string> = {}

/**
 * ⚠️ `organizationId` may be null — a user granted in several organizations has
 *    no single answer to "which tenant is this payment for", and this app has no
 *    organization switcher to ask them with. The invoice form refuses to guess
 *    in exactly that case; so does this.
 */
export function useSettlementFormOptions(
  organizationId: number | null,
  direction: 'ar' | 'ap',
): SettlementOptionsState {
  const [options, setOptions] = useState<InvoiceFormOptions>(EMPTY_OPTIONS)
  const [parties, setParties] = useState<InvoicePartyOption[]>(EMPTY_PARTIES)
  const [bankAccounts, setBankAccounts] = useState<BankOrCashAccountOption[]>(EMPTY_ACCOUNTS)
  const [bankAccountBlocker, setBankAccountBlocker] = useState<string | null>(null)
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodOption[]>(EMPTY_METHODS)
  const [bookCurrencies, setBookCurrencies] = useState<Record<string, string>>(EMPTY_CURRENCIES)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [token, setToken] = useState(0)
  const reload = useCallback(() => setToken(t => t + 1), [])

  useEffect(() => {
    if (organizationId === null) {
      setOptions(EMPTY_OPTIONS)
      setParties(EMPTY_PARTIES)
      setBankAccounts(EMPTY_ACCOUNTS)
      setPaymentMethods(EMPTY_METHODS)
      setBookCurrencies(EMPTY_CURRENCIES)
      setError('This payment form needs one organization, and your account is granted in more than one (or none).')
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    Promise.all([
      loadInvoiceFormOptions(organizationId, direction),
      loadInvoiceParties(organizationId, direction),
      loadBankOrCashAccountOptions(organizationId),
      loadPaymentMethodOptions(organizationId),
      loadAccountingBookCurrencies(organizationId),
    ])
      .then(([loaded, loadedParties, accountSet, methods, currencies]) => {
        if (cancelled) return
        setOptions(loaded)
        setParties(loadedParties)
        setBankAccounts(accountSet.accounts)
        setBankAccountBlocker(bankAccountBlockerFor(accountSet))
        setPaymentMethods(methods)
        setBookCurrencies(currencies)
        setError(null)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        // Options cleared AND the error set. Stale options beside an error
        // message invite a save built from data the app has just admitted it
        // cannot vouch for.
        setOptions(EMPTY_OPTIONS)
        setParties(EMPTY_PARTIES)
        setBankAccounts(EMPTY_ACCOUNTS)
        setPaymentMethods(EMPTY_METHODS)
        setBookCurrencies(EMPTY_CURRENCIES)
        setError(err instanceof Error ? err.message : 'Could not load the payment form’s reference data.')
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [organizationId, direction, token])

  return { options, parties, bankAccounts, bankAccountBlocker, paymentMethods, bookCurrencies, loading, error, reload }
}
