import { dbFrom, dbRpc } from '../../../lib/db'
import { describeDbError } from '../ai/services/app-error-codes'
import { cleanRenderOptions, type RenderOptions } from './mfin-invoice-render'

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * RECURRING INVOICES: PROPOSALS, SCHEDULES, BILLABLE HOURS.
 * ═════════════════════════════════════════════════════════════════════════════
 *
 * ⚠️ THE SERVER OWNS EVERY TOTAL. A proposal's `subtotal_preview` is displayed as given; the lines
 *    a user edits carry quantity, rate and tax and nothing derived. Posting runs the same invoice
 *    creation function as a manual invoice, so numbering, permissions and totals are the same.
 *
 * ⚠️ EVERY WRITE TAKES ONE jsonb ARGUMENT, `p_payload`, AND THE SERVER REJECTS UNKNOWN KEYS. So each
 *    payload is built by a function below that names exactly the keys the RPC accepts; nothing
 *    spreads a form object into it. The shape of those builders is what the tests pin.
 *
 * ⚠️ READS USE `select('*')` AND MAP DEFENSIVELY. These tables' DDL lives in the backend project,
 *    not this repository, so the mappers accept the documented column and its obvious alias rather
 *    than assume a spelling. A column that is absent shows as empty, never as an invented value.
 */

// ── Shared ───────────────────────────────────────────────────────────────────

type Row = Record<string, unknown>
const pick = (r: Row, ...keys: string[]): unknown => { for (const k of keys) if (r[k] !== undefined && r[k] !== null) return r[k]; return null }
const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v))
const strOrNull = (v: unknown): string | null => (v === null || v === undefined || v === '' ? null : String(v))

async function rpc<T>(fn: string, payload: Record<string, unknown>): Promise<T> {
  const { data, error } = await dbRpc(fn, { p_payload: payload })
  if (error) throw new Error(describeDbError(error).message)
  return data as T
}

async function read(table: string, build: (q: ReturnType<typeof dbFrom>) => PromiseLike<{ data: unknown; error: unknown }>): Promise<Row[]> {
  const { data, error } = await build(dbFrom(table))
  // ⚠️ A refused read is an error the screen shows, never an empty list.
  if (error) throw new Error(describeDbError(error).message)
  return (data ?? []) as Row[]
}

/** id -> label for one reference table; an unreadable table just yields an empty map. */
async function labels(table: string, columns: readonly string[], ids: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>()
  const wanted = [...new Set(ids.filter(Boolean))]
  if (!wanted.length) return out
  const { data, error } = await dbFrom(table).select(['id', ...columns].join(', ')).in('id', wanted)
  if (error || !data) return out
  for (const r of data as unknown as Row[]) {
    const label = columns.map((c) => str(r[c])).filter(Boolean).join(' — ')
    if (label) out.set(str(r.id), label)
  }
  return out
}

/** accounting_book id -> functional currency. No book, or an unreadable one, means NO currency — never a guessed USD. */
async function bookCurrencies(ids: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>()
  const wanted = [...new Set(ids.filter(Boolean))]
  if (!wanted.length) return out
  const { data, error } = await dbFrom('accounting_book').select('id, functional_currency_code').in('id', wanted)
  if (error || !data) return out
  for (const r of data as unknown as Row[]) if (r.functional_currency_code) out.set(str(r.id), str(r.functional_currency_code).trim())
  return out
}

// ── Proposals ────────────────────────────────────────────────────────────────

export interface ProposalLine {
  description: string
  quantity: string
  unitPrice: string
  taxAmount: string
  /** Read-only in the editor; sent back unchanged. */
  projectId: string | null
  revenueAccountId: string | null
}

export interface Proposal {
  id: string
  status: string
  customerId: string
  customerName: string
  projectId: string
  projectName: string
  periodStart: string | null
  periodEnd: string | null
  invoiceDate: string | null
  hoursSource: string | null
  subtotalPreview: string | null
  currency: string
  issueMessage: string | null
  renderOptions: RenderOptions
  arInvoiceId: string | null
  lines: ProposalLine[]
}

export function toProposalLine(raw: unknown): ProposalLine {
  const l = (raw ?? {}) as Row
  return {
    description: str(pick(l, 'description')),
    quantity: str(pick(l, 'quantity')),
    unitPrice: str(pick(l, 'unitPrice', 'unit_price')),
    taxAmount: str(pick(l, 'taxAmount', 'tax_amount') ?? '0'),
    projectId: strOrNull(pick(l, 'projectId', 'project_id')),
    revenueAccountId: strOrNull(pick(l, 'revenueAccountId', 'revenue_account_id')),
  }
}

export interface ProposalFilter { status: string; customerId: string; month: string }

