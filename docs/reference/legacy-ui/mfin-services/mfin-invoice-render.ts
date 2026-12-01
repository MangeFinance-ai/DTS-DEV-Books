import { dbFrom, dbRpc } from '../../../lib/db'
import { supabase } from '../../../lib/supabase'
import { describeDbError } from '../ai/services/app-error-codes'
import { formatCurrency } from '../vendor/lib/format-money'

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * THE PRINTABLE AR INVOICE: THE SERVER'S RENDER MODEL, AND NOTHING COMPUTED HERE.
 * ═════════════════════════════════════════════════════════════════════════════
 *
 * `fn_mfin_get_ar_invoice_render_model` returns every figure on the page —
 * subtotal, tax, total, paid, outstanding. This file reads them and formats
 * them for display; it never adds, rounds or re-derives one. The numbers are
 * the server's, exactly as the create flow's are.
 *
 * ⚠️ NEVER LOG THE MODEL. It is a customer's billing document. Errors are
 *    reduced to a sentence by `describeDbError` before they leave this file.
 */

export interface RenderOptions {
  showConsultant?: boolean
  showEndClient?: boolean
  showTaxRow?: boolean
  /** Up to 10, 120 characters each — the server enforces it; the panel limits input to match. */
  consultantNames?: string[]
  /** YYYY-MM-DD */
  servicePeriodStart?: string
  servicePeriodEnd?: string
}

export const MAX_CONSULTANTS = 10
export const MAX_CONSULTANT_LENGTH = 120

export interface InvoiceRenderModel {
  schemaVersion: number
  frozen: boolean
  template: { id: string | null; code: string | null; name: string | null; layout: string | null }
  options: RenderOptions
  invoice: {
    id: string; number: string; status: string
    invoiceDate: string | null; dueDate: string | null
    /** The invoice's transaction currency. Null only when the server sent none — never defaulted. */
    currency: string | null; paymentTermName: string | null; dueDays: number | null
  }
  issuer: { name: string; addressLines: string[]; logoPath: string | null; primaryColor: string | null }
  customer: { id: string; name: string; addressLines: string[] }
  servicePeriod: { start: string | null; end: string | null }
  consultants: { name: string; hours?: number | string | null }[]
  consultantsSource: string | null
  lines: {
    lineNumber: number; description: string
    projectCode: string | null; projectName: string | null
    quantity: number | string; unitPrice: number | string; amount: number | string; taxAmount: number | string
  }[]
  totals: {
    subtotal: number | string; tax: number | string; total: number | string
    paid: number | string; credited: number | string; outstanding: number | string
  }
  footerText: string | null
}

// ── Formatting (display only) ────────────────────────────────────────────────

/**
 * Money in the invoice's own currency, through the ONE product formatter (MFIN-003): INR in
 * Indian grouping, a null currency as a bare number. An invalid code degrades to plain 2dp,
 * never throws.
 */
export function formatMoney(value: number | string | null | undefined, currency: string | null): string {
  const n = Number(value ?? 0)
  const safe = Number.isFinite(n) ? n : 0
  try {
    return formatCurrency(safe, { decimals: 2, currency })
  } catch {
    return safe.toFixed(2)
  }
}

const QTY = new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 })
export function formatQuantity(value: number | string | null | undefined): string {
  const n = Number(value ?? 0)
  return QTY.format(Number.isFinite(n) ? n : 0)
}

/**
 * YYYY-MM-DD -> MM/DD/YYYY by splitting the string. ⚠️ Never `new Date(s)`: that parses as UTC
 * midnight and renders the previous day anywhere west of Greenwich.
 */
export function formatDate(iso: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '')
  return m ? `${m[2]}/${m[3]}/${m[1]}` : ''
}

export function paymentNote(dueDays: number | null | undefined): string {
  return dueDays ? `Please process payment within ${dueDays} days of the invoice date.` : 'Payment is due upon receipt.'
}

// ── Reads ────────────────────────────────────────────────────────────────────

