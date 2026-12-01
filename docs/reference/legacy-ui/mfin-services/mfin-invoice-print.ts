import { createMfinMasterDataGateway } from './mfin-master-data.gateway'
import { dbFrom } from '../../../lib/db'
import { loadProposalRenderOptions } from './mfin-invoice-render'

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * A CUSTOMER INVOICE, READ FOR A HUMAN TO LOOK AT.
 * ═════════════════════════════════════════════════════════════════════════════
 *
 * ⚠️ ADDITIVE. IT DOES NOT TOUCH `getArInvoice`.
 *
 *    `CanonicalInvoice` is the read-back-after-create model: the header amounts
 *    and a LINE COUNT, because what that call has to prove is that the
 *    transaction landed. It is called on the create path, it is covered by the
 *    canonical invoice tests, and widening it to carry a customer name and a
 *    line list would change a read model the create flow depends on in order to
 *    serve a screen that did not exist. So this is a second, separate read with
 *    a different question.
 *
 * ⚠️ EVERY REFERENCE IS RESOLVED TO A LABEL HERE, NOT IN THE COMPONENT. A print
 *    view that receives ids and resolves them while rendering prints whatever
 *    has arrived by the time the browser dialog opens — which on a slow read is
 *    a page of blanks or, worse, a page of uuids. Resolving first means the
 *    document is complete before it can be printed.
 *
 * ⚠️ AND NO ID REACHES THE DOCUMENT. `InvoicePrintModel` carries `id` for React
 *    keys and nothing else; there is no field on it a template could print that
 *    would put a uuid on paper. A missing label is the word "Not available",
 *    never the key behind it.
 */
export interface InvoicePrintLine {
  id: string
  lineNumber: number
  description: string
  /** The stored decimal strings, verbatim. Formatting belongs to the view. */
  quantity: string
  unitPrice: string
  lineAmount: string
  taxAmount: string
  projectLabel: string | null
  accountLabel: string | null
}

export interface InvoicePrintModel {
  id: string
  invoiceNumber: string
  /**
   * ⚠️ AP ONLY, AND IT IS A SECOND NUMBER RATHER THAN A RENAME. On a vendor bill
   *    `invoiceNumber` is the VENDOR's own number — the one printed on the paper
   *    they sent — and `internalDocumentNumber` is the one this system issued
   *    from `document_sequence`. Both belong on the document: the first is what
   *    the vendor will quote back, the second is what this organization files it
   *    under. `null` on AR, which has only the issued number.
   */
  internalDocumentNumber: string | null
  /** 'Invoice' for AR, 'Vendor invoice' for AP. */
  documentTitle: string
  /** 'Customer' or 'Vendor' — the heading above `customerLabel`. */
  partyHeading: string
  invoiceDate: string | null
  dueDate: string | null
  organizationName: string
  legalEntityLabel: string | null
  customerLabel: string | null
  accountingBookLabel: string | null
  paymentTermLabel: string | null
  currencyCode: string | null
  subtotal: string
  tax: string
  total: string
  outstanding: string
  /** The DERIVED status word, never the raw `status_code`. */
  status: string
  /**
   * The raw `status_code` and legal entity — read for ONE purpose: the POSTED gate on the PDF
   * Print/Export and the template lookup. Display still uses `status`. Optional so a model built
   * without them (older callers, test doubles) simply gets the legacy print/CSV buttons.
   */
  statusCode?: string
  legalEntityId?: string
  lines: InvoicePrintLine[]
  /**
   * AR only: the dates the work covers, as saved (migration 20261108110000). `null` when none was stated
   * or the column does not exist yet. Never the accounting period.
   */
  servicePeriod?: { start: string; end: string } | null
}