export async function listProposals(filter: ProposalFilter): Promise<Proposal[]> {
  const rows = await read('recurring_invoice_proposal', (q) => {
    let query = q.select('*').order('invoice_date', { ascending: false }).limit(500)
    if (filter.status) query = query.eq('status', filter.status)
    return query
  })
  const [customers, projects, currencies] = await Promise.all([
    labels('customer', ['customer_name'], rows.map((r) => str(r.customer_id))),
    labels('project', ['project_code', 'project_name'], rows.map((r) => str(r.project_id))),
    bookCurrencies(rows.map((r) => str(r.accounting_book_id))),
  ])
  const all = rows.map((r): Proposal => ({
    id: str(r.id),
    status: str(r.status),
    customerId: str(r.customer_id),
    customerName: customers.get(str(r.customer_id)) ?? '',
    projectId: str(r.project_id),
    projectName: projects.get(str(r.project_id)) ?? '',
    periodStart: strOrNull(pick(r, 'service_period_start', 'period_start', 'period_month')),
    periodEnd: strOrNull(pick(r, 'service_period_end', 'period_end')),
    invoiceDate: strOrNull(r.invoice_date),
    hoursSource: strOrNull(r.hours_source),
    subtotalPreview: strOrNull(r.subtotal_preview),
    currency: currencies.get(str(r.accounting_book_id)) ?? '',
    issueMessage: strOrNull(r.issue_message),
    renderOptions: cleanRenderOptions(r.render_options),
    arInvoiceId: strOrNull(r.ar_invoice_id),
    lines: Array.isArray(r.lines) ? r.lines.map(toProposalLine) : [],
  }))
  // Customer and month filter client-side: the proposal list is bounded (500) and this keeps the
  // query to columns the task names for certain.
  return all.filter((p) =>
    (!filter.customerId || p.customerId === filter.customerId)
    && (!filter.month || (p.periodStart ?? p.invoiceDate ?? '').startsWith(filter.month)))
}

export interface ProposalEdit {
  id: string
  invoiceDate?: string
  lines?: ProposalLine[]
  renderOptions?: RenderOptions
  refreshHours?: boolean
}

/**
 * ⚠️ THE ONLY PLACE THE UPDATE PAYLOAD IS BUILT. Exactly `id`, `invoiceDate`, `lines`,
 *    `renderOptions`, `refreshHours` — each line exactly its six keys, with `projectId` and
 *    `revenueAccountId` passed back unchanged. Quantities and prices travel as the strings the user
 *    typed (no Number(): that is how digits are lost); the server parses them once.
 */
export function buildProposalUpdatePayload(e: ProposalEdit): Record<string, unknown> {
  const payload: Record<string, unknown> = { id: e.id }
  if (e.invoiceDate) payload.invoiceDate = e.invoiceDate
  if (e.lines) {
    payload.lines = e.lines.map((l) => ({
      description: l.description.trim(),
      quantity: l.quantity.trim(),
      unitPrice: l.unitPrice.trim(),
      taxAmount: l.taxAmount.trim() || '0',
      projectId: l.projectId,
      revenueAccountId: l.revenueAccountId,
    }))
  }
  if (e.renderOptions) payload.renderOptions = cleanRenderOptions(e.renderOptions)
  if (e.refreshHours) payload.refreshHours = true
  return payload
}

export const updateProposal = (e: ProposalEdit) => rpc<unknown>('fn_mfin_update_recurring_invoice_proposal', buildProposalUpdatePayload(e))
export const postProposal = (id: string) => rpc<{ arInvoiceId: string; invoiceNumber: string }>('fn_mfin_post_recurring_invoice_proposal', { id })
export const discardProposal = (id: string, reason: string) => rpc<unknown>('fn_mfin_discard_recurring_invoice_proposal', { id, reason: reason.trim() })
export const generateProposals = () => rpc<{ created: number; asOfDate: string }>('fn_mfin_generate_recurring_invoice_proposals', {})

/** Post is offered only when nothing blocks it. The server re-checks; this just stops a doomed click. */
export const canPostProposal = (p: Pick<Proposal, 'status' | 'issueMessage'>): boolean => p.status === 'PROPOSED' && !p.issueMessage

// ── Schedules ────────────────────────────────────────────────────────────────

export interface Schedule {
  id: string
  legalEntityId: string
  customerId: string
  customerName: string
  projectId: string
  projectName: string
  accountingBookId: string
  paymentTermId: string
  revenueAccountId: string
  invoiceTemplateId: string
  /** The accounting book's functional currency; '' when unknown. */
  currency: string
  billingMode: 'HOURLY' | 'FIXED'
  billingTiming: 'ARREARS' | 'ADVANCE'
  lineDescription: string
  unitRate: string
  fixedAmount: string
  invoiceDay: number
  startMonth: string
  endDate: string | null
  status: string
  lastGeneratedMonth: string | null
}