/** Whitelists the keys the RPC accepts (it rejects unknown keys) and drops empties. */
export function cleanRenderOptions(raw: unknown): RenderOptions {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out: RenderOptions = {}
  for (const k of ['showConsultant', 'showEndClient', 'showTaxRow'] as const) {
    if (typeof r[k] === 'boolean') out[k] = r[k]
  }
  if (Array.isArray(r.consultantNames)) {
    const names = r.consultantNames
      .filter((n): n is string => typeof n === 'string')
      .map((n) => n.trim().slice(0, MAX_CONSULTANT_LENGTH))
      .filter(Boolean)
      .slice(0, MAX_CONSULTANTS)
    if (names.length) out.consultantNames = names
  }
  const date = /^\d{4}-\d{2}-\d{2}$/
  if (typeof r.servicePeriodStart === 'string' && date.test(r.servicePeriodStart)) out.servicePeriodStart = r.servicePeriodStart
  if (typeof r.servicePeriodEnd === 'string' && date.test(r.servicePeriodEnd)) out.servicePeriodEnd = r.servicePeriodEnd
  return out
}

export async function getInvoiceRenderModel(
  invoiceId: string, templateId: string | null, options: RenderOptions,
): Promise<InvoiceRenderModel> {
  const clean = cleanRenderOptions(options)
  const { data, error } = await dbRpc('fn_mfin_get_ar_invoice_render_model', {
    p_invoice_id: invoiceId,
    p_template_id: templateId,
    p_options: Object.keys(clean).length ? clean : null,
  })
  if (error) throw new Error(describeDbError(error).message)
  return normalizeRenderModel(data)
}

/** The server's jsonb, with every container defaulted so the document can't crash on a thin model. */
export function normalizeRenderModel(raw: unknown): InvoiceRenderModel {
  const m = (raw ?? {}) as Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
  const inv = m.invoice ?? {}
  const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x !== '') : [])
  return {
    schemaVersion: Number(m.schemaVersion ?? 1),
    frozen: m.frozen === true,
    template: { id: m.template?.id ?? null, code: m.template?.code ?? null, name: m.template?.name ?? null, layout: m.template?.layout ?? null },
    options: cleanRenderOptions(m.options),
    invoice: {
      id: String(inv.id ?? ''), number: String(inv.number ?? ''), status: String(inv.status ?? ''),
      invoiceDate: inv.invoiceDate ?? null, dueDate: inv.dueDate ?? null,
      // MFIN-003: no 'USD' default. A model with no currency renders bare numbers.
      currency: typeof inv.currency === 'string' && inv.currency.trim() ? inv.currency.trim() : null,
      paymentTermName: inv.paymentTermName ?? null,
      dueDays: inv.dueDays === null || inv.dueDays === undefined ? null : Number(inv.dueDays),
    },
    issuer: {
      name: String(m.issuer?.name ?? ''), addressLines: strs(m.issuer?.addressLines),
      logoPath: m.issuer?.logoPath ?? null, primaryColor: m.issuer?.primaryColor ?? null,
    },
    customer: { id: String(m.customer?.id ?? ''), name: String(m.customer?.name ?? ''), addressLines: strs(m.customer?.addressLines) },
    servicePeriod: { start: m.servicePeriod?.start ?? null, end: m.servicePeriod?.end ?? null },
    consultants: Array.isArray(m.consultants) ? m.consultants.filter((c: any) => c && typeof c.name === 'string' && c.name) : [], // eslint-disable-line @typescript-eslint/no-explicit-any
    consultantsSource: m.consultantsSource ?? null,
    lines: Array.isArray(m.lines) ? m.lines : [],
    totals: {
      subtotal: m.totals?.subtotal ?? 0, tax: m.totals?.tax ?? 0, total: m.totals?.total ?? 0,
      paid: m.totals?.paid ?? 0, credited: m.totals?.credited ?? 0, outstanding: m.totals?.outstanding ?? 0,
    },
    footerText: m.footerText ?? null,
  }
}

