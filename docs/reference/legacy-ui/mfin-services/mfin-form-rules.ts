/**
 * Required-field rule tables for MFIN v2 forms (Sprint 1.3). ONE table per form, read by the screen
 * to raise its inline errors and exported by name so the server-side validation (the v2 SQL
 * functions and their tests) can be checked against the same list instead of a second copy.
 *
 * ⚠️ A rule says only "this field is required, and this is the sentence shown when it is empty".
 *    Anything conditional or relational (the period covering the date, a vendor number required
 *    only in 'entered' mode) stays beside the code that knows the condition; the table is the part
 *    that never varies.
 */
export interface RequiredRule {
  readonly field: string
  readonly message: string
}

/** The header selects shared by a customer invoice and a vendor bill. `party` is overridden per direction. */
export const INVOICE_HEADER_REQUIRED: readonly RequiredRule[] = [
  { field: 'party', message: 'Select a party.' },
  { field: 'legalEntityId', message: 'Select a legal entity.' },
  { field: 'accountingBookId', message: 'Select an accounting book.' },
  { field: 'paymentTermId', message: 'Select a payment term.' },
]

/** The field names a table requires, in order. */
export const requiredFields = (rules: readonly RequiredRule[]): string[] => rules.map((r) => r.field)

/**
 * The errors for every required field that is empty (undefined, null or whitespace). `overrides`
 * replaces a rule's sentence for this screen (the customer form says "customer", the bill form
 * "vendor") without forking the table.
 */
export function missingRequired(
  rules: readonly RequiredRule[],
  values: Readonly<Record<string, string | null | undefined>>,
  overrides: Readonly<Record<string, string>> = {},
): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const rule of rules) {
    if (!(values[rule.field] ?? '').trim()) errors[rule.field] = overrides[rule.field] ?? rule.message
  }
  return errors
}
