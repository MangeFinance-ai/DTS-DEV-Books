/**
 * The typed contracts every MFIN screen depends on.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * REACT COMPONENTS DEPEND ON THIS FILE. THEY NEVER DEPEND ON A DATABASE.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Screens are built, tested and reviewed against these types while the tables
 * behind them are still being designed. When a real implementation arrives it
 * satisfies the same interface and the screens do not change — which is the
 * whole point of writing them down before the backend exists rather than after.
 *
 * ── ⚠️ THE RULE THAT GOVERNS EVERY IMPLEMENTATION OF THESE TYPES ─────────────
 *
 * An unconnected operation returns EMPTY and says so. It never returns invented
 * customers, invoices, balances or journal lines. A finance screen that shows
 * plausible numbers nobody entered is worse than one that shows nothing, because
 * the first is indistinguishable from working software.
 *
 * `MfinPage.notConnected` is how an implementation admits it has no source yet,
 * so the UI can say "not connected" rather than the subtly different — and in
 * this case false — "there are no records".
 */

// ── Querying ─────────────────────────────────────────────────────────────────

/**
 * Everything a list screen can ask for.
 *
 * Deliberately mirrors the shared DataTable's own state, so a page can hand its
 * table state straight to a service without a translation layer inventing a
 * second filter vocabulary.
 */
export interface MfinListQuery {
  search?: string
  status?: 'all' | 'active' | 'inactive'
  /** ISO dates, inclusive. */
  dateFrom?: string
  dateTo?: string
  /** Prefixed party key (`c:14`, `v:3`) or a raw id, per the party in question. */
  partyId?: string
  sortKey?: string
  sortDir?: 'asc' | 'desc'
  page?: number
  pageSize?: number
}

export interface MfinPage<T> {
  rows: T[]
  total: number
  page: number
  pageSize: number
  /**
   * ⚠️ True when no backend is wired for this operation yet.
   *
   * `rows: []` plus `notConnected: true` is NOT the same statement as `rows: []`
   * alone. The first means "we cannot know"; the second means "we looked and
   * there are none". Screens render different copy for each, and conflating them
   * would tell a user their books are empty when nobody has connected them.
   */
  notConnected?: boolean
  /**
   * ISO 4217 code the monetary figures in this result are expressed in.
   *
   * ─────────────────────────────────────────────────────────────────────────────
   * ⚠️ PER RESULT, NOT PER ROW. AND NULL TODAY, ON PURPOSE.
   * ─────────────────────────────────────────────────────────────────────────────
   *
   * A currency belongs to the organization or the accounting book a set of
   * figures is reported in — not to each transaction. Putting it on every row
   * would invite a grid whose lines are in different currencies and whose total
   * is in none of them, which is a real accounting error rather than a display
   * one. One code for the set is what an organization currency actually is.
   *
   * Null / absent means "no authoritative currency is available", and the
   * formatter falls back to `FALLBACK_CURRENCY` — see format-money.ts. There is
   * no currency table in the schema yet, so that is the honest state today.
   *
   * The field exists NOW so the day it can be filled in is a change to the
   * gateway and nothing else: no screen, no column, no component signature moves.
   */
  currency?: string | null
}

/** An empty page. The honest default for anything without a source. */
export function emptyPage<T>(query: MfinListQuery = {}, notConnected = false): MfinPage<T> {
  return {
    rows: [],
    total: 0,
    page: query.page ?? 1,
    pageSize: query.pageSize ?? 20,
    ...(notConnected ? { notConnected: true } : {}),
  }
}

/** A page that exists only as a contract so far. */
export function pendingPage<T>(query: MfinListQuery = {}): MfinPage<T> {
  return emptyPage<T>(query, true)
}

// ── Shared shapes ────────────────────────────────────────────────────────────

/**
 * The party profile blocks: address and primary contact.
 *
 * ⚠️ SUPPLIED BY HAVI, NOT INVENTED HERE. An earlier revision of this contract
 *    listed these ten fields as unbacked guesses and recommended removing them,
 *    on the grounds that they appear in neither the ported MFIN DTOs nor the
 *    backend gap document. Both of those are true and both are the wrong
 *    evidence: the customer/vendor profile fields were supplied explicitly in
 *    Havi's schema plan. The frontend keeps them and stays ready for them.
 *
 *    What is still open is only WHEN: whether the live `customer` / `vendor`
 *    tables carry these columns today has not been inspected (see the manifest's
 *    status vocabulary). Until a real gateway is written against real columns,
 *    nothing here writes anywhere — the gateway throws on every write — so a
 *    column that does not exist yet cannot be written to.
 *
 * The geography chain is Country → State → City, which Druthion's `LookupField`
 * already resolves against the existing `country` / `state` / `city` tables.
 *
 * ⚠️ LIVE-VERIFIED. The columns are `address_line_1`, `address_line_2`,
 *    `country_id`, `state_id`, `city_id`, `postal_code` on both `customer` and
 *    `vendor`. An earlier revision of this contract called these invented and
 *    recommended deleting them.
 */
export interface MfinAddress {
  addressLine1: string | null
  addressLine2: string | null
  countryId: number | null
  stateId: number | null
  cityId: number | null
  postalCode: string | null
}

/**
 * Fields both parties carry, beyond name/code/description/status.
 *
 * ⚠️ EVERY ONE IS A LIVE COLUMN, verified in the database. `legal_entity_id`,
 *    `payment_term_id` and `default_currency_code` are FOREIGN KEYS to
 *    `legal_entity`, `payment_term` and `currency` — all three live tables. They
 *    are carried as ids, not as resolved labels, because resolving them means
 *    reading those tables and RLS does not permit that yet.
 */
export interface MfinPartyProfile {
  /**
   * FK → `legal_entity`.
   *
   * ⚠️ A UUID STRING, NOT A NUMBER. This contract was written from the target
   *    specification and guessed `number`; `legal_entity.id` is a uuid, as
   *    `src/features/parties/types/party.types.ts` records from the live table.
   *    A numeric type here silently truncates every FK it touches.
   */
  legalEntityId: string | null
  /** FK → `payment_term` (uuid). ⚠️ REPLACES `paymentTermsDays`. */
  paymentTermId: string | null
  /** FK → `currency` (an ISO code, not a surrogate id). The party's billing default. */
  defaultCurrencyCode: string | null
  /** `tax_identifier` — VAT/GST/EIN, whatever the jurisdiction calls it. */
  taxIdentifier: string | null
  /** `billing_email` — where invoices go. Distinct from a contact person's address. */
  billingEmail: string | null
  bankName: string | null
  /**
   * `bank_account_last4`.
   *
   * ⚠️ LAST FOUR DIGITS ONLY, and the contract must never widen to a full account
   *    number. The column is named for what it holds; a frontend type that said
   *    `bankAccountNumber` would invite a form that collects one.
   */
  bankAccountLast4: string | null
  imageUrl: string | null
  websiteUrl: string | null
  faxNumber: string | null
}

/** The primary contact block. All live columns on both parties. */
export interface MfinContact {
  primaryContactName: string | null
  primaryContactEmail: string | null
  primaryContactPhone: string | null
  primaryContactMobile: string | null
}

/**
 * ⚠️ `paymentTermsDays` IS GONE. The live column is `payment_term_id`, a foreign
 *    key to the `payment_term` table — not a day count on the party. The old
 *    field forced the form to default to 30, which was a business default nobody
 *    chose; a term is now selected, and which terms exist is the term table's
 *    business, not this contract's.
 */

// ── Money In / Money Out master data ─────────────────────────────────────────

export interface CustomerRecord extends MfinAddress, MfinContact, MfinPartyProfile {
  /** Prefixed key (`c:14`). Server-assigned; never editable in a form. */
  id: string
  /** `customer.id` — a uuid, not a sequence. */
  customerId: string
  organizationId: number
  /** `customer_code`. Server-derived when left blank on create. Never editable after. */
  code: string
  /** `customer_name` — the TRADING name. */
  name: string
  /**
   * `customer_legal_name` — the REGISTERED entity name, as it belongs on an
   * invoice, a contract or a tax filing.
   *
   * ⚠️ NOT the same fact as `name`, and NOT the same fact as
   *    `legal_entity.legal_name`, which names the ORGANISATION'S own entity.
   *    Added nullable by 20260921100000: existing rows have no source to
   *    backfill from.
   */
  legalName: string | null
  /** `customer_description`. */
  description: string | null
  /** `receivable_account_id` — the AR control account. FK to `account`. */
  receivableAccountId: string | null
  active: boolean
}

