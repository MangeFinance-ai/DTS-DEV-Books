/**
 * WHAT CAN BE IMPORTED, AND WHAT COUNTS AS A GOOD ROW.
 *
 * ═════════════════════════════════════════════════════════════════════════════
 * ⚠️ PORTED FROM THE ORIGINAL MFIN, DELIBERATELY AND SELECTIVELY.
 * ═════════════════════════════════════════════════════════════════════════════
 *
 * The old application (MFIN.ai) kept this as `supabase/functions/_shared/import-contract.ts`
 * so that a browser and an Edge Function could reach the same verdict about the
 * same row. Its reasoning was exact: two copies of a field list, in two
 * languages, is the arrangement where a user reviews a preview that says a row
 * is valid and gets it rejected on submit, with no way to tell which layer is
 * wrong.
 *
 * ⚠️ DruthionOne HAS NO IMPORT EDGE FUNCTION AND NO STAGING TABLES, so there is
 *    no second validator to agree with — yet. The field types, the issue codes
 *    and the verdict vocabulary are kept in the old shapes anyway, so that the
 *    day a server-side validator is written it can be given this file rather
 *    than a second opinion.
 *
 * ── What is deliberately NOT here ───────────────────────────────────────────
 *
 * File parsing (`import-etl.ts`) and the writing of records (`import-runner.ts`).
 * This file answers only "what fields does this entity have, and is this value
 * acceptable for one of them" — no I/O, no Supabase, no React.
 */

// ── Field vocabulary ────────────────────────────────────────────────────────

/**
 * ⚠️ `reference` IS NOT A UUID FIELD. It is a BUSINESS key — a customer code, a
 *    payment-term code — that the runner resolves to an id against the tenant's
 *    own records. A spreadsheet from a customer's old system contains
 *    `CUST-001`, never `9f3a…`, and a column that asked for a uuid would be a
 *    column nobody can fill.
 */
export type ImportFieldType = 'text' | 'code' | 'boolean' | 'reference' | 'date' | 'amount'

export interface ImportField {
  key: string
  label: string
  type: ImportFieldType
  required: boolean
  maxLength?: number
  /** One line, shown beside the target field on the mapping screen. */
  hint?: string
  /**
   * `reference` fields only: which collection the business key is looked up in.
   * The runner owns the lookup; this only names it.
   */
  referenceKind?: 'payment-term' | 'legal-entity' | 'customer' | 'vendor' | 'currency' | 'account'
}

/**
 * ⚠️ GENERIC SO THE STAGED IMPORT CENTER CAN CARRY `opening-tb`, which the old
 *    `fn_mfin_import_run` path does not know. The default keeps every existing
 *    use exactly as it was: a template from `IMPORT_TEMPLATES` is still an
 *    `ImportTemplate<ImportEntityCode>` and can only be sent to the old path.
 */
export interface ImportTemplate<C extends string = ImportEntityCode> {
  /** Stable key. Also the history record's entity type. */
  code: C
  /** What the user is importing, in their words. */
  name: string
  entityLabel: string
  enabled: boolean
  /**
   * ⚠️ REQUIRED WHEN `enabled` IS FALSE, and it is shown to the user verbatim.
   *    The old system's disabled templates each carried one — "No projects table
   *    exists until Stage 5" — and that is the difference between a product
   *    that has not built something and one that is broken.
   */
  disabledReason?: string
  /** The business key that must be unique. Drives duplicate detection. */
  uniqueKey: string
  fields: ImportField[]
}

export const IMPORT_ENTITY_CODES = [
  'customer', 'vendor', 'project', 'account', 'open-ar', 'open-ap', 'service-item',
] as const
export type ImportEntityCode = typeof IMPORT_ENTITY_CODES[number]

/**
 * Every verdict a row can carry. Identical to the old system's, because the
 * distinction it draws is the one that matters to a person holding a
 * spreadsheet.
 *
 *   valid     — will be created
 *   warning   — will be created, but something was assumed or truncated
 *   rejected  — will NOT be created, and the reason names the cell
 */
