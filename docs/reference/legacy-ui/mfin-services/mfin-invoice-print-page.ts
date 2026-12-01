import { dbFrom } from '../../../lib/db'
import { describeDbError } from '../ai/services/app-error-codes'
import { listBankAccounts, type BankAccountRecord } from './bank-account.service'
import { loadArInvoiceForPrint, type InvoicePrintModel } from './mfin-invoice-print'
import {
  cleanRenderOptions, getInvoiceRenderModel, loadProposalRenderOptions, resolveLogoDataUrl, type InvoiceRenderModel, type RenderOptions,
} from './mfin-invoice-render'
import type { PaymentAccount } from '../invoice/invoice-view'
import { HELD_RENDER_STATUS } from './mfin-held-status'

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * MFIN-002 — EVERYTHING THE DEDICATED PRINT PAGE SHOWS, READ AND NOTHING WRITTEN.
 * ═════════════════════════════════════════════════════════════════════════════
 *
 * ⚠️ READ-ONLY BY CONSTRUCTION. Every call here is an RLS-gated SELECT or the existing render-model
 *    read RPC. Nothing imports a create, post, void or update path, so this page cannot change an
 *    amount, a tax figure or a status — the figures it prints are the stored ones.
 *
 * ⚠️ THE FIGURES COME FROM THE INVOICE ROW, FOR EVERY STATUS. `loadArInvoiceForPrint` reads
 *    `ar_invoice` and its lines directly, so a DRAFT prints as well as a POSTED invoice (the preview
 *    modal refuses a draft — audit D2-1). The stored `status_code` decides the watermark.
 *
 * ⚠️ PRESENTATION IS LAYERED ON, AND EVERY GAP IS SAID OUT LOUD. The issuer's address, the logo and
 *    the customer's address are only in the server render model, so it is asked first. If it
 *    refuses (its source is not in this repository, so whether it serves a DRAFT is not known
 *    here), the document is built from the invoice row alone and the page says what is missing.
 *    The same for the template and the bank account: a failed read is a NOTICE on the page, never
 *    an empty field that looks like "this organization has none".
 */

/** An `invoice_template` row, as much of it as printing needs. */
export interface PrintTemplate {
  id: string
  code: string | null
  name: string
  isDefault: boolean
  footerText: string | null
}

/** The built-in look, used when the legal entity has no template row. */
export const BUILT_IN_CLASSIC = { id: null, code: 'CLASSIC', name: 'Classic', layout: 'classic' } as const

export interface InvoicePrintPage {
  model: InvoiceRenderModel
  logo: string | null
  paymentAccount: PaymentAccount | null
  /** The stored `status_code` — 'DRAFT', 'POSTED', 'VOID'. */
  statusCode: string
  /** Which template was applied: a row's name, or "Classic (built-in)". */
  templateLabel: string
  /** What could not be read, in words for the person printing. Empty when everything loaded. */
  notices: string[]
  /** The legal entity's active templates, for the Print options panel. Empty when none exist or the read failed. */
  templates: PrintTemplate[]
  /**
   * Sprint 7.5: a HELD invoice (saved outside the ledger, editable until its first payment). It prints and downloads as a NORMAL invoice:
   * no DRAFT title and no watermark. Only a DRAFT that is not held keeps the draft look. `statusCode` stays what the database says.
   */
  held: boolean
}

/**
 * What the Print options panel chose for THIS print and PDF (G13). Never saved anywhere: it lives in the
 * page's state and is passed to the render-model read as that call's options, exactly as the options dialog
 * did before Sprint 1.5. Every field is optional; an absent one falls back (see the precedence below).
 */
export interface PrintOverrides {
  templateId?: string
  consultantNames?: string[]
  servicePeriodStart?: string
  servicePeriodEnd?: string
}

/** ACTIVE templates of one legal entity. Throws on a refused read; `[]` means none exist. */
export async function loadPrintTemplates(legalEntityId: string): Promise<PrintTemplate[]> {
  const { data, error } = await dbFrom('invoice_template')
    .select('id, template_code, template_name, is_default, footer_text, status')
    .eq('status', 'ACTIVE').eq('legal_entity_id', legalEntityId)
  if (error) throw new Error(describeDbError(error).message)
  return ((data ?? []) as unknown as Record<string, unknown>[]).map((t) => ({
    id: String(t.id),
    code: typeof t.template_code === 'string' ? t.template_code : null,
    name: String(t.template_name ?? ''),
    isDefault: t.is_default === true,
    footerText: typeof t.footer_text === 'string' && t.footer_text.trim() ? t.footer_text : null,
  }))
}