export interface VendorRecord extends MfinAddress, MfinContact, MfinPartyProfile {
  id: string
  /** `vendor.id` — a uuid, not a sequence. */
  vendorId: string
  organizationId: number
  /** `vendor_code`. */
  code: string
  /** `vendor_name` — the TRADING name. */
  name: string
  /**
   * `vendor.legal_name` — the REGISTERED entity name, as it belongs on a bill,
   * a contract or a 1099.
   *
   * ⚠️ NOT the same fact as `name`, and NOT the same fact as
   *    `legal_entity.legal_name`, which names the ORGANISATION'S own entity.
   *    Added nullable by 20260922100000: existing vendors have no source to
   *    backfill from, and a guessed legal name on a real remittance is worse
   *    than an absent one.
   */
  legalName: string | null
  /** `vendor_description`. */
  description: string | null
  /** `vendor_email` — an organization-level address, separate from the contact's. */
  vendorEmail: string | null
  /** `payable_account_id` — the AP control account. FK to `account`. */
  payableAccountId: string | null
  /** `is_1099` — US information-reporting flag. */
  is1099: boolean | null
  /** `w9_status` — the source's own word for where the W-9 stands. Not interpreted. */
  w9Status: string | null
  active: boolean
}

/** What a create/edit form submits. No ids the server owns. */
export type CustomerInput = Omit<CustomerRecord, 'id' | 'customerId' | 'code'> & { code?: string }
export type VendorInput = Omit<VendorRecord, 'id' | 'vendorId' | 'code'> & { code?: string }

// ── Receipts ─────────────────────────────────────────────────────────────────

/**
 * A receipt.
 *
 * Money In: cash actually received. Money Out: the remittance confirmation for a
 * payment made — ⚠️ NOT a second payment object. The page presents an existing
 * payment's confirmation detail; it does not create anything.
 */
export interface ReceiptRecord {
  id: string
  reference: string
  direction: 'in' | 'out'
  partyKey: string | null
  partyName: string | null
  receiptDate: string
  amount: number
  method: string | null
  bankReference: string | null
  /**
   * The source's own status word, uninterpreted.
   *
   * ⚠️ Money In's vocabulary is FOUR values, not two: MFIN's
   *    `UnidentifiedReceiptSummary.receiptStatus` is
   *    `'UNIDENTIFIED' | 'IDENTIFIED' | 'RETURNED' | 'WRITTEN_OFF'`
   *    (vendor/services/finance/types.ts). This comment previously named two of
   *    them and invented a Money Out pair ("CONFIRMED / PENDING") that appears
   *    nowhere — MFIN's `paymentStatus` is an untyped string whose values are
   *    not recorded anywhere in this repository.
   *
   *    Left as `string` deliberately. A union here would be a claim about a
   *    vocabulary we have only half of, and half a vocabulary is how a value
   *    tested against the wrong casing passes silently.
   */
  status: string
  allocatedAmount: number
  unallocatedAmount: number
}

// ── Collections ──────────────────────────────────────────────────────────────

/**
 * One row of the Collections view.
 *
 * ⚠️ DERIVED, NOT STORED. Collections is a lens over outstanding AR invoices,
 *    their receipts and allocations, and the age of each. There is no
 *    collections table and this contract must never imply one — every field
 *    below is computable from invoices, receipts and dates.
 */
export interface CollectionsRow {
  invoiceId: string
  invoiceNumber: string
  customerKey: string
  customerName: string
  issueDate: string
  dueDate: string
  amount: number
  amountOutstanding: number
  /** Days past due at the time of the query. Negative means not yet due. */
  daysOverdue: number
  /**
   * The key of the ageing bucket this row falls in.
   *
   * ─────────────────────────────────────────────────────────────────────────────
   * ⚠️ A STRING, AND IT MUST STAY ONE. THE SERVER NAMES ITS OWN BUCKETS.
   * ─────────────────────────────────────────────────────────────────────────────
   *
   * This was a closed union of five keys — `current | 1-30 | 31-60 | 61-90 | 90+`
   * — described as "the same buckets the workspace uses". It was not. MFIN's own
   * ported banding (vendor/lib/filter-state.tsx) has FOUR buckets, spelled with
   * underscores, and its `current` INCLUDES 1–30 days overdue. So the union
   * simultaneously (a) invented a second spelling of one vocabulary, which is the
   * exact defect the `c2c` / `C2C` note in reconciliation.ts exists to warn about,
   * and (b) silently redefined `current` to mean "not yet due" — an ageing policy
   * decision, which is accounting, which is not ours to make.
   *
   * Match it against `CollectionsSummary.buckets[].key` for the display label.
   * The frontend now asserts no bucket vocabulary at all, which is the only
   * honest position while the ageing rule is undecided.
   */
  agingBucket: string
  /**
   * The source's own collection status, uninterpreted.
   *
   * ⚠️ Was a union of four, including `escalated` — which is a stored workflow
   *    state (a human sent this to collections) in a field whose own comment
   *    forbade stored workflow states, and which appears in no source. `on-track`
   *    was a coinage too. Left as `string` for the same reason as
   *    `ReceiptRecord.status`.
   */
  collectionStatus: string
}

export interface CollectionsSummary {
  totalOutstanding: number
  overdueAmount: number
  invoiceCount: number
  /**
   * The bucket bands, in order, as the SERVER defines them.
   *
   * ⚠️ This is where bucket names and labels come from — not from a constant in
   *    the frontend. A row's `agingBucket` is matched against `key` here.
   */
  buckets: { key: string; label: string; amount: number; count: number }[]
  /**
   * P12: POSTED receipts not yet applied to an invoice — cash the ledger has already taken off AR (a receipt posts
   * Cr AR in full; an allocation posts nothing), so the invoices above overstate what customers owe by this much.
   * `null` when the database predates P12 (the band then shows the invoices only, as before) — never a zero.
   */
  unappliedReceipts?: number | null
  unappliedReceiptCount?: number | null
  /** P12: totalOutstanding − unappliedReceipts, as the server computed it. `null` before P12. */
  netOutstanding?: number | null
  /** ISO 4217 code for the amounts above. See `MfinPage.currency`. */
  currency?: string | null
  /**
   * ⚠️ True when no backend is wired, exactly as on `MfinPage`.
   *
   * A summary of nothing and a summary that could not be computed are different
   * statements, and every figure here is zero in both cases. Without this flag
   * the band had to infer which one it was from the list beside it — correct
   * today by coincidence, and a coincidence is not a contract.
   */
  notConnected?: boolean
}

// ── Expenses ─────────────────────────────────────────────────────────────────

/**
 * An expense.
 *
 * ⚠️ Designed to be satisfiable from AP invoice lines plus expense accounts —
 *    there is no expense table in the target model and this contract does not
 *    ask for one.
 */
export interface ExpenseRecord {
  id: string
  reference: string
  expenseDate: string
  category: string | null
  description: string | null
  amount: number
  /** The account the expense posts to, when the source carries one. */
  accountCode: string | null
  accountName: string | null
  vendorKey: string | null
  vendorName: string | null
  status: string
}

// ── Accounting ───────────────────────────────────────────────────────────────

/**
 * ⚠️ POSTING SEMANTICS ARE NOT DEFINED HERE, ON PURPOSE.
 *
 * These shapes describe what a journal entry, batch and ledger row LOOK like so
 * the screens can be built. They deliberately carry no rules about when an entry
 * may post, what a batch does when it runs, or how balances roll forward —
 * inventing those would be inventing accounting behaviour, which is out of
 * bounds. Every action on those screens is a slot the backend fills later.
 */
/**
 * ⚠️ LIVE-VERIFIED SHAPES. The field names below follow the live columns.
 *
 * Money is carried per record in BOTH currencies, which the live schema makes
 * explicit: `transaction_currency_code` is what the document was raised in,
 * `functional_currency_code` is what the book reports in, and `exchange_rate` is
 * what connects them. A single global currency would have been wrong — see
 * `finance-status.ts` and the currency note in the manifest.
 */