export const ROW_STATUSES = ['valid', 'warning', 'rejected'] as const
export type ImportRowStatus = typeof ROW_STATUSES[number]

/**
 * Every issue code either side may emit.
 *
 * ⚠️ A CLOSED LIST, carried over from the old contract. An unknown code reaches
 *    the user as an unexplained rejection, and nothing downstream can group or
 *    count it.
 */
export const IMPORT_ISSUE_CODES = [
  'REQUIRED_VALUE_MISSING',
  'VALUE_TOO_LONG',
  'UNPARSEABLE_BOOLEAN',
  'DUPLICATE_IN_FILE',
  'DUPLICATE_IN_TENANT',
  'UNRESOLVED_REFERENCE',
  'BLANK_DEFAULTED',
  // Server verdicts (fn_mfin_import_run, 20260930234000).
  'INVALID_VALUE',
  'WRITE_FAILED',
] as const
export type ImportIssueCode = typeof IMPORT_ISSUE_CODES[number]

/** Which codes merely warn. Everything else blocks the row. */
const WARNING_ONLY: ReadonlySet<ImportIssueCode> = new Set<ImportIssueCode>([
  'BLANK_DEFAULTED',
])

export function issueBlocks(code: ImportIssueCode): boolean {
  return !WARNING_ONLY.has(code)
}

export interface ImportIssue {
  code: ImportIssueCode
  /** The target field this is about, or null for a whole-row issue. */
  fieldKey: string | null
  /** A sentence for a person, naming the value where that helps. */
  message: string
}

// ── The templates ───────────────────────────────────────────────────────────

/**
 * ⚠️ OPTIONAL, AND DEFAULTED BY THE SERVER. A spreadsheet from somebody's old
 *    system knows neither our legal-entity codes nor which currency the books
 *    are kept in. `fn_mfin_import_run` uses the organization's only legal entity
 *    and its functional currency unless the file says otherwise.
 */
const ENTITY_AND_CURRENCY: ImportField[] = [
  { key: 'currencyCode', label: 'Currency', type: 'code', required: false, maxLength: 3,
    hint: 'ISO code — USD, INR. Blank means the books’ own currency.' },
  { key: 'legalEntityCode', label: 'Legal Entity Code', type: 'code', required: false, maxLength: 50,
    hint: 'Only needed when the organization has more than one legal entity.' },
]

const CUSTOMER_FIELDS: ImportField[] = [
  { key: 'code', label: 'Customer Code', type: 'code', required: true, maxLength: 50,
    hint: 'Your own identifier for this customer — CUST-001. Must be unique.' },
  { key: 'name', label: 'Customer Name', type: 'text', required: true, maxLength: 200 },
  { key: 'legalName', label: 'Legal Name', type: 'text', required: false, maxLength: 200,
    hint: 'The registered name, when it differs from the trading name.' },
  { key: 'description', label: 'Description', type: 'text', required: false, maxLength: 500 },
  { key: 'billingEmail', label: 'Billing Email', type: 'text', required: false, maxLength: 255 },
  { key: 'taxIdentifier', label: 'Tax Identifier', type: 'text', required: false, maxLength: 60 },
  { key: 'primaryContactName', label: 'Primary Contact', type: 'text', required: false, maxLength: 150 },
  { key: 'primaryContactEmail', label: 'Contact Email', type: 'text', required: false, maxLength: 255 },
  { key: 'primaryContactPhone', label: 'Contact Phone', type: 'text', required: false, maxLength: 50 },
  { key: 'addressLine1', label: 'Address Line 1', type: 'text', required: false, maxLength: 200 },
  { key: 'postalCode', label: 'Postal Code', type: 'text', required: false, maxLength: 30 },
  /**
   * ⚠️ A BUSINESS KEY, RESOLVED AGAINST THE TENANT'S OWN PAYMENT TERMS.
   *
   *    `customer.payment_term_id` is a uuid, and a spreadsheet from somebody's
   *    old system contains "NET30". The runner looks the code up and rejects the
   *    row if it finds nothing — it never guesses, and the uuid is never a
   *    column anyone has to fill.
   */
  { key: 'paymentTermCode', label: 'Payment Term Code', type: 'reference', required: false,
    maxLength: 50, referenceKind: 'payment-term',
    hint: 'The code of an existing payment term — NET30. Left blank, NET30 is used.' },
  ...ENTITY_AND_CURRENCY,
  { key: 'active', label: 'Active', type: 'boolean', required: false,
    hint: 'Yes/No, true/false, 1/0. Blank means active.' },
]

