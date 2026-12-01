/**
 * What an account MEANS — posting semantics, dimension requirements, hierarchy
 * and eligibility — in one place, as pure functions over rows.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ WHY A SEPARATE FILE AND NOT A FEW METHODS ON THE SCREEN
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Three call sites already answered "may an entry post to this account?"
 * independently — `mfin-invoice-options.ts` once and `mfin-settlement-options.ts`
 * twice — with the same expression copied out. Copies do not stay equal; the
 * first time one of them is tightened, an account becomes selectable on the
 * invoice screen and not on the payment screen, and nothing announces it.
 *
 * Everything here is pure: rows in, answers out. No Supabase, no React, no
 * gateway. That is what lets the semantics be tested without a database, which
 * matters for rules an accountant has to be able to check.
 *
 * ── ⚠️ THE ONE INFERENCE THIS FILE MUST NEVER MAKE ──────────────────────────
 *
 *    control_account = !allow_posting
 *
 * That was in the proposed OOB SQL and was removed from the database design
 * deliberately: it labelled the three group headers as control accounts and no
 * actual control account at all. A header and a control account are opposites —
 * a header takes no postings from anyone, a control account takes postings from
 * a subledger and only from a subledger. They are separate columns because they
 * are separate facts, and nothing here derives one from the other.
 */

/**
 * The three semantic flags, as the live `account` table holds them.
 *
 * ⚠️ `boolean | null` on the way IN because a row READ from a database that
 *    predates `20260923100000_mfin_oob_foundation.sql` has no such column, and
 *    "the column is not there" is not the same fact as "false". Every function
 *    below states what it does with null rather than coercing it at the door.
 */
export interface AccountSemanticInput {
  allowPosting: boolean | null
  allowManualPosting: boolean | null
  controlAccount: boolean | null
}

/**
 * What kind of account this is, in the vocabulary the database constraint uses.
 *
 * Mapped from `account_posting_semantics_chk`:
 *   header   allow_posting = false  (and therefore manual = false, control = false)
 *   control  allow_posting = true,  manual = false, control = true
 *   postable allow_posting = true,  control = false
 *   unknown  allow_posting is not recorded
 */
export type AccountPostingKind = 'header' | 'postable' | 'control' | 'unknown'

export function accountPostingKind(account: AccountSemanticInput): AccountPostingKind {
  if (account.allowPosting === null) return 'unknown'
  if (account.allowPosting === false) return 'header'
  return account.controlAccount === true ? 'control' : 'postable'
}

/** The label the UI shows for a kind. One place, so table and form agree. */
export const ACCOUNT_POSTING_KIND_LABEL: Readonly<Record<AccountPostingKind, string>> = Object.freeze({
  header: 'Header',
  postable: 'Postable',
  control: 'Control',
  unknown: 'Not recorded',
})

/**
 * ⚠️ NORMALISATION, NOT VALIDATION. It returns the nearest combination the
 *    database's CHECK constraint would accept, so a form can keep the user out
 *    of an impossible state as they click rather than refusing the save later.
 *
 *    It is NOT a replacement for `account_posting_semantics_chk`. The constraint
 *    is the authority; this only stops the UI proposing something the authority
 *    will reject. A frontend rule and a database rule that disagree is a bug in
 *    the frontend, every time.
 *
 * The three rules, straight from the constraint:
 *   allow_posting = false      →  manual = false, control = false
 *   control_account = true     →  allow_posting = true, manual = false
 */
export function normaliseAccountSemantics(account: AccountSemanticInput): AccountSemanticInput {
  // A control account is postable and never hand-posted. Stated first because
  // it is the rule that can RAISE allow_posting; the header rule only lowers.
  if (account.controlAccount === true) {
    return { allowPosting: true, allowManualPosting: false, controlAccount: true }
  }
  if (account.allowPosting === false) {
    return { allowPosting: false, allowManualPosting: false, controlAccount: false }
  }
  return account
}

/** True when the combination is one the database would accept as it stands. */
export function isAccountSemanticsValid(account: AccountSemanticInput): boolean {
  const { allowPosting, allowManualPosting, controlAccount } = account
  if (allowPosting === false && allowManualPosting === true) return false
  if (controlAccount === true && allowPosting === false) return false
  if (controlAccount === true && allowManualPosting === true) return false
  return true
}

// ── Dimension requirements ───────────────────────────────────────────────────

/**
 * The seven "this dimension must be supplied when posting here" flags.
 *
 * ⚠️ The ORDER is the order they are shown in, and it is deliberate: party
 *    first (customer, vendor), then the analysis dimensions, then tax, then
 *    reconciliation — which is not a posting requirement at all but a periodic
 *    control, and sits last for that reason.
 */