export interface JournalEntryLine {
  lineId: string
  lineNumber: number
  /**
   * FK → `account`. The code/name are resolved by the server, not joined here.
   *
   * ⚠️ `string | number`: the live keys are UUIDs (the ledger RPC returns them as
   *    strings); fixtures written before the ledger was connected use numbers.
   *    Nothing does arithmetic on an id, so both render the same way.
   */
  accountId: MfinRefId | null
  accountCode: string
  accountName: string
  description: string | null
  /**
   * ⚠️ No line-shape rule is asserted. A "well-formed line has exactly one of
   *    these" comment used to live here; it is a validity rule nobody wrote down,
   *    and reading it someone adds `CHECK (debit = 0 OR credit = 0)`. What IS
   *    specified is a constraint on the ENTRY — debits equal credits across its
   *    lines — and that is the backend's to enforce.
   */
  debit: number
  credit: number
  /** The analysis dimensions the live line carries. All nullable FKs. */
  customerId: MfinRefId | null
  vendorId: MfinRefId | null
  projectId: MfinRefId | null
  /**
   * Readable names for those dimensions, resolved by the server when it can
   * (`fn_mfin_list_journal_entries`). Absent from sources that do not supply them;
   * the screen then falls back to the id.
   */
  customerName?: string | null
  vendorName?: string | null
  projectLabel?: string | null
}

/** A foreign-key value as the ledger reads return it: a UUID string (or a legacy number). */
export type MfinRefId = string | number

export interface JournalEntryRecord {
  id: string
  organizationId: number
  /** FK → `accounting_book`. */
  accountingBookId: MfinRefId | null
  /** The book's code, when the source resolves it. */
  accountingBookLabel?: string | null
  /** FK → `accounting_period`. ⚠️ REPLACES the guessed `periodCode`. */
  accountingPeriodId: MfinRefId | null
  /** The period's name ("Sep 2026"), when the source resolves it. */
  accountingPeriodLabel?: string | null
  /** FK → `posting_batch`. Null until the entry is batched. */
  postingBatchId: MfinRefId | null
  /** The batch number, when the source resolves it. */
  postingBatchLabel?: string | null
  /** `journal_number`. */
  entryNumber: string
  /** `journal_date`. A calendar date. */
  entryDate: string
  /** Where the entry came from — `source_module_code` / `source_document_*`. */
  sourceModuleCode: string | null
  sourceDocumentType: string | null
  sourceDocumentId: MfinRefId | null
  description: string | null
  /** The document's own currency, and the book's. See the note above. */
  transactionCurrencyCode: string | null
  functionalCurrencyCode: string | null
  exchangeRate: number | null
  /** `status_code`. The source's own word — not interpreted, no vocabulary assumed. */
  status: string
  /** `posted_at`. ⚠️ A timestamp to display, NOT a lifecycle to derive. */
  postedAt: string | null
  /** FK → the journal entry that reverses this one, when one does. */
  reversalJournalEntryId: MfinRefId | null
  /**
   * ⚠️ Computed from the lines, not read from a stored column. Present so the
   *    detail view can show what the source reports ALONGSIDE the lines it
   *    reports — a disagreement between them is information, not an error to hide.
   */
  totalDebit: number
  totalCredit: number
  lines: JournalEntryLine[]
}

/**
 * P06 G2 — one row of a bank reconciliation's audit trail. Source:
 * `mfin.bank_reconciliation_event` via `fn_mfin_bank_recon_history` (PROPOSED,
 * `supabase/ats-adoption/mfin_p06g2_01_recon_history_PROPOSED.sql`). Append-only,
 * immutable at the source — this is a read, never a record this app can create or change.
 *
 * `action` is NOT a closed enum here: the table's only constraint is "non-empty text",
 * so a value this frontend does not recognize is still a real event and is rendered with
 * its own raw code, never hidden or dropped.
 *
 * `actor` is the raw `auth.uid()` the server stored. ⚠️ NEVER rendered as-is: the UI shows
 * "You" when it equals the caller's own identity, "Another user" otherwise. There is no
 * name-resolution path for it anywhere in this codebase (confirmed while scoping G2) and
 * none is added here — that would be new ground this change was explicitly scoped out of.
 */
export interface ReconEvent {
  eventId: string
  action: string
  /** Raw `auth.uid()`. See the caution above — never display this value directly. */
  actor: string
  /** `at`. A timestamp to display, not a lifecycle to derive. */
  at: string
  /** Exactly as stored — see the server function's own redaction note before adding a key. */
  payload: Record<string, unknown>
}

/**
 * A posting batch. Live table: `posting_batch`.
 *
 * ⚠️ THE TABLE AND ITS POSTING METADATA ARE LIVE. THE WORKFLOW IS STILL NOT.
 *
 * The live audit proves `status_code`, `posted_at` and `posted_by` exist — so a
 * batch demonstrably records that it was posted, by whom and when. What the
 * schema does NOT establish is the allowed transitions: whether posting is
 * reversible, what the status vocabulary is, who may move a batch between
 * states, or whether posting happens per batch or per entry.
 *
 * Columns are evidence of state, not of workflow. The screen stays READ-ONLY and
 * nothing here derives a lifecycle from `postedAt`.
 */
export interface PostingBatchRecord {
  id: string
  organizationId: number
  /** FK → `accounting_book`. */
  accountingBookId: MfinRefId | null
  /** The book's code, when the source resolves it. */
  accountingBookLabel?: string | null
  batchNumber: string
  /** `batch_date`. A calendar date. */
  batchDate: string
  sourceModuleCode: string | null
  /** `status_code`. Displayed verbatim; no vocabulary assumed. */
  status: string
  /** `posted_at` / `posted_by`. Displayed when present; `—` when not. */
  postedAt: string | null
  postedBy: string | null
  /** Derived for the list. Not asserted as a stored column. */
  entryCount: number
  totalDebit: number
  totalCredit: number
  /**
   * Debit − credit over the batch's journals (JB-01). Optional: a database that
   * has not applied JB-01 does not send it, and the list then shows a dash
   * rather than a computed zero.
   */
  difference?: number
  /** Derived from `posting_batch_review` (JB-01). Absent until JB-01 is applied. */
  reviewState?: BatchReviewState
}

/**
 * The review state of a posting batch. DERIVED, never stored on the batch:
 * no review row → PREPARED; otherwise the outcome of the LATEST review row.
 * `posting_batch.status_code` stays POSTED throughout.
 */
export type BatchReviewState = 'PREPARED' | 'REVIEWED' | 'FLAGGED'
export type BatchReviewOutcome = 'REVIEWED' | 'FLAGGED'

export interface BatchPeriodBreakdown {
  periodId: string | null
  periodName: string | null
  startDate: string | null
  endDate: string | null
  statusCode: string | null
  locked: boolean
  entryCount: number
  totalDebit: number
  totalCredit: number
  difference: number
}

export interface BatchBankFigures {
  bankAccountId: string
  accountCode: string
  currency: string | null
  opening: number
  activity: number
  closing: number
}

export interface BatchReviewEntry {
  id: string
  outcome: BatchReviewOutcome
  note: string | null
  ruleApplied: string
  reviewedBy: string | null
  reviewedAt: string
}

export interface UnbalancedJournal {
  journalId: string
  journalNumber: string
  debit: number
  credit: number
  difference: number
}

/** `fn_mfin_batch_review_summary` (JB-01). Every figure is the server's. */
export interface BatchReviewSummary {
  batchId: string
  batchNumber: string
  batchDate: string
  sourceModuleCode: string | null
  /** `posting_batch.status_code` — POSTED; the review never changes it. */
  postingStatus: string
  currency: string | null
  entryCount: number
  totalDebit: number
  totalCredit: number
  difference: number
  unbalancedJournalCount: number
  unbalancedJournals: UnbalancedJournal[]
  periods: BatchPeriodBreakdown[]
  periodCount: number
  mixedPeriods: boolean
  /** Every period the batch touches is no longer OPEN / FUTURE_OPEN. */
  periodsClosed: boolean
  bank: BatchBankFigures[]
  /** Sums over bank accounts in the book's functional currency only. */
  bankOpening: number
  bankActivity: number
  bankClosing: number
  reviewState: BatchReviewState
  reviews: BatchReviewEntry[]
  readyForReview: boolean
  blockers: string[]
  callerCanApprove: boolean
  /** True when the caller created every journal — maker-checker bars them. */
  callerCreatedEveryJournal: boolean
}