export async function listSchedules(): Promise<Schedule[]> {
  const rows = await read('recurring_invoice_schedule', (q) => q.select('*').order('start_month', { ascending: false }).limit(500))
  const [customers, projects, currencies] = await Promise.all([
    labels('customer', ['customer_name'], rows.map((r) => str(r.customer_id))),
    labels('project', ['project_code', 'project_name'], rows.map((r) => str(r.project_id))),
    bookCurrencies(rows.map((r) => str(r.accounting_book_id))),
  ])
  return rows.map((r): Schedule => ({
    id: str(r.id),
    legalEntityId: str(r.legal_entity_id),
    customerId: str(r.customer_id),
    customerName: customers.get(str(r.customer_id)) ?? '',
    projectId: str(r.project_id),
    projectName: projects.get(str(r.project_id)) ?? '',
    accountingBookId: str(r.accounting_book_id),
    paymentTermId: str(r.payment_term_id),
    revenueAccountId: str(r.revenue_account_id),
    invoiceTemplateId: str(r.invoice_template_id),
    currency: currencies.get(str(r.accounting_book_id)) ?? '',
    billingMode: pick(r, 'billing_mode', 'mode') === 'FIXED' ? 'FIXED' : 'HOURLY',
    billingTiming: pick(r, 'billing_timing') === 'ADVANCE' ? 'ADVANCE' : 'ARREARS',
    lineDescription: str(r.line_description),
    unitRate: str(pick(r, 'unit_rate', 'rate')),
    fixedAmount: str(pick(r, 'fixed_amount', 'amount')),
    invoiceDay: Number(r.invoice_day ?? 1),
    startMonth: str(r.start_month),
    endDate: strOrNull(r.end_date),
    status: str(r.status),
    lastGeneratedMonth: strOrNull(r.last_generated_month),
  }))
}

export interface ScheduleForm {
  id?: string
  legalEntityId: string
  customerId: string
  projectId: string
  accountingBookId: string
  paymentTermId: string
  revenueAccountId: string
  invoiceTemplateId: string
  billingMode: 'HOURLY' | 'FIXED'
  billingTiming: 'ARREARS' | 'ADVANCE'
  lineDescription: string
  unitRate: string
  fixedAmount: string
  invoiceDay: number
  /** YYYY-MM-DD; normalised to the first of the month on the way out. */
  startMonth: string
  endDate: string
}

/**
 * ⚠️ `unitRate` only for HOURLY and `fixedAmount` only for FIXED — sending the other would be an
 *    unknown/contradictory key. Optional keys are omitted, never sent as empty strings.
 */
export function buildSchedulePayload(f: ScheduleForm): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    legalEntityId: f.legalEntityId, customerId: f.customerId, projectId: f.projectId,
    accountingBookId: f.accountingBookId, paymentTermId: f.paymentTermId, revenueAccountId: f.revenueAccountId,
    billingMode: f.billingMode, billingTiming: f.billingTiming,
    lineDescription: f.lineDescription.trim(), invoiceDay: f.invoiceDay,
    startMonth: `${f.startMonth.slice(0, 7)}-01`,
  }
  if (f.id) payload.id = f.id
  if (f.invoiceTemplateId) payload.invoiceTemplateId = f.invoiceTemplateId
  if (f.billingMode === 'HOURLY' && f.unitRate.trim()) payload.unitRate = f.unitRate.trim()
  if (f.billingMode === 'FIXED' && f.fixedAmount.trim()) payload.fixedAmount = f.fixedAmount.trim()
  if (f.endDate) payload.endDate = f.endDate
  return payload
}

export const saveSchedule = (f: ScheduleForm) => rpc<unknown>('fn_mfin_save_recurring_invoice_schedule', buildSchedulePayload(f))
export const setScheduleStatus = (id: string, status: 'ACTIVE' | 'PAUSED' | 'ENDED') =>
  rpc<unknown>('fn_mfin_set_recurring_invoice_schedule_status', { id, status })

export interface ProjectChoice {
  id: string; label: string; legalEntityId: string; customerId: string; billRate: string
}

export async function listProjectChoices(): Promise<ProjectChoice[]> {
  const rows = await read('project', (q) => q.select('id, project_code, project_name, legal_entity_id, customer_id, customer_bill_rate').order('project_code').limit(1000))
  return rows.map((r) => ({
    id: str(r.id), label: [str(r.project_code), str(r.project_name)].filter(Boolean).join(' — '),
    legalEntityId: str(r.legal_entity_id), customerId: str(r.customer_id), billRate: str(r.customer_bill_rate),
  }))
}

// ── Billable hours ───────────────────────────────────────────────────────────

