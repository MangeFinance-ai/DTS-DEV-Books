/**
 * Friendly sentences for the integrity rules migration 20260930239000 enforces
 * (issues #35–#46).
 *
 * ⚠️ NAMED BY CONSTRAINT, NEVER GUESSED FROM THE FIELD. A unique index or CHECK
 *    constraint name is stable and specific; the column list in PostgreSQL's
 *    `details` is not something a person should read. An unlisted constraint
 *    falls back to a generic sentence rather than a guess about which field was
 *    at fault, and the raw error is still logged by the caller.
 *
 * ⚠️ `check_violation` raised BY A 239000 TRIGGER already carries a sentence
 *    written for a person ("That parent would make the hierarchy loop back on
 *    itself.") — it is passed through verbatim. Only the constraint-generated
 *    "violates check constraint" text is translated.
 */

const DUPLICATE_MESSAGES: Readonly<Record<string, string>> = Object.freeze({
  account_chart_code_norm_uq: 'An account with this code already exists in this chart of accounts.',
  customer_org_code_norm_uq: 'A customer with this code already exists in this organization.',
  vendor_org_code_norm_uq: 'A vendor with this code already exists in this organization.',
  project_org_code_norm_uq: 'A project with this code already exists in this organization.',
  payment_term_org_code_norm_uq: 'A payment term with this code already exists in this organization.',
  service_item_chart_code_norm_uq: 'A product or service with this code already exists in this chart of accounts.',
  legal_entity_currency_pair_uq: 'This currency is already set up for this legal entity.',
  legal_entity_currency_one_functional_uq: 'This legal entity already has a functional currency.',
  receipt_entity_number_norm_uq: 'A receipt with this number already exists for this legal entity.',
  payment_entity_number_norm_uq: 'A payment with this number already exists for this legal entity.',
  journal_entry_book_number_uq: 'A journal entry with this number already exists in this book.',
  ap_invoice_vendor_ref_norm_uq:
    'A bill with this vendor invoice number is already filed for this legal entity and vendor.',
})

const CHECK_MESSAGES: Readonly<Record<string, string>> = Object.freeze({
  project_dates_chk: 'The project end date cannot be before its start date.',
  project_money_chk: 'The budget and the bill rate cannot be negative.',
  payment_term_days_chk: 'Due days, discount days and the discount percent cannot be negative.',
  journal_entry_line_amounts_chk: 'Journal line amounts cannot be negative.',
})

interface DbError { code?: string; message?: string; details?: string }

/**
 * The sentence for a 239000 integrity refusal, or null when `error` is not one.
 * Always ends with "Nothing was saved." so the user knows the state.
 */
export function integrityErrorMessage(error: unknown): string | null {
  const e = (error ?? {}) as DbError
  const message = e.message ?? ''
  if (e.code === '23505') {
    const named = Object.entries(DUPLICATE_MESSAGES).find(([name]) => message.includes(name))
    return `${named ? named[1] : 'This duplicates a record that already exists.'} Nothing was saved.`
  }
  if (e.code === '23514') {
    const constraint = /violates check constraint "([^"]+)"/.exec(message)?.[1]
    if (constraint) {
      return `${CHECK_MESSAGES[constraint] ?? 'A value on this record is not allowed.'} Nothing was saved.`
    }
    return message.trim() ? `${message.trim()} Nothing was saved.` : null
  }
  return null
}

/** Rethrows `error` as a friendly Error when it is an integrity refusal; otherwise as is. */
export function rethrowIntegrityError(error: unknown): never {
  const friendly = integrityErrorMessage(error)
  if (friendly) throw new Error(friendly)
  throw error
}