/** The entity's default template; else its CLASSIC one; else none (→ the built-in Classic). */
export function chooseTemplate(list: readonly PrintTemplate[]): PrintTemplate | null {
  return list.find((t) => t.isDefault)
    ?? list.find((t) => (t.code ?? '').trim().toUpperCase() === 'CLASSIC')
    ?? null
}

/**
 * The legal entity's default internal bank account, reduced to what may be printed: bank name,
 * holder and the last four digits. ⚠️ Never the full or masked number — `toPaymentAccount` does not
 * read them. `null` when the entity has no default ACTIVE organization account.
 */
export function defaultPaymentAccount(accounts: readonly BankAccountRecord[], legalEntityId: string): PaymentAccount | null {
  const own = accounts.filter((a) => a.ownerType === 'ORGANIZATION' && a.legalEntityId === legalEntityId
    && a.status.toUpperCase() === 'ACTIVE')
  const chosen = own.find((a) => a.isDefault)
  return chosen ? toPaymentAccount(chosen) : null
}

function toPaymentAccount(a: BankAccountRecord): PaymentAccount {
  const last4 = (a.accountNumberLast4 ?? '').replace(/\D/g, '').slice(-4)
  return { bankName: a.bankName, accountHolderName: a.accountHolderName, last4: last4 || null }
}

/**
 * The document built from the invoice row alone, for when the server render model is unavailable.
 * ⚠️ No figure is computed: every amount is the stored decimal string. `paid` is left at 0 rather
 *    than derived, which only hides the Paid / Balance Due rows.
 */
export function renderModelFromRow(p: InvoicePrintModel, template: PrintTemplate | null, saved: RenderOptions = {}): InvoiceRenderModel {
  const names = saved.consultantNames ?? []
  return {
    schemaVersion: 1, frozen: false,
    template: template
      ? { id: template.id, code: template.code, name: template.name, layout: null }
      : { ...BUILT_IN_CLASSIC },
    options: { showTaxRow: true, ...(names.length ? { showConsultant: true } : {}) },
    invoice: {
      id: p.id, number: p.invoiceNumber, status: p.statusCode ?? '',
      invoiceDate: p.invoiceDate, dueDate: p.dueDate, currency: p.currencyCode,
      paymentTermName: p.paymentTermLabel, dueDays: null,
    },
    issuer: { name: p.legalEntityLabel ?? p.organizationName, addressLines: [], logoPath: null, primaryColor: null },
    customer: { id: '', name: p.customerLabel ?? '', addressLines: [] },
    servicePeriod: { start: p.servicePeriod?.start ?? saved.servicePeriodStart ?? null, end: p.servicePeriod?.end ?? saved.servicePeriodEnd ?? null },
    consultants: names.map((name) => ({ name })), consultantsSource: names.length ? 'MANUAL' : null,
    lines: p.lines.map((l) => ({
      lineNumber: l.lineNumber, description: l.description, projectCode: null, projectName: null,
      quantity: l.quantity, unitPrice: l.unitPrice, amount: l.lineAmount, taxAmount: l.taxAmount,
    })),
    totals: { subtotal: p.subtotal, tax: p.tax, total: p.total, paid: 0, credited: 0, outstanding: p.outstanding },
    footerText: template?.footerText ?? null,
  }
}

/**
 * Loads one customer invoice for the print page. `null` = no such invoice; throws = the invoice
 * itself could not be read (a refusal is never shown as an empty document).
 */