/**
 * ⚠️ THERE IS NO CITY, STATE OR COUNTRY COLUMN HERE, AND THAT IS THE CONTRACT
 *    SPEAKING, NOT AN OVERSIGHT.
 *
 *    `MfinAddress` carries `countryId`, `stateId` and `cityId` — numeric foreign
 *    keys into Administration's geography tables, which an MFIN user may not
 *    even hold the read grant for. Offering a "City" column that had to resolve
 *    "Manchester" against a table the importer cannot read would produce a
 *    column that rejects most rows for a reason the user cannot act on. Address
 *    line and postal code are free text and are offered.
 */

const VENDOR_FIELDS: ImportField[] = [
  { key: 'code', label: 'Vendor Code', type: 'code', required: true, maxLength: 50,
    hint: 'Your own identifier for this vendor — VEN-001. Must be unique.' },
  { key: 'name', label: 'Vendor Name', type: 'text', required: true, maxLength: 200 },
  { key: 'legalName', label: 'Legal Name', type: 'text', required: false, maxLength: 200 },
  { key: 'description', label: 'Description', type: 'text', required: false, maxLength: 500 },
  { key: 'vendorEmail', label: 'Vendor Email', type: 'text', required: false, maxLength: 255 },
  { key: 'taxIdentifier', label: 'Tax Identifier', type: 'text', required: false, maxLength: 60 },
  { key: 'primaryContactName', label: 'Primary Contact', type: 'text', required: false, maxLength: 150 },
  { key: 'primaryContactEmail', label: 'Contact Email', type: 'text', required: false, maxLength: 255 },
  { key: 'primaryContactPhone', label: 'Contact Phone', type: 'text', required: false, maxLength: 50 },
  { key: 'addressLine1', label: 'Address Line 1', type: 'text', required: false, maxLength: 200 },
  { key: 'postalCode', label: 'Postal Code', type: 'text', required: false, maxLength: 30 },
  { key: 'paymentTermCode', label: 'Payment Term Code', type: 'reference', required: false,
    maxLength: 50, referenceKind: 'payment-term',
    hint: 'The code of an existing payment term — NET30. Left blank, NET30 is used.' },
  ...ENTITY_AND_CURRENCY,
  { key: 'is1099', label: '1099 Vendor', type: 'boolean', required: false,
    hint: 'Yes/No. Blank means no.' },
  { key: 'active', label: 'Active', type: 'boolean', required: false },
]

/**
 * ⚠️ THREE FIELDS, AND THE SHORTNESS IS THE HONEST PART.
 *
 *    `project` carries legal_entity_id, customer_id, billing_type_code,
 *    payment_term_id, billing_currency_code, customer_bill_rate, budget_amount,
 *    start_date and end_date live — but `mfin-admin-descriptors.ts` declares
 *    none of them, because each needs a picker, a money type or a decision
 *    nobody has taken. The import writes through `createMasterDataRecord`, which
 *    can only carry what that descriptor declares. Offering a Start Date column
 *    that the writer would then drop is worse than not offering it.
 */