export interface AccountDimensionInput {
  customerRequired: boolean | null
  vendorRequired: boolean | null
  projectRequired: boolean | null
  departmentRequired: boolean | null
  resourceRequired: boolean | null
  taxCodeRequired: boolean | null
  reconciliationRequired: boolean | null
}

export interface AccountDimensionBadge {
  key: keyof AccountDimensionInput
  /** One word, for a badge. */
  label: string
  /** A sentence, for a tooltip — badges without an explanation are decoration. */
  description: string
}

const DIMENSION_BADGES: readonly AccountDimensionBadge[] = Object.freeze([
  { key: 'customerRequired', label: 'Customer', description: 'A posting to this account must name a customer.' },
  { key: 'vendorRequired', label: 'Vendor', description: 'A posting to this account must name a vendor.' },
  { key: 'projectRequired', label: 'Project', description: 'A posting to this account must name a project.' },
  { key: 'departmentRequired', label: 'Department', description: 'A posting to this account must name a department or cost centre.' },
  { key: 'resourceRequired', label: 'Resource', description: 'A posting to this account must name a resource — the person or asset it relates to.' },
  { key: 'taxCodeRequired', label: 'Tax', description: 'A posting to this account must carry a tax code.' },
  { key: 'reconciliationRequired', label: 'Reconciliation', description: 'This account is reconciled against an external statement or a subledger balance.' },
])

/** Every dimension flag, in display order — for a form, which shows all of them. */
export function accountDimensionFields(): readonly AccountDimensionBadge[] {
  return DIMENSION_BADGES
}

/**
 * Only the dimensions this account actually requires — for a table, which shows
 * the ones that are true and nothing else.
 *
 * ⚠️ Null is omitted, not shown as off. A column that is not there has not said
 *    "no"; rendering seven grey "off" badges on every row would also drown the
 *    two that matter.
 */
export function accountDimensionBadges(account: AccountDimensionInput): AccountDimensionBadge[] {
  return DIMENSION_BADGES.filter((badge) => account[badge.key] === true)
}

// ── Eligibility: which accounts may a transaction post to? ───────────────────

export interface PostableAccountCandidate extends AccountSemanticInput {
  active: boolean
}

export interface PostableAccountOptions {
  /**
   * `'transaction'` — an invoice line, a receipt, a payment. Needs `allow_posting`.
   * `'manual-journal'` — a hand-written journal line. Needs `allow_manual_posting`
   *   as well, which is what keeps a control account's balance owned by its
   *   subledger.
   *
   * The manual-journal form (`ManualJournalModal`) uses this mode, so the rule
   *    has one copy.
   */
  purpose?: 'transaction' | 'manual-journal'
  /**
   * Whether an account whose `allow_posting` is NOT RECORDED counts as postable.
   *
   * ⚠️ DEFAULT `false` — "not recorded" is ALLOWED — and that default is the
   *    behaviour this codebase already shipped, not a new opinion.
   *    `mfin-invoice-options.ts` and `mfin-settlement-options.ts` both filtered
   *    on `allowPosting !== false`, and `mfin-settlement-options.ts` explains
   *    why at length: the live chart holds almost no `account_type_code` values,
   *    and a filter that hides everything unclassified leaves a payment screen
   *    nobody can use. What is removed is only what the database positively
   *    says is wrong.
   *
   *    Since `20260923100000_mfin_oob_foundation.sql`, `account.allow_posting`
   *    is NOT NULL, so on a current database the two settings cannot disagree —
   *    no live row has a null to be generous about. The option exists for the
   *    day somebody wants the strict reading, and so that the difference is a
   *    decision in a call site rather than a silent tightening here.
   */
  requireRecordedPosting?: boolean
  /**
   * Accounts to remove regardless — the party receivable/payable control
   * accounts, in practice.
   *
   * ⚠️ This is SEPARATE from `controlAccount` on purpose. `customer.receivable_account_id`
   *    and `vendor.payable_account_id` are where the schema records which account
   *    a party settles through, and `mfin-settlement-options.ts` excludes them so
   *    a receipt cannot debit the balance it is meant to clear. The new
   *    `account.control_account` column is additive metadata about the account
   *    itself; it does not replace the party reference and must not be used as
   *    if it did.
   */
  excludeIds?: ReadonlySet<string>
}