/** One read per reference table, keyed by id. Missing ids simply do not appear. */
async function labelMap(
  table: string, idColumn: string, labelColumns: readonly string[], ids: readonly string[],
): Promise<Map<string, string>> {
  const map = new Map<string, string>()
  const wanted = Array.from(new Set(ids.filter((v) => v)))
  if (wanted.length === 0) return map
  const { data, error } = await dbFrom(table).select([idColumn, ...labelColumns].join(', ')).in(idColumn, wanted)
  if (error || !data) return map
  for (const row of data as unknown as Record<string, unknown>[]) {
    const id = row[idColumn]
    if (typeof id !== 'string') continue
    const parts = labelColumns.map((c) => row[c]).filter((v): v is string => typeof v === 'string' && v !== '')
    if (parts.length) map.set(id, parts.join(' — '))
  }
  return map
}

const text = (v: unknown): string => (v === null || v === undefined ? '' : String(v))

/**
 * Reads one AR invoice and everything needed to print it.
 *
 * ⚠️ Returns `null` for "no such invoice", and THROWS for a refused read. A
 *    refusal rendered as an empty invoice is the failure this codebase asserts
 *    against everywhere else; printing a blank document would be its worst form.
 */
export async function loadArInvoiceForPrint(
  organizationId: number,
  invoiceId: string,
  organizationName: string,
): Promise<InvoicePrintModel | null> {
  return loadInvoiceForPrint('in', organizationId, invoiceId, organizationName)
}

/**
 * ⚠️ THE SAME DOCUMENT FROM THE OTHER SIDE OF THE LEDGER. Four table and column
 *    names differ and nothing else does, so they are declared once in `SHAPE`
 *    below rather than copied into a second loader that would drift.
 *
 * ⚠️ AND THE PARTY READ CHANGES WITH IT. `vendor` is a different table with a
 *    different code/name pair; asking `customer` for a vendor id resolves
 *    nothing and prints "Not available" on every vendor bill.
 */
export async function loadApInvoiceForPrint(
  organizationId: number,
  invoiceId: string,
  organizationName: string,
): Promise<InvoicePrintModel | null> {
  return loadInvoiceForPrint('out', organizationId, invoiceId, organizationName)
}

/** Everything that differs between an AR invoice and an AP bill. */
const SHAPE = {
  in: {
    table: 'ar_invoice', lineTable: 'ar_invoice_line', lineParent: 'ar_invoice_id',
    numberColumn: 'invoice_number', partyColumn: 'customer_id',
    partyTable: 'customer', partyLabelColumns: ['customer_code', 'customer_name'] as const,
    accountColumn: 'revenue_account_id',
    documentTitle: 'Invoice', partyHeading: 'Customer',
  },
  out: {
    table: 'ap_invoice', lineTable: 'ap_invoice_line', lineParent: 'ap_invoice_id',
    numberColumn: 'vendor_invoice_number', partyColumn: 'vendor_id',
    partyTable: 'vendor', partyLabelColumns: ['vendor_code', 'vendor_name'] as const,
    accountColumn: 'expense_or_asset_account_id',
    documentTitle: 'Vendor invoice', partyHeading: 'Vendor',
  },
} as const