const PROJECT_FIELDS: ImportField[] = [
  { key: 'code', label: 'Project Code', type: 'code', required: true, maxLength: 50,
    hint: 'PROJ-001. Required by the database and never generated for you.' },
  { key: 'name', label: 'Project Name', type: 'text', required: true, maxLength: 200 },
  { key: 'customerCode', label: 'Customer Code', type: 'code', required: false, maxLength: 50,
    hint: 'The customer this project bills. Blank for an internal project.' },
  { key: 'paymentTermCode', label: 'Payment Term Code', type: 'reference', required: false,
    maxLength: 50, referenceKind: 'payment-term',
    hint: 'Blank: the customer’s own terms, or NET30 for an internal project.' },
  { key: 'startDate', label: 'Start Date', type: 'date', required: false, hint: 'YYYY-MM-DD.' },
  { key: 'endDate', label: 'End Date', type: 'date', required: false, hint: 'YYYY-MM-DD.' },
  ...ENTITY_AND_CURRENCY,
  { key: 'active', label: 'Active', type: 'boolean', required: false },
]

/**
 * Chart of Accounts. The target chart is the legal entity's own — the one
 * MFIN setup created — so there is no chart to choose. A parent is named by its
 * code and must exist already or appear EARLIER in the file.
 */
const ACCOUNT_FIELDS: ImportField[] = [
  { key: 'code', label: 'Account Code', type: 'code', required: true, maxLength: 30,
    hint: '6510. Must not already exist in the chart.' },
  { key: 'name', label: 'Account Name', type: 'text', required: true, maxLength: 200 },
  { key: 'type', label: 'Account Type', type: 'text', required: true, maxLength: 40,
    hint: 'Asset, Liability, Equity, Revenue (Income), Expense, or Cost of revenue.' },
  { key: 'parentCode', label: 'Parent Account Code', type: 'code', required: false, maxLength: 30,
    hint: 'The account this one sits under.' },
  { key: 'normalBalance', label: 'Normal Balance', type: 'code', required: false, maxLength: 6,
    hint: 'Debit or Credit. Blank: from the type.' },
  { key: 'allowPosting', label: 'Allow Posting', type: 'boolean', required: false,
    hint: 'No for a heading that only groups other accounts. Blank means yes.' },
  { key: 'legalEntityCode', label: 'Legal Entity Code', type: 'code', required: false, maxLength: 50,
    hint: 'Only needed when the organization has more than one legal entity.' },
  { key: 'active', label: 'Active', type: 'boolean', required: false },
]

/**
 * Open items at cut-over (20260930236000): each row becomes ONE posted invoice
 * or bill for the amount still outstanding, so ageing, statements and receipt
 * allocation work from day one.
 *
 * ⚠️ THE OTHER SIDE IS 3900 OPENING BALANCE EQUITY, NOT REVENUE OR EXPENSE.
 *    The income was recognised in the old system; posting it again here would
 *    double it. The opening trial balance (posted separately) carries the
 *    receivables/payables CONTROL totals the other way round through 3900, and
 *    the conversion panel shows 3900 at zero when the two agree.
 *
 * ⚠️ `reference` is the OLD system's invoice number — the one the customer
 *    will quote when paying. It must be unique per customer (per vendor for
 *    bills); MFIN numbers the document itself as usual.
 */
const OPEN_AR_FIELDS: ImportField[] = [
  { key: 'customerCode', label: 'Customer Code', type: 'reference', required: true, maxLength: 50,
    referenceKind: 'customer', hint: 'Must already exist — import customers first.' },
  { key: 'reference', label: 'Old Invoice Number', type: 'code', required: true, maxLength: 50,
    hint: 'The number the customer knows the invoice by.' },
  { key: 'invoiceDate', label: 'Invoice Date', type: 'date', required: true, hint: 'YYYY-MM-DD.' },
  { key: 'dueDate', label: 'Due Date', type: 'date', required: false, hint: 'YYYY-MM-DD. Blank: from the customer’s terms.' },
  { key: 'amount', label: 'Amount Outstanding', type: 'amount', required: true, maxLength: 30,
    hint: 'What is still owed, not the original total. 1250.00 — no symbols.' },
  { key: 'currencyCode', label: 'Currency', type: 'reference', required: false, maxLength: 3,
    referenceKind: 'currency', hint: 'Blank: the legal entity’s currency.' },
  { key: 'legalEntityCode', label: 'Legal Entity Code', type: 'code', required: false, maxLength: 50,
    hint: 'Only needed when the organization has more than one legal entity.' },
]