/**
 * `book_type` on `mfin.accounting_book`. Confirmed applied 2026-10-31:
 * `chk_mfin_accounting_book_type` (`mfin_p2_06_book_type_normalization_PROPOSED.sql`) enforces
 * exactly these two values in production — see `supabase/ats-adoption/live-snapshots/C16_DRIFT.md`
 * row 28. Before that constraint, this column was free text (confirmed read-only: `PRIMARY` x4,
 * `'DTS LLC'` x1, `'LEDGER'` x1); it is a closed, real vocabulary now, not a guess.
 */
export type MfinBookType = 'PRIMARY' | 'SECONDARY'

/**
 * The ONE shared display label for `book_type`, everywhere a book is shown: the Accounting Books
 * list, Journal Entries' book column and detail, the manual journal's book picker, and report
 * headers/filters. A second, local copy of this map in any of those files is exactly the drift
 * this constant exists to prevent.
 */
export const MFIN_BOOK_TYPE_LABELS: Record<MfinBookType, string> = { PRIMARY: 'Primary', SECONDARY: 'Secondary' }

function isMfinBookType(value: string | null): value is MfinBookType {
  return value === 'PRIMARY' || value === 'SECONDARY'
}

/** The friendly label for a book type, or the raw value unchanged if it is ever something else
 * (a legacy row predating the 2026-10-31 constraint, or a future third value) — never silently
 * dropped. `null` only when there is no book type at all. */
export function mfinBookTypeLabel(bookType: string | null): string | null {
  if (bookType === null) return null
  return isMfinBookType(bookType) ? MFIN_BOOK_TYPE_LABELS[bookType] : bookType
}

/** "<book_code> · Primary" — the one composed form used wherever a book is shown as a single
 * reference (not already sitting beside its own dedicated type column). Falls back to the code
 * alone when the type has not resolved (or does not exist) yet. */
export function mfinFormatBookWithType(bookCode: string, bookType: string | null): string {
  const label = mfinBookTypeLabel(bookType)
  return label ? `${bookCode} · ${label}` : bookCode
}

/**
 * An accounting book. Live table: `accounting_book`.
 *
 * ⚠️ NOT master-data-shaped, which is why it is a record type of its own rather
 *    than a `MasterDataDescriptor`. `functional_currency_code` is the currency
 *    every figure reported against this book is expressed in — the one
 *    authoritative currency source the live schema actually gives us.
 */
export interface AccountingBookRecord {
  id: string
  organizationId: number
  /**
   * FK → `legal_entity`.
   *
   * ⚠️ A UUID STRING, NOT A NUMBER — the same correction `MfinPartyProfile`
   *    already carries. `legal_entity.id` is a uuid, and a numeric type here
   *    silently truncates every key it touches.
   */
  legalEntityId: string | null
  bookCode: string
  bookName: string
  /** `book_type` — `MfinBookType`, confirmed applied 2026-10-31. See the type's own comment. */
  bookType: MfinBookType | null
  functionalCurrencyCode: string | null
  /** FK → `fiscal_calendar` (uuid, as above). */
  fiscalCalendarId: string | null
  active: boolean
}

// ── chart_of_accounts → account ──────────────────────────────────────────────

/**
 * ⚠️ TWO TABLES, AND THE SECOND ONE IS A TREE.
 *
 * `chart_of_accounts` is the chart HEADER — one per legal entity, carrying the
 * tenant. `account` holds the accounts in it, and `parent_account_id` means the
 * accounts nest: a chart is not a list, it is a hierarchy with a header.
 *
 * This used to be a single flat `'chart-of-accounts'` master-data kind, which
 * could represent neither half — it could not say which chart an account
 * belonged to, and it could not say which account another account rolled up
 * into. The live columns settle it, and the flat kind is gone so nothing can
 * claim the shape again.
 */
export interface ChartOfAccountsRecord {
  id: string
  organizationId: number
  /** FK → `legal_entity`. A chart belongs to an entity, not just to a tenant. */
  legalEntityId: string | null
  coaCode: string
  coaName: string
  active: boolean
}

export interface AccountRecord {
  id: string
  /** FK → `chart_of_accounts`. ⚠️ This is where the account's TENANT comes from. */
  chartOfAccountsId: string
  /** Self-referencing. Null at the top of the tree. */
  parentAccountId: string | null
  accountCode: string
  accountName: string
  /** `account_type_code` — asset/liability/…, the source's own word. Not interpreted. */
  accountTypeCode: string | null
  /** `normal_balance_code` — DEBIT/CREDIT, the source's own word. */
  normalBalanceCode: string | null
  /**
   * `allow_posting` — may entries post directly to this account?
   *
   * ⚠️ THREE-VALUED. Null is "not recorded", which is not "no" — the same
   *    distinction `is_1099` carries on the vendor screen. A header account that
   *    nobody has classified must not render as one that is forbidden to post.
   */
  allowPosting: boolean | null
  /**
   * The rest of `account_posting_semantics_chk`, added by
   * `20260923100000_mfin_oob_foundation.sql`.
   *
   * ⚠️ THREE-VALUED ON THE WAY OUT, like `allowPosting`, and for a different
   *    reason: the columns are NOT NULL in the database, so a live row always
   *    carries a boolean. Null here means the ROW DID NOT CARRY THE COLUMN --
   *    a database that predates that migration -- which the screen renders as
   *    "Not recorded" rather than as a confident "No".
   *
   * ⚠️ `controlAccount` IS NOT `!allowPosting`. A header takes no posting from
   *    anyone; a control account takes postings from a subledger and only from a
   *    subledger. Deriving one from the other labelled every group header a
   *    control account and no real control account at all, which is why the
   *    database design carries them as separate columns. See
   *    `account-semantics.ts`.
   */
  allowManualPosting: boolean | null
  controlAccount: boolean | null
  /** The seven "a posting here must name this" flags. See `accountDimensionFields()`. */
  customerRequired: boolean | null
  vendorRequired: boolean | null
  projectRequired: boolean | null
  departmentRequired: boolean | null
  resourceRequired: boolean | null
  taxCodeRequired: boolean | null
  reconciliationRequired: boolean | null
  active: boolean
}

// ── document_sequence ────────────────────────────────────────────

/**
 * A document numbering scheme. Live table: `document_sequence`.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ IT HAS NO CODE AND NO NAME, SO IT CANNOT USE THE FLAT EDITOR.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The live columns are `document_type_code`, `fiscal_year_id`, `prefix`,
 * `suffix`, `next_number`, `padding_length` and `reset_frequency`. There is no
 * `sequence_code` and no `sequence_name`.
 *
 * The shared master-data screen requires both: it renders a required Name field
 * and puts `code` and `name` in the payload. Keeping this collection on that
 * screen would have meant inventing a name column — a user typing into a field
 * with nowhere to go, and an insert that fails on a column the table does not
 * have. So it becomes its own screen, exactly as Tax Rates, Code Lists, Fiscal &
 * Periods and Accounting Books each did when the schema proved the flat editor
 * could not express them.
 *
 * ⚠️ Nothing here derives what a generated number LOOKS like. Prefix, suffix and
 *    padding are displayed as stored; assembling them into a specimen number
 *    would be implementing the numbering rule from assumptions, and the order
 *    and separator are not established anywhere.
 */
export interface DocumentSequenceRecord {
  id: string
  organizationId: number
  legalEntityId: string | null
  /** `document_type_code` — which kind of document this numbers. The natural key. */
  documentTypeCode: string
  /**
   * FK → `fiscal_year`.
   *
   * ⚠️ NULL MAKES THE SEQUENCE UNUSABLE, whatever this column's nullability
   *    allows. `fn_mfin_issue_document_number` matches `ds.fiscal_year_id =
   *    p_fiscal_year_id` EXACTLY, `NULL = <uuid>` is NULL rather than true, and
   *    the function deliberately has no fallback — *"a silent fallback issues
   *    numbers from the wrong series, which is worse than refusing"*.
   *
   *    The earlier note here read "null for a sequence that does not reset per
   *    year", which described an arrangement the issuing function cannot
   *    honour. A row saved that way displays as a healthy ACTIVE scheme and
   *    numbers no document, ever.
   */
  fiscalYearId: string | null
  prefix: string | null
  suffix: string | null
  nextNumber: number | null
  paddingLength: number | null
  /** `reset_frequency` — the source's own word. Not interpreted. */
  resetFrequency: string | null
  active: boolean
}