export async function loadInvoicePrintPage(
  organizationId: number, invoiceId: string, organizationName: string, fallbackLogoPath: string | null,
  overrides: PrintOverrides = {}, options: { checkHold?: boolean } = {},
): Promise<InvoicePrintPage | null> {
  const row = await loadArInvoiceForPrint(organizationId, invoiceId, organizationName)
  if (!row) return null
  const statusCode = (row.statusCode ?? '').toUpperCase()
  const notices: string[] = []
  const legalEntityId = row.legalEntityId ?? ''

  // ⚠️ Sprint 7.5: whether this DRAFT is HELD is read only when the capability probe found `posting_hold` (checkHold) and only for a
  //    DRAFT. A held invoice prints as a NORMAL invoice. If that read fails the page still prints, WITH the DRAFT mark, and says why.
  let held = false
  if (options.checkHold && statusCode === 'DRAFT') {
    try { held = await readPostingHold(invoiceId) } catch { notices.push('Whether this draft is held could not be read, so it prints with the DRAFT mark.') }
  }

  const [templatesResult, accountsResult] = await Promise.allSettled([
    legalEntityId ? loadPrintTemplates(legalEntityId) : Promise.resolve([] as PrintTemplate[]),
    legalEntityId ? listBankAccounts() : Promise.resolve(null),
  ])
  let template: PrintTemplate | null = null
  let templates: PrintTemplate[] = []
  if (templatesResult.status === 'fulfilled') {
    templates = templatesResult.value
    // The panel's template, when it is one of this entity's; otherwise the entity's default.
    template = templates.find((t) => t.id === overrides.templateId) ?? chooseTemplate(templates)
  } else notices.push('The invoice template could not be read, so the built-in Classic layout is used.')

  let paymentAccount: PaymentAccount | null = null
  if (accountsResult.status === 'fulfilled') {
    paymentAccount = accountsResult.value ? defaultPaymentAccount(accountsResult.value.rows, legalEntityId) : null
    if (!paymentAccount) notices.push('This legal entity has no default bank account, so no bank details are printed.')
  } else {
    notices.push('The bank account could not be read, so no bank details are printed.')
  }

  // The options SAVED with the invoice. A recurring proposal keeps its consultant names and service period in
  // recurring_invoice_proposal.render_options; the invoice it generated reads them from there (G30: Step 5 had
  // dropped this read, so those invoices lost their consultants). The invoice's OWN saved period (the Service month)
  // outranks the proposal's. Without any, the server shows the ACCOUNTING period and its own consultant fallback.
  // A forgiving read: loadProposalRenderOptions answers {} on any failure.
  const proposal = await loadProposalRenderOptions(invoiceId)
  //
  // PRECEDENCE (G13, no migration): the Print options panel, then the invoice's own saved period, then the recurring
  // proposal's options (G30), then the defaults. Panel values are for this print and PDF only; nothing is saved.
  const panel = cleanRenderOptions({
    consultantNames: overrides.consultantNames,
    ...(overrides.servicePeriodStart && overrides.servicePeriodEnd
      ? { servicePeriodStart: overrides.servicePeriodStart, servicePeriodEnd: overrides.servicePeriodEnd } : {}),
  })
  const saved = cleanRenderOptions({
    ...proposal,
    ...(row.servicePeriod ? { servicePeriodStart: row.servicePeriod.start, servicePeriodEnd: row.servicePeriod.end } : {}),
    ...panel,
  })

  let model: InvoiceRenderModel
  try {
    const server = await getInvoiceRenderModel(invoiceId, template?.id ?? null, saved)
    model = {
      ...server,
      // The stored status decides the watermark; the template row supplies the footer when the
      // model has none; tax is always shown on paper (presentation only).
      invoice: { ...server.invoice, status: statusCode || server.invoice.status, currency: server.invoice.currency ?? row.currencyCode },
      template: template ? server.template : { ...BUILT_IN_CLASSIC },
      options: { ...server.options, showTaxRow: true },
      footerText: server.footerText ?? template?.footerText ?? null,
    }
  } catch {
    model = renderModelFromRow(row, template, saved)
    notices.push('The issuer and customer addresses are not available for this invoice, so only names are printed.')
  }
  // The DRAFT title and watermark follow `invoice.status` (buildInvoiceView), and the page, the print copy and the PDF all build from this one
  // model, so they agree. A held invoice carries another word there; the stored status is not touched, and `statusCode` below stays what the
  // database says.
  if (held) model = { ...model, invoice: { ...model.invoice, status: HELD_RENDER_STATUS } }
  const logo = await resolveLogoDataUrl(model.issuer.logoPath ?? fallbackLogoPath)
  return {
    model, logo, paymentAccount, statusCode, notices, templates, held,
    templateLabel: template ? template.name : 'Classic (built-in)',
  }
}

/** `ar_invoice.posting_hold` of one invoice. Only called after the probe found the column. */
async function readPostingHold(invoiceId: string): Promise<boolean> {
  const { data, error } = await dbFrom('ar_invoice').select('posting_hold').eq('id', invoiceId).maybeSingle()
  if (error) throw new Error(error.message)
  return (data as { posting_hold?: unknown } | null)?.posting_hold === true
}