const OPEN_AP_FIELDS: ImportField[] = [
  { key: 'vendorCode', label: 'Vendor Code', type: 'reference', required: true, maxLength: 50,
    referenceKind: 'vendor', hint: 'Must already exist — import vendors first.' },
  { key: 'reference', label: 'Vendor Bill Number', type: 'code', required: true, maxLength: 50,
    hint: 'The number on the vendor’s bill.' },
  { key: 'invoiceDate', label: 'Bill Date', type: 'date', required: true, hint: 'YYYY-MM-DD.' },
  { key: 'dueDate', label: 'Due Date', type: 'date', required: false, hint: 'YYYY-MM-DD. Blank: from the vendor’s terms.' },
  { key: 'amount', label: 'Amount Outstanding', type: 'amount', required: true, maxLength: 30,
    hint: 'What is still owed, not the original total. 1250.00 — no symbols.' },
  { key: 'currencyCode', label: 'Currency', type: 'reference', required: false, maxLength: 3,
    referenceKind: 'currency', hint: 'Blank: the legal entity’s currency.' },
  { key: 'legalEntityCode', label: 'Legal Entity Code', type: 'code', required: false, maxLength: 50,
    hint: 'Only needed when the organization has more than one legal entity.' },
]

export const IMPORT_TEMPLATES: readonly ImportTemplate[] = Object.freeze([
  {
    code: 'customer', name: 'Customer Import', entityLabel: 'Customer',
    enabled: true, uniqueKey: 'code', fields: CUSTOMER_FIELDS,
  },
  {
    code: 'vendor', name: 'Vendor Import', entityLabel: 'Vendor',
    enabled: true, uniqueKey: 'code', fields: VENDOR_FIELDS,
  },
  {
    code: 'project', name: 'Project Import', entityLabel: 'Project',
    enabled: true, uniqueKey: 'code', fields: PROJECT_FIELDS,
  },
  /**
   * ⚠️ DISABLED, WITH THE REASON THE USER SEES. Both of these are wanted for
   *    onboarding and neither can be written safely today.
   */
  {
    code: 'account', name: 'Chart of Accounts Import', entityLabel: 'Account',
    enabled: true, uniqueKey: 'code', fields: ACCOUNT_FIELDS,
  },
  {
    code: 'open-ar', name: 'Open Customer Invoices (cut-over)', entityLabel: 'Open invoice',
    enabled: true, uniqueKey: 'reference', fields: OPEN_AR_FIELDS,
  },
  {
    code: 'open-ap', name: 'Open Vendor Bills (cut-over)', entityLabel: 'Open bill',
    enabled: true, uniqueKey: 'reference', fields: OPEN_AP_FIELDS,
  },
  {
    code: 'service-item', name: 'Products & Services Import', entityLabel: 'Service item',
    enabled: false, uniqueKey: 'itemCode', fields: [],
    disabledReason:
      'The service_item table exists in the database, but nothing in the application reads or '
      + 'writes it — there is no record type, no gateway and no screen. Import cannot be the '
      + 'first thing that creates one.',
  },
])

/**
 * The opening trial balance (C14b-3), a staged-only type.
 *
 * ⚠️ NOT IN `IMPORT_TEMPLATES`, ON PURPOSE. That list is the old screen's, and
 *    the old path (`fn_mfin_import_run`) has no opening-tb: a card for it there
 *    would offer an import the server refuses. Only the Import Center uses this.
 *
 *    The fields are the server's own (`fn_mfin_import_center_field_spec`):
 *    an account code and ONE side. Receivables and payables are refused here —
 *    they come from the open invoices and bills.
 */
