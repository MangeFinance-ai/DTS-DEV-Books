import type { InvoiceOption } from '../screens/InvoiceFormModal'

/**
 * The Project master as the source of an invoice's billing defaults (MFIN v2, Phase A).
 *
 * ⚠️ WHAT THE PROJECT ACTUALLY STORES (mfin.project, MAP.md): customer, legal entity, billing type,
 *    payment term, billing currency and the customer bill rate. It stores NO service item, NO revenue
 *    account, NO invoice description, NO tax and NO default book, so none of those is derived here.
 *    Precedence is: what the user typed, then the project, then the customer's own default term.
 *
 * ⚠️ `undefined` IS NOT `null`. A project whose customer was never read (`customerId` undefined, as
 *    a test double or an older loader would produce) is kept; one that was read and has NO customer
 *    (`null`) belongs to nobody and is never offered to a customer's invoice.
 */
export interface InvoiceProjectOption extends InvoiceOption {
  customerId?: string | null
  paymentTermId?: string | null
  /** char(3), as stored. */
  billingCurrencyCode?: string | null
  billingTypeCode?: string | null
  /** The decimal exactly as stored (`customer_bill_rate`), never a float. */
  billRate?: string | null
}

/**
 * Projects an invoice may use. `byParty` is true only for a customer invoice: a vendor bill's party
 * is a vendor and a project's customer is never one.
 */
export function eligibleProjects(
  projects: readonly InvoiceProjectOption[],
  { partyId, entityId, byParty }: { partyId: string; entityId: string; byParty: boolean },
): InvoiceProjectOption[] {
  return projects.filter((p) => {
    if (entityId && p.legalEntityId != null && p.legalEntityId !== entityId) return false
    if (byParty && partyId && p.customerId !== undefined && p.customerId !== partyId) return false
    return true
  })
}

/**
 * What a CUSTOMER contributes below the project (MFIN v2 Sprint 2 step 6; `customer.legal_entity_id` and
 * `customer.default_currency_code`, both already read by the party gateway). Precedence everywhere:
 * the user's own choice, then the project, then these, then nothing. Never guessed.
 */
export interface InvoicePartyDefaults {
  legalEntityId?: string | null
  /** char(3), as stored. */
  defaultCurrencyCode?: string | null
}

/**
 * The legal entity to PRESELECT from the customer, or null. Only when none is chosen, the entity is
 * one the user may invoice from, and no project of the customer belongs to another entity (a project
 * outranks the customer, and preselecting would hide it).
 */
export function customerEntityDefault(
  party: (InvoicePartyDefaults & { id: string }) | undefined,
  projects: readonly InvoiceProjectOption[],
  chosenEntityId: string,
  offeredEntityIds: readonly string[],
): string | null {
  const wanted = party?.legalEntityId
  if (!party || !wanted || chosenEntityId || !offeredEntityIds.includes(wanted)) return null
  const elsewhere = projects.some((p) => p.customerId === party.id && p.legalEntityId != null && p.legalEntityId !== wanted)
  return elsewhere ? null : wanted
}

export interface ProjectDefaults {
  rate: string | null
  paymentTermId: string | null
  currency: string | null
}

export function projectDefaults(p: InvoiceProjectOption | undefined): ProjectDefaults {
  const rate = p?.billRate != null && p.billRate.trim() !== '' ? p.billRate.trim() : null
  return {
    rate,
    paymentTermId: p?.paymentTermId ?? null,
    currency: p?.billingCurrencyCode?.trim().toUpperCase() || null,
  }
}

/**
 * The book to select for a currency: the entity's ONE book in that currency, else null (several
 * means the user chooses; none means `currencyConflict` speaks). Never a guess between two.
 */
export function bookForCurrency(books: readonly { id: string; currencyCode?: string | null }[], currency: string | null): string | null {
  if (!currency) return null
  const hits = books.filter((b) => b.currencyCode?.trim().toUpperCase() === currency)
  return hits.length === 1 ? hits[0].id : null
}