async function loadInvoiceForPrint(
  direction: 'in' | 'out',
  organizationId: number,
  invoiceId: string,
  organizationName: string,
): Promise<InvoicePrintModel | null> {
  const shape = SHAPE[direction]
  const { data: header, error } = await dbFrom(shape.table)
    .select(`id, ${shape.numberColumn}, invoice_date, due_date, legal_entity_id, ` +
            `${shape.partyColumn}, accounting_book_id, payment_term_id, ` +
            'transaction_currency_code, status_code, ' +
            'subtotal_txn_amount, tax_txn_amount, total_txn_amount, outstanding_txn_amount' +
            (direction === 'out' ? ', internal_document_number' : ''))
    .eq('id', invoiceId).maybeSingle()
  if (error) throw error
  if (!header) return null
  const h = header as unknown as Record<string, unknown>

  const { data: lineRows, error: lineError } = await dbFrom(shape.lineTable)
    .select('id, line_number, description, quantity, unit_price, line_amount, tax_amount, ' +
            `project_id, ${shape.accountColumn}`)
    .eq(shape.lineParent, invoiceId).order('line_number', { ascending: true })
  if (lineError) throw lineError
  const rows = (lineRows ?? []) as unknown as Record<string, unknown>[]

  // ── The saved service period (AR). A SEPARATE, forgiving read: a database without the column answers with
  //    an error here, and the invoice must still open. ───────────────────────────────────────────────────
  let servicePeriod: { start: string; end: string } | null = null
  if (direction === 'in') {
    try {
      const { data: sp, error: spError } = await dbFrom('ar_invoice')
        .select('service_period_start, service_period_end').eq('id', invoiceId).maybeSingle()
      const r = (sp ?? {}) as Record<string, unknown>
      if (!spError && typeof r.service_period_start === 'string' && typeof r.service_period_end === 'string') {
        servicePeriod = { start: r.service_period_start, end: r.service_period_end }
      }
    } catch { /* not stated, or not migrated: print falls back to what the server's render model says */ }
    // An invoice generated from a recurring proposal keeps its period on the PROPOSAL (render_options); the
    // invoice's own saved period, when there is one, outranks it. Forgiving: {} on any failure (G30).
    if (!servicePeriod) {
      const fromProposal = await loadProposalRenderOptions(invoiceId)
      if (fromProposal.servicePeriodStart && fromProposal.servicePeriodEnd) {
        servicePeriod = { start: fromProposal.servicePeriodStart, end: fromProposal.servicePeriodEnd }
      }
    }
  }

  // ── Every reference, resolved before anything is rendered ──────────────────
  const [entities, customers, books, terms, projects] = await Promise.all([
    labelMap('legal_entity', 'id', ['legal_name'], [text(h.legal_entity_id)]),
    labelMap(shape.partyTable, 'id', shape.partyLabelColumns, [text(h[shape.partyColumn])]),
    labelMap('accounting_book', 'id', ['book_code', 'book_name'], [text(h.accounting_book_id)]),
    labelMap('payment_term', 'id', ['term_code', 'term_name'], [text(h.payment_term_id)]),
    labelMap('project', 'id', ['project_code', 'project_name'], rows.map((r) => text(r.project_id))),
  ])

  // ⚠️ Accounts come through the master-data gateway rather than a direct read:
  //    an account's tenancy is its chart's, so the gateway is what already knows
  //    how to ask for them within this organization.
  const accountLabels = new Map<string, string>()
  try {
    const master = createMfinMasterDataGateway(organizationId)
    const charts = await master.listChartsOfAccounts({ page: 1, pageSize: 200, status: 'all' })
    const accountPages = await Promise.all(charts.rows.map((coa) =>
      master.listAccounts(coa.id, { page: 1, pageSize: 500, status: 'all' })))
    for (const page of accountPages) {
      for (const a of page.rows) {
        const label = a.accountCode && a.accountName ? `${a.accountCode} — ${a.accountName}` : a.accountName || a.accountCode
        if (label) accountLabels.set(a.id, label)
      }
    }
  } catch {
    // A refused account read leaves the column reading "Not available" rather
    // than failing the whole document — the invoice is still complete without it.
  }

  const outstanding = text(h.outstanding_txn_amount)
  const total = text(h.total_txn_amount)

  return {
    id: text(h.id),
    invoiceNumber: text(h[shape.numberColumn]),
    internalDocumentNumber: direction === 'out'
      ? (text(h.internal_document_number) || null)
      : null,
    documentTitle: shape.documentTitle,
    partyHeading: shape.partyHeading,
    invoiceDate: text(h.invoice_date) || null,
    dueDate: text(h.due_date) || null,
    organizationName,
    legalEntityLabel: entities.get(text(h.legal_entity_id)) ?? null,
    customerLabel: customers.get(text(h[shape.partyColumn])) ?? null,
    accountingBookLabel: books.get(text(h.accounting_book_id)) ?? null,
    paymentTermLabel: terms.get(text(h.payment_term_id)) ?? null,
    currencyCode: text(h.transaction_currency_code) || null,
    subtotal: text(h.subtotal_txn_amount),
    tax: text(h.tax_txn_amount),
    total,
    outstanding,
    status: printableStatus(text(h.status_code), outstanding, total),
    statusCode: text(h.status_code),
    legalEntityId: text(h.legal_entity_id),
    servicePeriod,
    lines: rows.map((r) => ({
      id: text(r.id),
      lineNumber: Number(r.line_number ?? 0),
      description: text(r.description),
      quantity: text(r.quantity),
      unitPrice: text(r.unit_price),
      lineAmount: text(r.line_amount),
      taxAmount: text(r.tax_amount),
      projectLabel: projects.get(text(r.project_id)) ?? null,
      accountLabel: accountLabels.get(text(r[shape.accountColumn])) ?? null,
    })),
  }
}