export interface GeneralLedgerRow {
  id: string
  entryDate: string
  entryNumber: string
  accountCode: string
  accountName: string
  description: string | null
  debit: number
  credit: number
  /** Running balance where the source provides one; null when it does not. */
  balance: number | null
}

// ── Reporting ────────────────────────────────────────────────────────────────

/**
 * A report result, in one shape for every report.
 *
 * ⚠️ NO FORMULAS LIVE IN THE FRONTEND. A report is columns and rows the backend
 *    computed. Deriving a Trial Balance or an Income Statement client-side would
 *    be implementing accounting from assumptions, which is exactly what this
 *    contract exists to prevent.
 */
export interface ReportColumn {
  key: string
  label: string
  align?: 'left' | 'right'
  /** Rendered as money when true. */
  money?: boolean
}

export interface ReportRow {
  key: string
  cells: Record<string, string | number | null>
  /** Rendered with emphasis — subtotals and totals the backend marked. */
  emphasis?: boolean
  /** Indent level for hierarchical statements. */
  depth?: number
}

export interface ReportResult {
  columns: ReportColumn[]
  rows: ReportRow[]
  /** What the backend says this covers, for the header. */
  caption?: string
  notConnected?: boolean
  /** ISO 4217 code for this report's money columns. See `MfinPage.currency`. */
  currency?: string | null
}

export interface ReportQuery {
  asOf?: string
  dateFrom?: string
  dateTo?: string
  /**
   * ⚠️ Wire names, and display handles rather than column claims — see
   *    `JournalEntryRecord.bookCode`. Free text on screen today, because there is
   *    no readable source of books or periods to pick from.
   */
  bookCode?: string
  periodCode?: string
}

/** An unconnected report. The honest default. */
export function pendingReport(): ReportResult {
  return { columns: [], rows: [], notConnected: true }
}

// ── Dashboard ────────────────────────────────────────────────────────────────

/**
 * The Dashboard's figures, computed by `mfin.fn_mfin_dashboard_summary`.
 *
 * ⚠️ EVERY FIGURE IS THE SERVER'S. The screen formats; it does not add up.
 *    Receivables and payables are the outstanding balances of posted AR / AP
 *    invoices; the cash position is the general-ledger balance of the bank and
 *    cash accounts; revenue and expenses are this month's posted GL movement.
 *    All in `currency`, the functional currency of the organization's primary
 *    accounting book.
 */
export interface DashboardSummary {
  /** True when no backend answered — every figure below is then meaningless. */
  notConnected?: boolean
  /** False when the organization has no accounting book yet (MFIN not set up). */
  setUp?: boolean
  currency?: string | null
  asOf?: string
  totalReceivables: number
  overdueReceivables: number
  totalPayables: number
  overduePayables: number
  netOperatingPosition: number
  cashPosition: number | null
  revenueThisMonth: number
  expensesThisMonth: number
  /** Six calendar months, oldest first: receipts in, payments out. */
  cashFlow: { month: string; label: string; inflow: number; outflow: number }[]
  /** Outstanding receivables by days past due. Keys and labels are the server's. */
  receivablesAgeing: { key: string; label: string; amount: number; count: number }[]
  counts: { customers: number; vendors: number; openInvoices: number; openBills: number; documents: number }
}

/** A dashboard that could not be computed. Zeros here are NOT measurements. */
export function pendingDashboard(): DashboardSummary {
  return {
    notConnected: true, setUp: false, currency: null,
    totalReceivables: 0, overdueReceivables: 0, totalPayables: 0, overduePayables: 0,
    netOperatingPosition: 0, cashPosition: null, revenueThisMonth: 0, expensesThisMonth: 0,
    cashFlow: [], receivablesAgeing: [],
    counts: { customers: 0, vendors: 0, openInvoices: 0, openBills: 0, documents: 0 },
  }
}

/**
 * Whether the organization has the default data MFIN needs (`fn_mfin_setup_status`).
 * `missing` names what is absent in words a user can act on.
 */
export interface MfinSetupStatus {
  organizationId: number
  entitled: boolean
  ready: boolean
  functionalCurrency: string | null
  missing: string[]
  /** True when this user may run "Set up MFIN" (`fn_mfin_setup_organization`). */
  canSetUp: boolean
}

// ── Documents ────────────────────────────────────────────────────────────────

/**
 * A folder in the Document Vault. Table: `mfin.document_folder`.
 *
 * ⚠️ NOT LIVE-VERIFIED. An earlier note here said it was; it was not. As of
 *    2026-10-23 none of `document_folder`, `document` or `document_link` exists
 *    in production (the owner checked read-only). The shape came from the MFIN
 *    source and docs/new-database-onboarding/06_mfin_tables.sql, which does not
 *    match production for these tables. They are created by the proposed
 *    `mfin_c10_01_document_vault_PROPOSED.sql` in this shape; until that is
 *    applied, they do not exist.
 *
 * ⚠️ It is a fiscal filing structure, not a free-form tree.
 *    `folder_type_code`, `fiscal_year_id` and `quarter_number` say so: folders
 *    are organised by period as much as by name. An earlier revision of this
 *    contract proposed redesigning the vault away from folders entirely; the
 *    schema settles it the other way.
 */
export interface DocumentFolderRecord {
  id: string
  organizationId: number
  /** Self-referencing. A folder tree, genuinely. */
  parentFolderId: string | null
  name: string
  /** `folder_type_code`. The source's own word. */
  folderTypeCode: string | null
  /** FK → `fiscal_year`, and the quarter within it. Filing structure, not decoration. */
  fiscalYearId: string | null
  quarterNumber: number | null
  active: boolean
  /**
   * ⚠️ NOT A LIVE COLUMN. Derived by the server for the folder chip.
   *
   * The count is the source's own and never computed from the rows on screen —
   * the table shows one page and the folder holds all of it.
   */
  documentCount: number
}

/**
 * One document. Table: `mfin.document` (proposed in C10, not live yet; see
 * DocumentFolderRecord). C10 adds `legal_entity_id` and soft-delete fields
 * (`deleted_by` / `deleted_at` / `delete_reason`); `fn_mfin_document_list`
 * returns them as extra keys alongside this shape.
 *
 * ⚠️ `objectPath` is a Storage object path, not a URL. Nothing in the frontend
 *    turns it into one: signing a Storage path is a server operation, and a
 *    component that guessed at a public URL would be guessing at whether these
 *    files are public.
 */
export interface DocumentRecord {
  id: string
  organizationId: number
  documentFolderId: string | null
  objectPath: string | null
  /** `file_name` / `mime_type` / `file_size` / `checksum`. */
  name: string
  mimeType: string | null
  fileSize: number | null
  checksum: string | null
  documentTypeCode: string | null
  /** `document_date` — the date the DOCUMENT is dated, not when it was uploaded. */
  documentDate: string | null
  uploadedBy: string | null
  uploadedAt: string
  active: boolean
  /**
   * What this document is attached to. Table: `mfin.document_link` (proposed in C10).
   *
   * ⚠️ AN ARRAY, BECAUSE THE TABLE IS A LINK TABLE. This was a single
   *    display string, which could represent exactly one attachment and could not
   *    say what kind of record it was. `document_link` is
   *    `(document_id, related_record_type, related_record_id)` — many per
   *    document, each naming its own record type.
   */
  links: DocumentLinkRecord[]
}

/** One row of `document_link`. */
export interface DocumentLinkRecord {
  id: string
  documentId: string
  /**
   * `related_record_type`: the linked record's table name. C10 allows
   * 'ar_invoice', 'ap_invoice', 'receipt', 'payment', 'bank_statement',
   * 'bank_reconciliation' and 'journal_entry'. ('vendor', which the MFIN source
   * also used, is not among them.)
   */
  relatedRecordType: string
  relatedRecordId: string
  active: boolean
}

// ── Administration master data ───────────────────────────────────────────────

/**
 * The shape every simple master-data screen shares.
 *
 * Currencies, payment terms, code lists, tax categories, legal entities,
 * locations, books, accounts, periods, tax regimes/jurisdictions/rates and
 * projects are all "a code, a name, some type-specific columns, a status". One
 * framework configured per type beats fourteen near-identical implementations,
 * and `extra` is where a type's own fields live without widening this type.
 */