export interface InvoiceTemplateOption { id: string; name: string; isDefault: boolean }

/** ACTIVE templates of the invoice's legal entity; the default sorts first. Empty = hide the picker, send null. */
export async function listInvoiceTemplates(legalEntityId: string): Promise<InvoiceTemplateOption[]> {
  const { data, error } = await dbFrom('invoice_template')
    .select('id, template_name, legal_entity_id, is_default, status, template_type')
    .eq('status', 'ACTIVE').eq('legal_entity_id', legalEntityId)
    // Payroll templates share this table (file 18); an invoice must never list or pick one.
    .eq('template_type', 'INVOICE')
  if (error) throw new Error(describeDbError(error).message)
  return ((data ?? []) as unknown as { id: string; template_name: string; is_default: boolean }[])
    .map((t) => ({ id: t.id, name: t.template_name, isDefault: t.is_default === true }))
    .sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || a.name.localeCompare(b.name))
}

/** Prefill for an invoice that came from a recurring proposal; `{}` for any other invoice. */
export async function loadProposalRenderOptions(invoiceId: string): Promise<RenderOptions> {
  // Forgiving on EVERY failure (a refused read, a missing table, a thrown error): the print and details
  // pages call it for every invoice, and an invoice with no proposal must simply have no saved options.
  try {
    const { data, error } = await dbFrom('recurring_invoice_proposal')
      .select('render_options').eq('ar_invoice_id', invoiceId).maybeSingle()
    if (error || !data) return {}
    return cleanRenderOptions((data as { render_options?: unknown }).render_options)
  } catch {
    return {}
  }
}

/**
 * The invoice's legal entity and raw status, for template lookup and the POSTED gate.
 * ⚠️ A refused read is `null`, which hides Print/Export — it never enables them.
 */
export async function loadInvoiceHeaderFacts(invoiceId: string): Promise<{ legalEntityId: string; statusCode: string } | null> {
  const { data, error } = await dbFrom('ar_invoice').select('legal_entity_id, status_code').eq('id', invoiceId).maybeSingle()
  if (error || !data) return null
  const r = data as { legal_entity_id: string; status_code: string }
  return { legalEntityId: r.legal_entity_id, statusCode: r.status_code }
}

/**
 * The logo as a data URL, only if it resolves in the PUBLIC `organization-logos` bucket.
 * Any failure — no path, 404, not an image, network — is `null`, silently: an invoice without a
 * logo is correct; an invoice that fails to render because of one is not.
 */
export async function resolveLogoDataUrl(logoPath: string | null): Promise<string | null> {
  if (!logoPath) return null
  try {
    const { data } = supabase.storage.from('organization-logos').getPublicUrl(logoPath)
    const res = await fetch(data.publicUrl)
    if (!res.ok) return null
    const blob = await res.blob()
    // @react-pdf draws PNG and JPEG; anything else would throw mid-render.
    if (!/^image\/(png|jpe?g)$/.test(blob.type)) return null
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null)
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

/**
 * The issuing legal entity's name, for the Invoice Builder's draft preview — read from the
 * entity the user chose, never a hardcoded company. ⚠️ A refused read THROWS: a draft preview
 * headed by nobody would look like a rendering bug rather than a permission answer.
 *
 * ⚠️ MFIN-001: NO CURRENCY. This used to return the entity's functional currency (default
 *    'USD'), and the builder priced the draft in it — while the server prices the invoice in
 *    the BOOK's currency. The two can differ; the book wins, so the entity's is not read.
 */
export async function loadLegalEntityIssuer(legalEntityId: string): Promise<{ name: string }> {
  const { data, error } = await dbFrom('legal_entity')
    .select('legal_name').eq('id', legalEntityId).maybeSingle()
  if (error) throw new Error(describeDbError(error).message)
  const r = (data ?? {}) as { legal_name?: string }
  return { name: r.legal_name ?? '' }
}