/**
 * ⚠️ THE SAME PRECEDENCE AS `deriveCanonicalStatus`, AND FOR THE SAME REASON:
 *    `status_code` is written 'DRAFT' at creation and nothing moves it, so a
 *    document that printed the stored code would say "Draft" on a fully paid
 *    invoice. Settlement is read from the amounts, which the settlement RPCs do
 *    maintain.
 *
 * ⚠️ It returns a WORD, not a code. Nothing here invents a status the system
 *    does not already derive on the Money In list.
 */
export function printableStatus(statusCode: string, outstanding: string, total: string): string {
  // ⚠️ A void document prints as VOID. Its outstanding is zero, so the
  //    settlement branch below would otherwise print "Paid" on a cancelled one.
  if (statusCode === 'VOID') return 'Void'
  const out = Number(outstanding)
  const tot = Number(total)
  if (Number.isFinite(out) && out <= 0 && Number.isFinite(tot) && tot > 0) return 'Paid'
  if (Number.isFinite(out) && Number.isFinite(tot) && out < tot) return 'Partially paid'
  if (statusCode === 'DRAFT') return 'Draft'
  return statusCode ? statusCode.charAt(0) + statusCode.slice(1).toLowerCase() : 'Outstanding'
}

/**
 * The invoice as CSV.
 *
 * ⚠️ CSV RATHER THAN A PDF DEPENDENCY. The brief asks for "a lightweight
 *    deterministic export format appropriate to the current stack rather than
 *    introducing a large dependency", and this repository has no PDF library
 *    and no export utility of any kind — `grep` finds neither. CSV opens in
 *    every finance tool the recipient already has, and the PRINT action covers
 *    the paper case through the browser, which is the stack's own PDF writer.
 *
 * ⚠️ Every value is quoted and every embedded quote doubled. An invoice
 *    description containing a comma is not exotic — "Consulting, phase 2" is the
 *    normal case — and an unquoted export silently shifts every column after it.
 */
export function invoiceToCsv(model: InvoicePrintModel): string {
  const q = (v: string | number | null): string => `"${String(v ?? '').replace(/"/g, '""')}"`
  const rows: string[][] = [
    [`${model.documentTitle} number`, model.invoiceNumber],
    // ⚠️ Only when there IS one. An empty "Internal document number" row on every
    //    AR export would read as a field nobody filled in.
    ...(model.internalDocumentNumber
      ? [['Internal document number', model.internalDocumentNumber]] : []),
    ['Status', model.status],
    ['Organization', model.organizationName],
    ['Legal entity', model.legalEntityLabel ?? 'Not available'],
    [model.partyHeading, model.customerLabel ?? 'Not available'],
    ['Accounting book', model.accountingBookLabel ?? 'Not available'],
    ['Payment terms', model.paymentTermLabel ?? 'Not available'],
    ['Invoice date', model.invoiceDate ?? ''],
    ['Due date', model.dueDate ?? ''],
    ['Currency', model.currencyCode ?? ''],
    [],
    ['Line', 'Description', 'Project', 'Account', 'Quantity / hours', 'Rate', 'Tax', 'Amount'],
    ...model.lines.map((l) => [
      String(l.lineNumber), l.description, l.projectLabel ?? '', l.accountLabel ?? '',
      l.quantity, l.unitPrice, l.taxAmount, l.lineAmount,
    ]),
    [],
    ['Subtotal', model.subtotal],
    ['Tax', model.tax],
    ['Total', model.total],
    ['Outstanding', model.outstanding],
  ]
  return rows.map((r) => r.map(q).join(',')).join('\r\n')
}