export interface MasterDataRecord {
  id: string
  code: string
  name: string
  description: string | null
  active: boolean
  /** Type-specific columns, rendered from the descriptor's column list. */
  extra: Record<string, string | number | boolean | null>
}

export type MasterDataInput = Omit<MasterDataRecord, 'id'>

/** Identifies which master-data collection an operation addresses. */
/**
 * ⚠️ THE COLLECTIONS THAT STILL FIT THE FLAT MASTER-DATA FRAMEWORK.
 *
 * Four kinds have been REMOVED from this union because the live schema proved
 * the shared `code / name / description / active` editor cannot express them:
 *
 *   · `fiscal-period`  → a three-level hierarchy (fiscal_calendar → fiscal_year
 *                        → accounting_period). See `FiscalCalendarRecord` below.
 *   · `code-list`      → a parent with a child collection (code_list → code_value).
 *   · `tax-rate`       → effective-dated, and carries no code or name at all.
 *   · `accounting-book`→ its own record type; see `AccountingBookRecord`.
 *
 * Each has a dedicated contract and screen. Leaving them in this union would
 * have let a flat editor keep claiming it could edit them.
 */
/**
 * ⚠️ TWO MORE KINDS LEFT THIS UNION WHEN THE LIVE COLUMNS ARRIVED.
 *
 *   · `chart-of-accounts` → `chart_of_accounts` (header) + `account` (a tree).
 *                           One flat list could express neither half. See
 *                           `ChartOfAccountsRecord` above.
 *   · `document-sequence` → `document_sequence` has NO code and NO name column.
 *                           The flat editor requires both. See
 *                           `DocumentSequenceRecord` above.
 *
 * Both keep their route, their component key and their interface code — those
 * are database registrations, and this was a frontend modelling error.
 */
export type MasterDataKind =
  | 'project'
  | 'legal-entity'
  | 'location'
  | 'tax-regime'
  | 'tax-jurisdiction'
  | 'tax-category'
  | 'currency'
  | 'payment-term'
  | 'service-item'

// ── Fiscal calendar → fiscal year → accounting period ────────────────────────

/**
 * ⚠️ THREE LIVE TABLES, ONE SCREEN. The flat treatment was proven wrong.
 *
 * `fiscal_calendar` → `fiscal_year` → `accounting_period`. A period belongs to a
 * year belongs to a calendar, and that nesting is the whole point of the domain:
 * "is this period open?" is a different question at each level. A single
 * `code / name / description / active` list could express none of it.
 *
 * ⚠️ `status_code` and `status` are DIFFERENT COLUMNS on the live tables, and the
 *    difference matters. `status` is the row's active flag, the same as every
 *    other table here. `status_code` is the OPEN/CLOSED accounting state, and it
 *    is carried as an uninterpreted string: whether a closed period may be
 *    reopened, and who may do it, is period-close workflow that no column proves.
 */
export interface FiscalCalendarRecord {
  id: string
  organizationId: number
  /** FK → `legal_entity`. A calendar belongs to an entity, not just a tenant. */
  legalEntityId: string | null
  calendarCode: string
  calendarName: string
  /** The month (1–12) and day the fiscal year opens on. */
  yearStartMonth: number | null
  yearStartDay: number | null
  active: boolean
}

export interface FiscalYearRecord {
  id: string
  fiscalCalendarId: string
  fiscalYearName: string
  /** Calendar dates, `YYYY-MM-DD`. */
  startDate: string | null
  endDate: string | null
  /** OPEN / CLOSED — the source's own word. Not interpreted. */
  statusCode: string | null
  openedAt: string | null
  closedAt: string | null
  active: boolean
}

export interface AccountingPeriodRecord {
  id: string
  fiscalYearId: string
  /** `period_number` — 1..12, or 1..13 for a calendar with an adjustment period. */
  periodNumber: number | null
  periodName: string
  startDate: string | null
  endDate: string | null
  statusCode: string | null
  openedAt: string | null
  closedAt: string | null
  active: boolean
}

// ── Code list → code value ───────────────────────────────────────────────────

/**
 * ⚠️ A PARENT AND A CHILD COLLECTION. The flat treatment was proven wrong.
 *
 * `code_list` holds the list; `code_value` holds its members. A screen that edits
 * only the parent lets a user create "Payment Methods" and never put anything in
 * it — which is the one thing a code list is for.
 */
/**
 * ⚠️ NO `organizationId`, AND ITS ABSENCE IS THE WHOLE DESIGN.
 *
 * `code_list` is a GLOBAL definition table — the live columns are `id`,
 * `list_code`, `list_name`, `status` and the audit columns, with no
 * `organization_id` anywhere. Every tenant sees the same list definitions and no
 * tenant may create, edit or delete one; the Stage 1 migration gave it a
 * read-only policy and revoked write access from `authenticated`.
 *
 * This field used to be here, and it was wrong twice over: it asserted a column
 * that does not exist (so a select naming it would have rejected the whole
 * query), and it implied a per-tenant list definition, which would have made
 * `code_value` scoped through its list — and since every tenant's values hang
 * off the SAME list rows, that would have shown every tenant's values to every
 * other tenant. `code_value` carries its own `organization_id` for exactly this
 * reason.
 */
export interface CodeListRecord {
  id: string
  listCode: string
  listName: string
  active: boolean
}

export interface CodeValueRecord {
  id: string
  codeListId: string
  organizationId: number
  valueCode: string
  valueLabel: string
  /** `display_order` — the order the values are offered in. The list's own, not ours. */
  displayOrder: number | null
  active: boolean
}

// ── Tax ──────────────────────────────────────────────────────────────────────

/**
 * A tax rate. Live table: `tax_rate`.
 *
 * ⚠️ EFFECTIVE-DATED, AND IT CARRIES NO CODE OR NAME.
 *
 * This was modelled as `code / name / rate / active`, which is wrong twice over:
 * two of those columns do not exist, and the two that decide which rate applies
 * — `effective_from` / `effective_to` — were missing entirely. A rate is
 * identified by WHAT it taxes (category), WHERE (jurisdiction) and WHEN.
 *
 * ⚠️ `effectiveTo: null` means "still in force", not "missing". A screen that
 *    renders it as blank rather than as an open end is stating the wrong fact.
 */
export interface TaxRateRecord {
  id: string
  /** FK → `tax_category`. */
  taxCategoryId: string | null
  /** FK → `tax_jurisdiction`. */
  taxJurisdictionId: string | null
  /**
   * `rate_percent` — a PERCENTAGE, per the column name: 12.5 means 12.5%.
   *
   * ⚠️ The old generic `rate` column was deliberately unlabelled because nothing
   *    established whether it held 12.5 or 0.125. `rate_percent` settles it, and
   *    this is one of the few places the live schema removed an ambiguity rather
   *    than adding a field.
   */
  ratePercent: number | null
  /** Calendar dates. `effectiveTo` null means open-ended. */
  effectiveFrom: string | null
  effectiveTo: string | null
  active: boolean
}


// ── What the structured screens submit ───────────────────────────────────────

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * ⚠️ WHAT IS MISSING FROM THESE TYPES IS THE DESIGN. READ BEFORE ADDING A FIELD.
 * ═════════════════════════════════════════════════════════════════════════════
 *
 * Each of these is the WRITABLE half of its record, and three kinds of field are
 * deliberately absent from all of them:
 *
 *   1. `id` — server-owned.
 *
 *   2. `organizationId` — on a DIRECT table the gateway supplies it from the
 *      authenticated session, so a form cannot name a tenant. On a PARENT-owned
 *      table (`account`, `fiscal_year`, `accounting_period`, `tax_rate`) the
 *      column does not exist at all and the tenant is derived through the
 *      foreign key, which IS in the input because choosing the parent is the
 *      user's decision.
 *
 *   3. The OPEN/CLOSE state — `statusCode`, `openedAt`, `closedAt` on
 *      `FiscalYearInput` and `AccountingPeriodInput`. See the warning on those
 *      two types; this is the one exclusion that is a business rule rather than
 *      a mechanical one.
 */