export const OPENING_TB_TEMPLATE: ImportTemplate<'opening-tb'> = Object.freeze({
  code: 'opening-tb', name: 'Opening Trial Balance', entityLabel: 'Opening balance line',
  enabled: true, uniqueKey: 'accountCode',
  fields: [
    { key: 'accountCode', label: 'Account Code', type: 'code', required: true, maxLength: 30, referenceKind: 'account',
      hint: 'The MFin account code. Not 1100 / 2000 (control accounts) and not 3900.' },
    { key: 'debit', label: 'Debit', type: 'amount', required: false, maxLength: 30, hint: 'One side per line.' },
    { key: 'credit', label: 'Credit', type: 'amount', required: false, maxLength: 30, hint: 'One side per line.' },
  ],
}) as ImportTemplate<'opening-tb'>

export function templateFor(code: string): ImportTemplate | undefined {
  return IMPORT_TEMPLATES.find((t) => t.code === code)
}

/** The templates a user may actually choose. */
export function enabledTemplates(): ImportTemplate[] {
  return IMPORT_TEMPLATES.filter((t) => t.enabled)
}

export function requiredFields(template: ImportTemplate): ImportField[] {
  return template.fields.filter((f) => f.required)
}

// ── Value rules ─────────────────────────────────────────────────────────────

/**
 * Accepts the spellings a spreadsheet actually contains.
 *
 * ⚠️ RETURNS null FOR "I DO NOT KNOW", never false. A column full of `Y` and a
 *    column full of `banana` must not both come out as "inactive" — the first is
 *    data, the second is a mapping mistake the user needs to see.
 */
export function parseImportBoolean(raw: string): boolean | null {
  const value = raw.trim().toLowerCase()
  if (value === '') return null
  if (['true', 't', 'yes', 'y', '1', 'active'].includes(value)) return true
  if (['false', 'f', 'no', 'n', '0', 'inactive'].includes(value)) return false
  return null
}

/**
 * Every issue one cell can raise, given the field it was mapped to.
 *
 * ⚠️ TRUNCATION IS NOT SILENT AND NOT AUTOMATIC. An over-long value is
 *    REJECTED, not trimmed to fit: a customer name cut at 200 characters is a
 *    different customer, and the user is the only one who can decide what to
 *    drop.
 */
export function validateCell(field: ImportField, value: string): ImportIssue[] {
  const issues: ImportIssue[] = []
  const trimmed = value.trim()

  if (trimmed === '') {
    if (field.required) {
      issues.push({
        code: 'REQUIRED_VALUE_MISSING', fieldKey: field.key,
        message: `${field.label} is required and this row has no value for it.`,
      })
    }
    return issues
  }

  if (field.maxLength !== undefined && trimmed.length > field.maxLength) {
    issues.push({
      code: 'VALUE_TOO_LONG', fieldKey: field.key,
      message: `${field.label} allows ${field.maxLength} characters; this row has ${trimmed.length}.`,
    })
  }

  if (field.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    issues.push({
      code: 'INVALID_VALUE', fieldKey: field.key,
      message: `${field.label} must be a date written YYYY-MM-DD: "${trimmed}".`,
    })
  }

  // The server's rule exactly (fn_mfin_import_run): digits, optional decimals,
  // more than zero. A symbol or a thousands separator is refused, not guessed.
  if (field.type === 'amount' && (!/^\d+(\.\d+)?$/.test(trimmed) || /^0+(\.0+)?$/.test(trimmed))) {
    issues.push({
      code: 'INVALID_VALUE', fieldKey: field.key,
      message: `${field.label} must be a positive number without currency symbols or thousands separators: "${trimmed}".`,
    })
  }

  if (field.type === 'boolean' && parseImportBoolean(trimmed) === null) {
    issues.push({
      code: 'UNPARSEABLE_BOOLEAN', fieldKey: field.key,
      message: `${field.label} could not be read as yes or no: "${trimmed}".`,
    })
  }

  return issues
}

/** The row's verdict, from the issues it collected. */
export function statusForIssues(issues: readonly ImportIssue[]): ImportRowStatus {
  if (issues.some((i) => issueBlocks(i.code))) return 'rejected'
  return issues.length > 0 ? 'warning' : 'valid'
}