export interface BillableHours {
  id: string
  projectId: string
  projectName: string
  periodMonth: string
  employeeId: string | null
  who: string
  hours: string
  billRate: string
  notes: string
  invoiced: boolean
}

export async function listBillableHours(month: string): Promise<BillableHours[]> {
  const rows = await read('project_billable_hours', (q) =>
    q.select('*').eq('status', 'ACTIVE').eq('period_month', `${month.slice(0, 7)}-01`).limit(1000))
  const [projects, people] = await Promise.all([
    labels('project', ['project_code', 'project_name'], rows.map((r) => str(r.project_id))),
    employeeNames(rows.map((r) => str(r.employee_id))),
  ])
  return rows.map((r): BillableHours => ({
    id: str(r.id),
    projectId: str(r.project_id),
    projectName: projects.get(str(r.project_id)) ?? '',
    periodMonth: str(r.period_month),
    employeeId: strOrNull(r.employee_id),
    who: people.get(str(r.employee_id)) ?? str(r.resource_name),
    hours: str(r.hours),
    billRate: str(r.bill_rate),
    notes: str(r.notes),
    invoiced: !!r.ar_invoice_id,
  }))
}

export interface EmployeeChoice { id: string; name: string }

/**
 * `wfo.wfo_employee`, if this user may read it. ⚠️ Not readable is `null`, and the form then offers a
 * free-text resource name instead of an empty, unusable picker.
 */
export async function listEmployees(): Promise<EmployeeChoice[] | null> {
  const { data, error } = await dbFrom('wfo_employee').select('*').limit(500)
  if (error || !data) return null
  const out = (data as unknown as Row[]).map((r) => ({
    id: str(r.id),
    name: str(pick(r, 'full_name', 'display_name')) || [str(r.first_name), str(r.last_name)].filter(Boolean).join(' '),
  })).filter((e) => e.id && e.name)
  return out.length ? out.sort((a, b) => a.name.localeCompare(b.name)) : null
}

async function employeeNames(ids: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>()
  if (!ids.some(Boolean)) return out
  for (const e of (await listEmployees()) ?? []) out.set(e.id, e.name)
  return out
}

export interface BillableHoursForm {
  id?: string
  projectId: string
  periodMonth: string
  employeeId: string
  resourceName: string
  hours: string
  billRate: string
  notes: string
}

/** Employee OR resource name, never both; the rate override and notes only when given. */
export function buildBillableHoursPayload(f: BillableHoursForm): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    projectId: f.projectId, periodMonth: `${f.periodMonth.slice(0, 7)}-01`, hours: f.hours.trim(),
  }
  if (f.id) payload.id = f.id
  if (f.employeeId) payload.employeeId = f.employeeId
  else if (f.resourceName.trim()) payload.resourceName = f.resourceName.trim()
  if (f.billRate.trim()) payload.billRate = f.billRate.trim()
  if (f.notes.trim()) payload.notes = f.notes.trim()
  return payload
}

export const saveBillableHours = (f: BillableHoursForm) => rpc<unknown>('fn_mfin_save_project_billable_hours', buildBillableHoursPayload(f))
export const voidBillableHours = (id: string, reason: string) => rpc<unknown>('fn_mfin_void_project_billable_hours', reason.trim() ? { id, reason: reason.trim() } : { id })

// ── Customer view (Task C) ───────────────────────────────────────────────────

export interface CustomerProject {
  id: string; code: string; name: string; billingType: string; status: string
  startDate: string | null; endDate: string | null; billRate: string | null; currency: string | null; hasActiveSchedule: boolean
}

export async function listCustomerProjects(customerId: string): Promise<CustomerProject[]> {
  const rows = await read('project', (q) => q
    .select('id, project_code, project_name, billing_type_code, status, lifecycle_status_code, start_date, end_date, customer_bill_rate, billing_currency_code')
    .eq('customer_id', customerId).order('project_code'))
  const ids = rows.map((r) => str(r.id))
  const active = new Set<string>()
  if (ids.length) {
    // ⚠️ A refused schedule read means "unknown", not "none": it must not claim no project is scheduled.
    const sched = await read('recurring_invoice_schedule', (q) => q.select('project_id').eq('status', 'ACTIVE').in('project_id', ids))
    sched.forEach((s) => active.add(str(s.project_id)))
  }
  return rows.map((r) => ({
    id: str(r.id), code: str(r.project_code), name: str(r.project_name), billingType: str(r.billing_type_code),
    status: str(pick(r, 'lifecycle_status_code', 'status')), startDate: strOrNull(r.start_date), endDate: strOrNull(r.end_date),
    billRate: strOrNull(r.customer_bill_rate), currency: strOrNull(r.billing_currency_code), hasActiveSchedule: active.has(str(r.id)),
  }))
}