/**
 * A value in a code list.
 *
 * ⚠️ `codeListId` IS the parent and is required. `code_value` carries its own
 *    `organization_id` (the gateway supplies it) — it is NOT scoped through the
 *    list, because `code_list` is global and every tenant's values hang off the
 *    same list rows.
 */
export interface CodeValueInput {
  codeListId: string
  valueCode: string
  valueLabel: string
  /** `display_order` — the order the values are offered in. Null when unset. */
  displayOrder: number | null
  active: boolean
}

export interface AccountingBookInput {
  legalEntityId: string | null
  bookCode: string
  bookName: string
  bookType: MfinBookType | null
  functionalCurrencyCode: string | null
  fiscalCalendarId: string | null
  active: boolean
}

export interface ChartOfAccountsInput {
  legalEntityId: string | null
  coaCode: string
  coaName: string
  active: boolean
}

/**
 * An account in a chart.
 *
 * ⚠️ `chartOfAccountsId` is where this row's TENANT comes from — `account` has no
 *    `organization_id`. Re-pointing it at a chart in another organization is the
 *    inherited-table tenant escape, which the UPDATE policy's write-side check
 *    refuses.
 *
 * ⚠️ `allowPosting` stays three-valued on the way IN as well as out. A form that
 *    collapsed "not recorded" to false on save would quietly classify every
 *    unclassified account the first time somebody edited its name.
 */
export interface AccountInput {
  chartOfAccountsId: string
  parentAccountId: string | null
  accountCode: string
  accountName: string
  accountTypeCode: string | null
  normalBalanceCode: string | null
  allowPosting: boolean | null
  /**
   * ⚠️ PLAIN BOOLEANS ON THE WAY IN, unlike the record's nullable reads.
   *
   *    All nine columns are NOT NULL in the database (`control_account` and the
   *    six dimension flags default false, `allow_manual_posting` defaults true).
   *    A form cannot offer "not recorded" for a value the column will not store,
   *    so the input type does not let it try.
   *
   * ⚠️ The combination must satisfy `account_posting_semantics_chk`. The form
   *    keeps it there with `normaliseAccountSemantics()`; the constraint remains
   *    the authority.
   */
  allowManualPosting: boolean
  controlAccount: boolean
  customerRequired: boolean
  vendorRequired: boolean
  projectRequired: boolean
  departmentRequired: boolean
  resourceRequired: boolean
  taxCodeRequired: boolean
  reconciliationRequired: boolean
  active: boolean
}

export interface FiscalCalendarInput {
  legalEntityId: string | null
  calendarCode: string
  calendarName: string
  yearStartMonth: number | null
  yearStartDay: number | null
  active: boolean
}

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ NO `statusCode`, NO `openedAt`, NO `closedAt`. THIS IS THE POINT.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Those three columns ARE on the live table and ARE displayed on the screen. They
 * are absent HERE because opening and closing a fiscal year is period-close
 * workflow, and the schema establishes none of it: not the status vocabulary, not
 * whether a closed year may be reopened, not who may do it, and not whether
 * closing a year closes the periods inside it.
 *
 * A form field for `statusCode` would let a user type CLOSED into a text box and
 * would look exactly like closing the year — with none of the things closing a
 * year is supposed to do. That is worse than having no button, because it
 * appears to work. `openedAt` / `closedAt` are the server's record of when the
 * transition happened and are nobody's to type.
 *
 * Displaying them read-only and refusing to write them is the honest position
 * until the workflow is specified.
 */
export interface FiscalYearInput {
  fiscalCalendarId: string
  fiscalYearName: string
  /** Calendar dates, `YYYY-MM-DD`. */
  startDate: string | null
  endDate: string | null
  active: boolean
}

/** Same exclusion, same reason — see `FiscalYearInput`. */
export interface AccountingPeriodInput {
  fiscalYearId: string
  periodNumber: number | null
  periodName: string
  startDate: string | null
  endDate: string | null
  active: boolean
}

/**
 * A tax rate.
 *
 * ⚠️ BOTH KEYS ARE REQUIRED AND THEY MUST AGREE. `tax_rate` has no
 *    `organization_id`: its tenant is resolved through the category's regime AND
 *    the jurisdiction's regime, and the RLS policy admits the row only when both
 *    resolve to the SAME organization. A pair that spans two tenants is refused
 *    by the database, and an existing mismatched row is visible to neither of
 *    them.
 *
 *    They are `string | null` rather than `string` because the COLUMN is
 *    nullable; the screen requires both, and a null half resolves to no owner at
 *    all — so the database refuses that too.
 */
export interface TaxRateInput {
  taxCategoryId: string | null
  taxJurisdictionId: string | null
  /** `rate_percent` — a percentage: 12.5 means 12.5%. */
  ratePercent: number | null
  effectiveFrom: string | null
  /** Null means open-ended — "still in force", not "missing". */
  effectiveTo: string | null
  active: boolean
}

export interface DocumentSequenceInput {
  legalEntityId: string | null
  documentTypeCode: string
  fiscalYearId: string | null
  prefix: string | null
  suffix: string | null
  /**
   * `next_number` — the counter the next document takes.
   *
   * ⚠️ SETTABLE ON CREATE, AND THE SCREEN MAKES IT READ-ONLY ON EDIT. Choosing
   *    where numbering starts is a legitimate setup decision. Moving the counter
   *    BACKWARDS on a live sequence is how two invoices end up with the same
   *    number, which is a genuine accounting problem rather than a UI one — and
   *    nothing in the schema prevents it. The restriction is the screen's, and it
   *    is deliberate.
   */
  nextNumber: number | null
  paddingLength: number | null
  /** `reset_frequency` — the source's own word. Not interpreted. */
  resetFrequency: string | null
  active: boolean
}

// ── The gateway ──────────────────────────────────────────────────────────────

/**
 * Everything MFIN's screens need beyond the money workspace, in one interface.
 *
 * One gateway rather than fourteen service files: these operations share a
 * lifecycle (they all arrive together when the schema is settled), they share a
 * transport, and splitting them would multiply the number of places a future
 * implementation has to be registered without making any screen simpler.
 *
 * The existing `MfinFinanceGateway` (vendor/finance-contract.ts) is unchanged and
 * still serves the four ported money screens. This is its sibling, not its
 * replacement.
 */
/** What the vault's upload form collects. The organization is bound by the gateway, not passed here. */
export interface DocumentUploadInput {
  file: File
  /** Null files the document with no folder. */
  folderId: string | null
  /**
   * REQUIRED. `fn_mfin_document_register` refuses a document with no type code, so the
   * upload form must collect one; before this was required the form sent none and every
   * upload failed after the file had already been stored.
   */
  documentTypeCode: string
  /** ISO date the document is dated (not the upload date). */
  documentDate: string | null
  /** The kind of record this document is attached to. Omitted or `'none'` leaves it unlinked. */
  entityType?: DocumentEntityType
  /** The attached record's id. Required with an entity type, and empty without one. */
  entityId?: string | null
}

/**
 * The record kinds a document can be attached to — exactly the kinds
 * `fn_mfin_document_vault_limits().entityTypes` accepts. The upload form offers only the
 * kinds it can list records for; the others stay valid here so a later screen can use them.
 */
export type DocumentEntityType =
  | 'none' | 'ar_invoice' | 'ap_invoice' | 'receipt' | 'payment'
  | 'bank_statement' | 'bank_reconciliation' | 'journal_entry'

export interface DocumentFolderInput {
  name: string
  /** An upper-case code such as GENERAL or TAX. Blank means GENERAL. */
  folderTypeCode: string | null
}

export interface MfinDataGateway {
  // Money In
  listCustomers(query: MfinListQuery): Promise<MfinPage<CustomerRecord>>
  getCustomer(id: string): Promise<CustomerRecord | null>
  createCustomer(input: CustomerInput): Promise<{ id: string }>
  updateCustomer(id: string, input: CustomerInput): Promise<{ id: string }>

  listReceipts(direction: 'in' | 'out', query: MfinListQuery): Promise<MfinPage<ReceiptRecord>>
  listCollections(query: MfinListQuery): Promise<MfinPage<CollectionsRow>>
  getCollectionsSummary(query: MfinListQuery): Promise<CollectionsSummary>

  // Money Out
  listVendors(query: MfinListQuery): Promise<MfinPage<VendorRecord>>
  getVendor(id: string): Promise<VendorRecord | null>
  createVendor(input: VendorInput): Promise<{ id: string }>
  updateVendor(id: string, input: VendorInput): Promise<{ id: string }>