/**
 * Why this project cannot be invoiced in the selected book, in words, or null. A book's currency
 * IS the invoice's currency (the server derives it), so a USD project in an INR book would silently
 * become an INR invoice. No FX rate source exists in this app to convert with (GAPS), so the answer
 * is a block that names the project, the currency and the book, never a conversion.
 */
export function currencyConflict(
  project: Pick<InvoiceProjectOption, 'label' | 'billingCurrencyCode'> | undefined,
  book: { label: string; currencyCode?: string | null } | undefined,
  /** Editing a saved invoice: its book cannot change, so the way out is another project, not another book. */
  opts: { bookFixed?: boolean } = {},
): string | null {
  const wanted = project?.billingCurrencyCode?.trim().toUpperCase()
  const have = book?.currencyCode?.trim().toUpperCase()
  if (!project || !book || !wanted || !have || wanted === have) return null
  return `Project ${project.label} bills in ${wanted}, but the accounting book ${book.label} is in ${have}. `
    + (opts.bookFixed
      ? `This invoice keeps its book and its currency, so choose a project that bills in ${have}; no exchange-rate source is configured to convert.`
      : `Choose a ${wanted} book for this legal entity, or have one set up; no exchange-rate source is configured to convert.`)
}

/**
 * quantity × rate, rounded once, half-up, to 2 decimals, as a string — scaled integers, so
 * 100 × 45 is exactly "4500.00" and 176 × 62 is "10912.00". The same vectors are asserted in SQL
 * (docs/mfin-v2/golden-vectors.sql). `null` when either side is not a plain decimal.
 */
export function lineAmount(quantity: string, rate: string): string | null {
  const parse = (v: string): { n: bigint; scale: number } | null => {
    const m = /^(\d*)(?:\.(\d+))?$/.exec(v.trim())
    if (!m || (m[1] === '' && m[2] === undefined)) return null
    const frac = m[2] ?? ''
    return { n: BigInt((m[1] || '0') + frac), scale: frac.length }
  }
  const q = parse(quantity)
  const r = parse(rate)
  if (!q || !r) return null
  const scale = q.scale + r.scale
  const unit = 10n ** BigInt(scale)
  const cents = (q.n * r.n * 100n * 2n + unit) / (unit * 2n) // half-up
  const s = cents.toString().padStart(3, '0')
  return `${s.slice(0, -2)}.${s.slice(-2)}`
}

/** A line holding `project`, its rate filled from the project only while the line's own rate is empty. */
export function lineWithProject<L extends { projectKey: string; unitRate: string }>(l: L, project: InvoiceProjectOption | undefined): L {
  const rate = projectDefaults(project).rate
  return { ...l, projectKey: project?.id ?? '', unitRate: l.unitRate.trim() === '' && rate ? rate : l.unitRate }
}

/**
 * After the customer or the entity changed: a line whose project is no longer eligible loses it, and
 * when exactly ONE project is eligible an empty line takes it. Several eligible = the user chooses;
 * none = the line stays empty and the form says so. Returns the projects newly adopted, for defaults.
 */
export function reconcileLineProjects<L extends { projectKey: string; unitRate: string }>(
  lines: readonly L[], eligible: readonly InvoiceProjectOption[],
): { lines: L[]; adopted: InvoiceProjectOption | null } {
  let adopted: InvoiceProjectOption | null = null
  const next = lines.map((l) => {
    let cur = l
    if (cur.projectKey && !eligible.some((p) => p.id === cur.projectKey)) cur = { ...cur, projectKey: '' }
    if (!cur.projectKey && eligible.length === 1) { adopted = eligible[0]; cur = lineWithProject(cur, eligible[0]) }
    return cur
  })
  return { lines: next, adopted }
}

/** The first line whose project cannot be invoiced in `book`, as a message; null when none clashes. */
export function firstCurrencyConflict(
  lines: readonly { projectKey: string }[], projects: readonly InvoiceProjectOption[],
  book: { label: string; currencyCode?: string | null } | undefined,
  opts: { bookFixed?: boolean } = {},
): string | null {
  for (const l of lines) {
    const clash = currencyConflict(projects.find((o) => o.id === l.projectKey), book, opts)
    if (clash) return clash
  }
  return null
}