/** Whether ONE account may be offered for the given purpose. */
export function isAccountPostable(
  account: PostableAccountCandidate,
  options: PostableAccountOptions = {},
): boolean {
  if (!account.active) return false

  const postingRecorded = account.allowPosting !== null
  if (account.allowPosting === false) return false
  // ⚠️ A CONTROL ACCOUNT IS NEVER OFFERED FOR A TRANSACTION (issues #35–#46).
  //    Its balance belongs to a subledger — receivables, payables, undeposited
  //    funds — and only the posting engine moves it. Since 20260930239000 the
  //    database refuses a control account on an invoice or bill line, as a bank
  //    or cash account and on a manual journal, so offering one only produced an
  //    error after the form was filled in. (Before, only the manual-journal mode
  //    excluded it, through allow_manual_posting; an AP bill line could pick 1100.)
  if (account.controlAccount === true) return false
  if (!postingRecorded && options.requireRecordedPosting === true) return false

  if (options.purpose === 'manual-journal') {
    // ⚠️ `=== false` excludes, null does not. Same discipline as allow_posting:
    //    a column that never said no has not said no. A CONTROL account is
    //    excluded here by its own `allow_manual_posting = false`, which the
    //    database constraint guarantees — not by reading `control_account`,
    //    which would be a second rule that could drift from the first.
    if (account.allowManualPosting === false) return false
  }

  return true
}

/**
 * The shared filter. One rule, every account dropdown.
 *
 * Generic over the row type so an invoice option, a settlement option and a
 * `AccountRecord` can all go through it without a common base class.
 */
export function getPostableAccounts<T extends PostableAccountCandidate & { id: string }>(
  accounts: readonly T[],
  options: PostableAccountOptions = {},
): T[] {
  return accounts.filter((account) => {
    if (options.excludeIds?.has(account.id)) return false
    return isAccountPostable(account, options)
  })
}

// ── Readable references ──────────────────────────────────────────────────────

/**
 * `CODE — Name`, the only spelling of an account a user should ever see.
 *
 * ⚠️ Never the id. `mfin-invoice-options.ts` and `mfin-settlement-options.ts`
 *    each built this string inline; they now call this, so the two cannot
 *    diverge into "1010 - Cash" and "1010 — Cash".
 */
export function accountLabel(account: { accountCode: string; accountName: string }): string {
  const code = account.accountCode?.trim() ?? ''
  const name = account.accountName?.trim() ?? ''
  if (code && name) return `${code} — ${name}`
  return name || code
}

// ── Hierarchy ────────────────────────────────────────────────────────────────

export interface AccountHierarchyNode {
  /** How many ancestors of this row are present ON THIS PAGE. */
  depth: number
  /**
   * ⚠️ False when the row HAS a parent that is not on this page.
   *
   *    Such a row is drawn at depth 0 like a root, and this flag is how the
   *    screen says "this is not a root, I simply cannot see its parent" instead
   *    of silently promoting a child to the top of the chart.
   */
  parentOnPage: boolean
  /** True when some other row on this page names this one as its parent. */
  hasChildren: boolean
}

/**
 * Depth of every row, computed from THIS PAGE only.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ THE PAGE IS THE LIMIT, AND PRETENDING OTHERWISE WOULD BE A LIE ABOUT THE CHART
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * `listAccounts` returns one server-side page. An indent computed as "count the
 * parent links until you run out" would draw a child at the root the moment its
 * parent landed on page two — a false statement about the chart, dressed as a
 * display detail. So a row whose parent is absent gets `depth: 0` AND
 * `parentOnPage: false`, and the screen renders the difference.
 *
 * ⚠️ CYCLE-SAFE. Nothing in the schema forbids A → B → A: there is no CHECK on
 *    `parent_account_id`, and the form can only catch the one-step case because
 *    it holds one page too. A walk that trusted the data would hang the browser,
 *    so this one carries a seen-set and stops, treating the row as a root.
 */
export function buildAccountHierarchy<T extends { id: string; parentAccountId: string | null }>(
  rows: readonly T[],
): Map<string, AccountHierarchyNode> {
  const byId = new Map<string, T>()
  for (const row of rows) byId.set(row.id, row)

  const childCount = new Map<string, number>()
  for (const row of rows) {
    if (row.parentAccountId !== null && byId.has(row.parentAccountId)) {
      childCount.set(row.parentAccountId, (childCount.get(row.parentAccountId) ?? 0) + 1)
    }
  }

  const result = new Map<string, AccountHierarchyNode>()
  for (const row of rows) {
    const parentOnPage = row.parentAccountId !== null && byId.has(row.parentAccountId)

    let depth = 0
    if (parentOnPage) {
      const seen = new Set<string>([row.id])
      let cursor = byId.get(row.parentAccountId as string)
      while (cursor && !seen.has(cursor.id)) {
        seen.add(cursor.id)
        depth += 1
        cursor = cursor.parentAccountId !== null ? byId.get(cursor.parentAccountId) : undefined
      }
    }

    result.set(row.id, {
      depth,
      parentOnPage,
      hasChildren: (childCount.get(row.id) ?? 0) > 0,
    })
  }
  return result
}