  listExpenses(query: MfinListQuery): Promise<MfinPage<ExpenseRecord>>

  // Accounting
  listJournalEntries(query: MfinListQuery): Promise<MfinPage<JournalEntryRecord>>
  getJournalEntry(id: string): Promise<JournalEntryRecord | null>
  listPostingBatches(query: MfinListQuery): Promise<MfinPage<PostingBatchRecord>>
  getPostingBatch(id: string): Promise<PostingBatchRecord | null>
  /** Null when the batch is not visible, or JB-01 is not connected. */
  getBatchReviewSummary(id: string): Promise<BatchReviewSummary | null>
  queryGeneralLedger(query: MfinListQuery): Promise<MfinPage<GeneralLedgerRow>>

  // Reporting — one operation, the report named by key
  runReport(reportKey: string, query: ReportQuery): Promise<ReportResult>

  // Dashboard and setup
  getDashboardSummary(query: ReportQuery): Promise<DashboardSummary>
  /** Null when readiness cannot be read (no backend, or no grant to read it). */
  getMfinSetupStatus(): Promise<MfinSetupStatus | null>
  /** Creates whatever default data the organization is missing. Idempotent. */
  setUpMfin(): Promise<Record<string, unknown>>

  // Documents
  /**
   * ⚠️ Returns a PAGE, not a bare array.
   *
   * It used to return `DocumentFolderRecord[]`, which is the one read in the
   * gateway with no way to say "not connected" — so an unwired vault rendered
   * "No folders to show yet." (a claim that there are none) directly above a
   * table saying it was not connected to a data source (a claim that we cannot
   * know). Two contradictory statements about one source, one paragraph apart.
   *
   * `MfinPage` costs nothing here and closes the last hole in that discipline.
   */
  listDocumentFolders(): Promise<MfinPage<DocumentFolderRecord>>
  listDocuments(folderId: string | null, query: MfinListQuery): Promise<MfinPage<DocumentRecord>>
  /**
   * Stores a file in the vault and registers it. Live only for a user with CREATE
   * on MFIN_DOC_VAULT; the database re-checks the grant on the registration.
   */
  uploadDocument(input: DocumentUploadInput): Promise<{ documentId: string }>
  /** Creates a top-level folder. Live only for a user with CREATE on MFIN_DOC_VAULT. */
  createDocumentFolder(input: DocumentFolderInput): Promise<{ folderId: string }>
  /** A short-lived link to a stored file. Live only for a user with DOWNLOAD. */
  createDocumentDownloadUrl(objectPath: string): Promise<string>

  // Administration master data
  // ── The collections that outgrew the flat framework ────────────────────────
  //
  // ⚠️ Each is here because the LIVE schema proved the shared master-data editor
  //    cannot express it — a hierarchy, a parent/child pair, or an effective-dated
  //    row with no code. They are separate operations rather than more
  //    `MasterDataKind` values so that the flat screen cannot claim them.
  listFiscalCalendars(query: MfinListQuery): Promise<MfinPage<FiscalCalendarRecord>>
  listFiscalYears(fiscalCalendarId: string, query: MfinListQuery): Promise<MfinPage<FiscalYearRecord>>
  listAccountingPeriods(fiscalYearId: string, query: MfinListQuery): Promise<MfinPage<AccountingPeriodRecord>>

  listCodeLists(query: MfinListQuery): Promise<MfinPage<CodeListRecord>>
  listCodeValues(codeListId: string, query: MfinListQuery): Promise<MfinPage<CodeValueRecord>>

  listTaxRates(query: MfinListQuery): Promise<MfinPage<TaxRateRecord>>

  listAccountingBooks(query: MfinListQuery): Promise<MfinPage<AccountingBookRecord>>

  /** The chart header, then the accounts in one chart. See `ChartOfAccountsRecord`. */
  listChartsOfAccounts(query: MfinListQuery): Promise<MfinPage<ChartOfAccountsRecord>>
  listAccounts(chartOfAccountsId: string, query: MfinListQuery): Promise<MfinPage<AccountRecord>>

  listDocumentSequences(query: MfinListQuery): Promise<MfinPage<DocumentSequenceRecord>>

  // ── Writing the structured collections ─────────────────────────────────────
  //
  // ⚠️ THERE IS NO `createCodeList` AND NO `updateCodeList`, AND NO DELETE FOR
  //    ANYTHING. Both absences are deliberate and neither is an oversight.
  //
  //    `code_list` is a GLOBAL definition table with no tenant column; Stage 1
  //    RLS gave it a read policy and revoked write access from `authenticated`.
  //    Its VALUES are tenant data and are writable — that asymmetry is the whole
  //    shape of the Code Lists screen.
  //
  //    `currency` is the same and has no write path either.
  //
  //    DELETE is absent because the product has no delete workflow: every one of
  //    these collections carries an Active/Inactive status, which is very likely
  //    the intended retirement path, and what happens to rows referencing a
  //    deleted calendar or category has never been settled. The policies permit
  //    it; adding the method because of that would be inventing a business rule
  //    from a permission.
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

  listMasterData(kind: MasterDataKind, query: MfinListQuery): Promise<MfinPage<MasterDataRecord>>
  getMasterDataRecord(kind: MasterDataKind, id: string): Promise<MasterDataRecord | null>
  createMasterDataRecord(kind: MasterDataKind, input: MasterDataInput): Promise<{ id: string }>
  updateMasterDataRecord(kind: MasterDataKind, id: string, input: MasterDataInput): Promise<{ id: string }>
}

/**
 * Thrown by any write that has no backend yet.
 *
 * ⚠️ A write MUST fail loudly rather than resolve. Returning a fake success would
 *    show the user a saved record that does not exist anywhere — the single most
 *    damaging thing an unfinished finance screen can do. The form shows this
 *    message and keeps the user's input.
 */
export class MfinNotConnectedError extends Error {
  readonly code = 'NOT_CONNECTED'
  constructor(operation: string) {
    super(`${operation} is not connected to a data source yet. Nothing was saved.`)
    this.name = 'MfinNotConnectedError'
  }
}

/**
 * Thrown when a write is attempted against global reference data.
 *
 * ⚠️ NOT THE SAME STATEMENT AS `MfinNotConnectedError`, and telling a user the
 *    wrong one wastes their afternoon. "Not connected" means *nobody has wired
 *    this yet, come back later*. This means *this data is deliberately not
 *    yours to change, and it never will be from here* — `currency` and
 *    `code_list` are shared definitions maintained by an operator procedure
 *    (supabase/RUNBOOK.md), and the database revoked write access to prove it.
 *
 * The screens for these hide New and Edit, so reaching this is already unusual;
 * it exists so that the unusual path fails loudly rather than resolving.
 */
export class MfinReadOnlyError extends Error {
  readonly code = 'READ_ONLY'
  constructor(table: string, operation: string) {
    super(
      `${operation} a ${table} record is not permitted: this is shared reference data, ` +
      'read-only for every tenant. Nothing was saved.',
    )
    this.name = 'MfinReadOnlyError'
  }
}

/**
 * Thrown when the frontend asked for a column the live table does not have.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ THIS IS OUR BUG, AND IT IS THE ONE POSTGREST REPORTS WORST.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * One unknown column rejects the WHOLE query — not that column, the query. The
 * screen would otherwise show a generic failure, or an empty grid, and nothing
 * on it would say which of twenty names was wrong. This product has shipped that
 * defect once already: `billing_email` requested from `vendor`, which has no
 * such column, would have emptied the entire Vendor list.
 *
 * So a 42703 becomes this, which names the table and quotes what the database
 * said, and the screen renders it as a distinct state rather than as "no
 * records". A user seeing it should send the sentence to whoever owns the
 * schema — it is actionable, which "Could not load this list" is not.
 */
export class MfinSchemaMismatchError extends Error {
  readonly code = 'SCHEMA_MISMATCH'
  constructor(readonly table: string, detail: string) {
    super(
      `This screen asked ${table} for a column it does not have, so the database refused the whole ` +
      `query and no rows could be read. This is a defect in the frontend's column list, not a ` +
      `permissions problem and not an empty table. The database said: ${detail}`,
    )
    this.name = 'MfinSchemaMismatchError'
  }
}
