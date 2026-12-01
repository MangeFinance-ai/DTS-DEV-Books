/**
 * The Druthion-side implementation of `MfinFinanceGateway`.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * IN-MEMORY, AND IT STARTS EMPTY. THIS IS THE REPLACEABLE HALF.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The MFIN finance tables (customer, vendor, customer_invoice, vendor_invoice,
 * payment, allocation, unidentified_receipt, account, employee…) do not exist in
 * the mfin schema yet. Until they do, the ported MFIN workspace is backed by the
 * arrays below, held in module memory: an invoice created on the Customer
 * Invoice tab is visible to a payment recorded on the Payment tab in the same
 * browser session, and nothing survives a reload. Nothing here talks to
 * Supabase, and nothing here writes an accounting transaction.
 *
 * ⚠️ THE ARRAYS START EMPTY AND PRODUCTION NEVER FILLS THEM. This file used to
 *    ship four customers, four vendors, eleven invoices and five payments so the
 *    ported screens would render. They did their job and they are gone: finance
 *    software that displays invented receivables gives a reader no way to tell
 *    which figures are real. The seed is a parameter now — `finance-seed.ts` for
 *    why, `resetPrototypeFinance` below for the test-only way to supply one.
 *
 *    An empty MFIN is NOT a connected MFIN. It is an unconnected one saying so.
 *
 * WHAT MAKES THIS SAFE TO THROW AWAY: every ported screen imports from
 * `vendor/services/finance.ts`, which delegates to the gateway interface — never
 * to this file. Replacing the prototype with the real backend is a second
 * implementation of `MfinFinanceGateway` and one changed line in
 * `useMfinFinance()`.
 *
 * `buildLedger` below is MFIN's own derivation, copied from its
 * services/finance/snapshot.ts: the analytics population is a pure function of
 * the invoice/expense/reimbursement rows, which is why the KPI strip, the
 * charts, the filters and the grid all work unchanged on Druthion data.
 *
 * The rules enforced here are the ones the real server enforces — a duplicate
 * invoice number, an allocation beyond a record's balance, allocations summing
 * past the payment, a line pointed at another organization's account, and a
 * repeated requestId returning the original result rather than creating a
 * second record. Each throws a FinanceOperationError carrying the same code the
 * server uses, because the screens surface `err.message` and branch on `code`.
 */

import {
  FinanceOperationError,
  PARTY_PREFIX,
  RECORD_PREFIX,
  parseKey,
  type AccountSummary,
  type AllocateResult,
  type AllocationInput,
  type CreateCustomerInput,
  type CreateCustomerResult,
  type CreateInvoiceInput,
  type CreateInvoiceResult,
  type CreateVendorInvoiceInput,
  type CustomerInvoiceSummary,
  type CustomerPaymentSummary,
  type CustomerSummary,
  type EmployeeSummary,
  type ExpenseSummary,
  type FinanceSnapshot,
  type MfinFinanceGateway,
  type OrganizationSummary,
  type PaymentAllocationSummary,
  type PaymentsView,
  type RecordPaymentInput,
  type RecordPaymentResult,
  type RecordVendorPaymentInput,
  type ReimbursementSummary,
  type UnidentifiedReceiptSummary,
  type UpdateCustomerInput,
  type VendorInvoiceSummary,
  type VendorPaymentSummary,
  type VendorSummary,
} from '../vendor/finance-contract'
import {
  setLedgerEntities,
  type Entity,
  type LedgerRecord,
  type PartyDetail,
  type StatusKey,
} from '../vendor/data/ledger'
import { isPastDue } from '../vendor/lib/today'
import { toReconPayment } from '../vendor/services/payments-adapter'
import { emptyFinanceSeed, type FinanceSeed } from './finance-seed'
import { useAuth } from '../../auth/context/AuthContext'

/**
 * The fallback organization id, used only when authentication has not resolved
 * one yet. Real org context comes from Druthion — see `useMfinFinance` at the
 * bottom of this file, which is what actually fills `organizations`.
 */
const PROTOTYPE_ORG = 1

/**
 * ⚠️ REMOVED: `const LEGAL_ENTITY = 'Druthion Demo Entity'`.
 *
 * It was not inert. `createCustomer` stamped it onto EVERY customer a real user
 * created, and that value then flowed into the party detail, the shared filter
 * state, free-text search and the Advanced Filters "Legal Entity" picker. So a
 * customer somebody genuinely entered came back tagged with, and filterable by,
 * a legal entity that does not exist — the same defect as the fabricated tenant
 * name that was removed from the organization label for the same reason.
 *
 * `PartyDetail.legalEntity` is optional. Undefined is the honest value: Druthion
 * has no legal-entity table, so there is nothing true to put there.
 */

/**
 * The organization a newly created record belongs to.
 *
 * ⚠️ Reads the reported organizations rather than a constant. Those are the
 *    authenticated user's real tenants now, so a record created while signed in
 *    to organization 4 must not be stamped with organization 1 — the entity
 *    filter groups on exactly this value and would drop the row.
 */
function currentOrganizationId(): number {
  return organizations[0]?.organizationId ?? PROTOTYPE_ORG
}

/**
 * The live rows. EMPTY at module load, and that is deliberate — see
 * `finance-seed.ts`. They are `const` and mutated in place because the gateway's
 * write paths push into them and `resetPrototypeFinance` refills them; a
 * reassignment would not reach the closures below.
 */
const organizations: OrganizationSummary[] = []
const employees: EmployeeSummary[] = []
const customers: CustomerSummary[] = []
const vendors: VendorSummary[] = []
const accounts: AccountSummary[] = []

/**
 * The same three questions MFIN's `deriveStatus` asks: settled, part-paid, or late.
 *
 * Exported because the demo-seed test helper builds invoice rows with it. It is a
 * pure derivation over values the caller already holds — no records cross this
 * boundary, which is what the export-surface test in mfin-organization.test.tsx
 * is really guarding.
 */
export function deriveStatus(balance: number, total: number, due: string, stored: string): StatusKey {
  // ⚠️ SETTLEMENT OUTRANKS THE STORED CODE. Kept in lockstep with
  //    `deriveCanonicalStatus` in mfin-invoice-list.gateway.ts — the anti-drift
  //    test in mfin-invoice-list.gateway.test.ts compares the two case for case,
  //    and reordering only one of them is what that test exists to catch.
  //    `status_code` is written 'DRAFT' at creation and never moved, so a
  //    DRAFT-first test hid every payment ever recorded.
  if (balance <= 0) return 'paid'
  if (balance < total) return 'partially_paid'
  if (stored === 'DRAFT') return 'draft'
  if (isPastDue(due, balance)) return 'overdue'
  return 'outstanding'
}

const customerInvoices: CustomerInvoiceSummary[] = []
const vendorInvoices: VendorInvoiceSummary[] = []
const expenses: ExpenseSummary[] = []
const reimbursements: ReimbursementSummary[] = []
const customerPayments: CustomerPaymentSummary[] = []
const vendorPayments: VendorPaymentSummary[] = []
const allocations: PaymentAllocationSummary[] = []
const unidentifiedReceipts: UnidentifiedReceiptSummary[] = []

/** requestId -> the result it produced, so a retry returns the original. */
const idempotency = new Map<string, CreateInvoiceResult | RecordPaymentResult>()

// Reset alongside the rows by `resetPrototypeFinance`, so a seeded tenant never
// hands out an id one of its own seed rows already uses.
let nextCustomerId = 1
let nextCustomerInvoiceId = 1
let nextVendorInvoiceId = 1
let nextCustomerPaymentId = 1
let nextVendorPaymentId = 1
let nextAllocationId = 1

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

// ── Ledger derivation ────────────────────────────────────────────────────────
//
// MFIN's buildLedger, copied. A reimbursement that repays an expense is left
// out deliberately: the same money is already on the ledger as the expense, and
// counting the claim as well reports the spend twice. The foreign key states
// the relationship, so the rule is exact, not a judgement call.

function entityIdFor(organizationId: number): string {
  return `org:${organizationId}`
}

function buildLedger(): LedgerRecord[] {
  const out: LedgerRecord[] = []

  for (const inv of customerInvoices) {
    out.push({
      id: inv.id, reference: inv.invoiceNumber, direction: 'in', kind: 'invoice',
      entityId: entityIdFor(inv.organizationId), partyId: inv.partyKey, partyName: inv.partyName,
      issueDate: inv.invoiceDate, dueDate: inv.dueDate,
      amount: inv.totalAmount, amountOutstanding: inv.balanceDue,
      status: inv.status,
      category: customers.find((c) => c.id === inv.partyKey)?.category ?? 'Invoice',
    })
  }

  for (const inv of vendorInvoices) {
    out.push({
      id: inv.id, reference: inv.invoiceNumber, direction: 'out', kind: 'invoice',
      entityId: entityIdFor(inv.organizationId), partyId: inv.partyKey, partyName: inv.partyName,
      issueDate: inv.invoiceDate, dueDate: inv.dueDate,
      amount: inv.totalAmount, amountOutstanding: inv.balanceDue,
      status: inv.status,
      category: vendors.find((v) => v.id === inv.partyKey)?.category ?? 'Invoice',
    })
  }

  for (const ex of expenses) {
    out.push({
      id: ex.id, reference: `EXP-${ex.expenseId}`, direction: 'out', kind: 'expense',
      entityId: entityIdFor(ex.organizationId), partyId: ex.vendorKey ?? '', partyName: ex.vendorName ?? ex.employeeName ?? 'Expense',
      issueDate: ex.expenseDate, dueDate: ex.expenseDate,
      amount: ex.amount, amountOutstanding: ex.expenseStatus === 'PAID' ? 0 : ex.amount,
      status: ex.expenseStatus === 'PAID' ? 'paid' : ex.expenseStatus === 'APPROVED' ? 'approved' : 'submitted',
      category: ex.expenseType ?? 'Expense',
      employeeName: ex.employeeName ?? undefined,
    })
  }

  for (const rb of reimbursements) {
    if (rb.expenseId !== null) continue
    out.push({
      id: rb.id, reference: `REIMB-${rb.reimbursementId}`, direction: 'out', kind: 'reimbursement',
      entityId: entityIdFor(rb.organizationId), partyId: '', partyName: rb.employeeName ?? 'Reimbursement',
      issueDate: rb.requestDate, dueDate: rb.requestDate,
      amount: rb.amount, amountOutstanding: rb.reimbursementStatus === 'PAID' ? 0 : rb.amount,
      status: rb.reimbursementStatus === 'PAID' ? 'paid' : 'approved',
      category: 'Travel',
      employeeName: rb.employeeName ?? undefined,
    })
  }

  return out
}

function toPartyDetail(p: CustomerSummary | VendorSummary): PartyDetail {
  return { id: p.id, name: p.name, legalEntity: p.legalEntity, portalStatus: p.portalStatus ?? '' }
}

/**
 * The ledger's entity list, derived from whatever organizations the gateway
 * currently reports. Mutated in place for the same reason `ENTITIES` in
 * vendor/data/ledger.ts is: `loadSnapshot` passes this binding on every load.
 */
const ENTITY_REGISTRY: Entity[] = []

function rebuildEntityRegistry(): void {
  ENTITY_REGISTRY.length = 0
  ENTITY_REGISTRY.push(...organizations.map((o) => ({
    id: `org:${o.organizationId}`,
    name: o.name,
    shortName: o.name,
    country: '',
  })))
}

/**
 * Replaces every row the gateway holds.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ TEST-ONLY. NO RUNTIME PATH CALLS THIS, AND NONE MAY.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Production constructs the gateway empty and leaves it empty until a real
 * backend replaces it. This entry point exists so a test can put the handful of
 * rows it needs in front of a screen without a mock — the same reason the demo
 * records still exist in `mfin-finance.demo-seed.test-helper.ts`.
 *
 * `mfin-organization.test.tsx` asserts that no non-test file calls it. If that
 * test ever fails, the product is showing invented finance records again.
 */
export function setGatewayOrganizations(next: OrganizationSummary[]): void {
  // Same length and same ids means nothing changed — skip the write so calling
  // this from a render is idempotent rather than a source of churn.
  const unchanged = next.length === organizations.length
    && next.every((o, i) => o.organizationId === organizations[i].organizationId && o.name === organizations[i].name)
  if (unchanged) return
  organizations.length = 0
  organizations.push(...next)
  rebuildEntityRegistry()
}

export function resetPrototypeFinance(seed: FinanceSeed = emptyFinanceSeed()): void {
  const pairs: [unknown[], unknown[]][] = [
    [organizations, seed.organizations], [employees, seed.employees],
    [customers, seed.customers], [vendors, seed.vendors], [accounts, seed.accounts],
    [customerInvoices, seed.customerInvoices], [vendorInvoices, seed.vendorInvoices],
    [expenses, seed.expenses], [reimbursements, seed.reimbursements],
    [customerPayments, seed.customerPayments], [vendorPayments, seed.vendorPayments],
    [allocations, seed.allocations], [unidentifiedReceipts, seed.unidentifiedReceipts],
  ]
  for (const [live, next] of pairs) {
    live.length = 0
    live.push(...next)
  }
  idempotency.clear()
  nextCustomerId = seed.customers.length + 1
  nextCustomerInvoiceId = seed.customerInvoices.length + 1
  nextVendorInvoiceId = seed.vendorInvoices.length + 1
  nextCustomerPaymentId = seed.customerPayments.length + 1
  nextVendorPaymentId = seed.vendorPayments.length + 1
  nextAllocationId = seed.allocations.length + 1
  rebuildEntityRegistry()
}

// ── Helpers shared by the write paths ────────────────────────────────────────

function requirePartyId(key: string | number, prefix: string, label: string): number {
  if (typeof key === 'number') return key
  const parsed = parseKey(key)
  if (!parsed || parsed.prefix !== prefix) {
    throw new FinanceOperationError(`Select a ${label} before saving.`, 'INVALID_PARTY')
  }
  return parsed.id
}

/**
 * A readable customer code from the name, the way MFIN's server does when the
 * field is left blank: the first alphanumeric run, upper-cased and capped, with
 * the new id as the disambiguating suffix so two "Acme"s cannot collide.
 */
function deriveCustomerCode(name: string, customerId: number): string {
  const stem = name.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 12)
  return `${stem || 'CUST'}-${String(customerId).padStart(4, '0')}`
}

function totalsFor(lines: { lineAmount: number; taxAmount?: number }[]) {
  const subtotal = round2(lines.reduce((sum, l) => sum + l.lineAmount, 0))
  const taxAmount = round2(lines.reduce((sum, l) => sum + (l.taxAmount ?? 0), 0))
  return { subtotal, taxAmount, totalAmount: round2(subtotal + taxAmount) }
}

/**
 * Applies allocations, refusing the same cases the server does. Nothing is
 * mutated until every check passes, so a refused payment leaves no partial state.
 */
function applyAllocations(
  records: (CustomerInvoiceSummary | VendorInvoiceSummary)[],
  input: AllocationInput[] | undefined,
  paymentAmount: number,
): number {
  if (!input?.length) return 0

  const planned: { record: CustomerInvoiceSummary | VendorInvoiceSummary; amount: number }[] = []
  for (const allocation of input) {
    const record = records.find((r) => r.id === allocation.invoice)
    if (!record) {
      throw new FinanceOperationError('One of the selected records no longer exists. Reload and try again.', 'RECORD_NOT_FOUND')
    }
    if (allocation.amount - record.balanceDue > 0.01) {
      throw new FinanceOperationError(`Amount for invoice ${record.invoiceNumber} exceeds its balance due.`, 'OVER_ALLOCATED')
    }
    planned.push({ record, amount: allocation.amount })
  }

  const allocated = round2(planned.reduce((sum, p) => sum + p.amount, 0))
  if (allocated - paymentAmount > 0.01) {
    throw new FinanceOperationError('Allocations add up to more than the payment amount.', 'OVER_ALLOCATED')
  }

  for (const { record, amount } of planned) {
    record.paidAmount = round2(record.paidAmount + amount)
    record.balanceDue = round2(record.totalAmount - record.paidAmount)
    record.status = deriveStatus(record.balanceDue, record.totalAmount, record.dueDate, record.storedStatus)
  }
  return allocated
}

// ── The gateway ──────────────────────────────────────────────────────────────

export const prototypeFinanceGateway: MfinFinanceGateway = {
  async loadSnapshot(): Promise<FinanceSnapshot> {
    // The entity registry the ledger's entityId points at. Rebuilt and set on
    // every load so it tracks the organizations the gateway is reporting, never
    // a constant. Empty organizations means an empty entity filter, which is the
    // honest state of an unconnected tenant.
    rebuildEntityRegistry()
    setLedgerEntities(ENTITY_REGISTRY)
    return {
      /**
       * ⚠️ ALWAYS TRUE HERE, INCLUDING WHEN THIS SNAPSHOT CARRIES ROWS.
       *
       * This gateway is in-memory. There is no finance backend behind it, and a
       * record a user creates in this session vanishes on reload — so "connected"
       * is never the right word for it, no matter how many rows it is holding.
       *
       * The rows still render; `notConnected` changes only what an EMPTY screen
       * says. The day a real implementation of `MfinFinanceGateway` exists, it
       * omits this field and every screen switches to honest empty states with no
       * component change. That is the whole point of putting it on the snapshot
       * rather than in the screens.
       */
      notConnected: true,
      records: buildLedger(),
      parties: { in: customers.map(toPartyDetail), out: vendors.map(toPartyDetail) },
      organizations,
      customers,
      vendors,
      customerInvoices,
      vendorInvoices,
      expenses,
      reimbursements,
      employees,
      accounts,
    }
  },

  async listCustomers() {
    return customers.filter((c) => c.active)
  },

  async listVendors() {
    return vendors.filter((v) => v.active)
  },

  async listAccounts() {
    return accounts
  },

  async listOpenCustomerInvoices() {
    return customerInvoices.filter((i) => i.balanceDue > 0 && i.storedStatus !== 'VOID')
  },

  async listOpenVendorInvoices() {
    return vendorInvoices.filter((i) => i.balanceDue > 0 && i.storedStatus !== 'VOID')
  },

  async loadPayments(): Promise<PaymentsView> {
    return { customerPayments, vendorPayments, allocations }
  },

  async listPayments(direction) {
    return direction === 'in'
      ? customerPayments.map((p) => toReconPayment(p, 'in'))
      : vendorPayments.map((p) => toReconPayment(p, 'out'))
  },

  async listAllocationsFor(paymentKey) {
    return allocations.filter((a) => a.paymentKey === paymentKey)
  },

  async listUnidentifiedReceipts() {
    return unidentifiedReceipts.filter((r) => r.receiptStatus === 'UNIDENTIFIED')
  },

  /**
   * Create a customer.
   *
   * MFIN's server derives the code from the name when the field is blank, and
   * this mirrors that so `CreateInvoiceFlow` sees the same thing it sees in
   * production: a result whose `customer_code` the user may never have typed.
   *
   * The new row is appended to the module-level `customers` array, which is
   * what `loadSnapshot` reads — so the flow's "wait for the snapshot to catch
   * up" is a real wait on real data here, not a mock that resolves instantly.
   */
  async createCustomer(input: CreateCustomerInput): Promise<CreateCustomerResult> {
    const name = input.name.trim()
    if (!name) throw new FinanceOperationError('Customer name is required.', 'INVALID_INPUT')

    const customerId = nextCustomerId++
    const code = input.code?.trim() || deriveCustomerCode(name, customerId)
    if (customers.some((c) => c.code.toLowerCase() === code.toLowerCase())) {
      throw new FinanceOperationError(`Customer code ${code} already exists.`, 'DUPLICATE_CUSTOMER_CODE')
    }

    customers.push({
      id: `${PARTY_PREFIX.customer}:${customerId}`,
      customerId,
      organizationId: input.organizationId || currentOrganizationId(),
      code,
      name,
      paymentTermsDays: input.paymentTermsDays ?? 30,
      active: true,
      // Undefined, not a placeholder. See the note where LEGAL_ENTITY was.
      legalEntity: undefined,
      portalStatus: 'Not invited',
    })
    return { ok: true, customer_id: customerId, customer_code: code }
  },

  async updateCustomer(input: UpdateCustomerInput): Promise<{ ok: true; customer_id: number }> {
    const customerId = requirePartyId(input.customer, PARTY_PREFIX.customer, 'customer')
    const existing = customers.find((c) => c.customerId === customerId)
    if (!existing) throw new FinanceOperationError('That customer no longer exists.', 'NOT_FOUND')

    if (input.name !== undefined) existing.name = input.name.trim()
    if (input.paymentTermsDays !== undefined) existing.paymentTermsDays = input.paymentTermsDays
    if (input.active !== undefined) existing.active = input.active
    return { ok: true, customer_id: customerId }
  },

  async createInvoice(input: CreateInvoiceInput): Promise<CreateInvoiceResult> {
    const replay = idempotency.get(input.requestId)
    if (replay) return { ...(replay as CreateInvoiceResult), already_exists: true }

    const customerId = requirePartyId(input.customer, PARTY_PREFIX.customer, 'customer')
    if (customerInvoices.some((i) => i.invoiceNumber === input.invoiceNumber)) {
      throw new FinanceOperationError(`Invoice number ${input.invoiceNumber} already exists.`, 'DUPLICATE_INVOICE_NUMBER')
    }

    const { subtotal, taxAmount, totalAmount } = totalsFor(input.lines)
    const invoiceId = nextCustomerInvoiceId++
    const party = customers.find((c) => c.customerId === customerId)
    customerInvoices.push({
      id: `${RECORD_PREFIX.customerInvoice}:${invoiceId}`,
      invoiceId,
      organizationId: party?.organizationId ?? currentOrganizationId(),
      customerId,
      partyKey: party?.id ?? `${PARTY_PREFIX.customer}:${customerId}`,
      partyName: party?.name ?? 'Unknown',
      invoiceNumber: input.invoiceNumber,
      invoiceDate: input.invoiceDate,
      dueDate: input.dueDate,
      subtotal,
      taxAmount,
      totalAmount,
      paidAmount: 0,
      balanceDue: totalAmount,
      storedStatus: input.status ?? 'SENT',
      status: deriveStatus(totalAmount, totalAmount, input.dueDate, input.status ?? 'SENT'),
    })

    const result: CreateInvoiceResult = {
      ok: true, already_exists: false, invoice_id: invoiceId, invoice_number: input.invoiceNumber,
      subtotal, tax_amount: taxAmount, total_amount: totalAmount, line_count: input.lines.length,
    }
    idempotency.set(input.requestId, result)
    return result
  },

  async createVendorInvoice(input: CreateVendorInvoiceInput): Promise<CreateInvoiceResult> {
    const replay = idempotency.get(input.requestId)
    if (replay) return { ...(replay as CreateInvoiceResult), already_exists: true }

    const vendorId = requirePartyId(input.vendor, PARTY_PREFIX.vendor, 'vendor')
    if (vendorInvoices.some((i) => i.invoiceNumber === input.invoiceNumber)) {
      throw new FinanceOperationError(`Invoice number ${input.invoiceNumber} already exists.`, 'DUPLICATE_INVOICE_NUMBER')
    }

    // The real server refuses a line pointed at another organization's account.
    const vendorOrg = vendors.find((v) => v.vendorId === vendorId)?.organizationId
    for (const line of input.lines) {
      if (line.accountId == null) continue
      const account = accounts.find((a) => a.accountId === line.accountId)
      if (!account || account.organizationId !== vendorOrg) {
        throw new FinanceOperationError("A line points at an account that does not belong to this vendor's organization.", 'INVALID_ACCOUNT')
      }
    }

    const { subtotal, taxAmount, totalAmount } = totalsFor(input.lines)
    const invoiceId = nextVendorInvoiceId++
    const party = vendors.find((v) => v.vendorId === vendorId)
    vendorInvoices.push({
      id: `${RECORD_PREFIX.vendorInvoice}:${invoiceId}`,
      invoiceId,
      organizationId: party?.organizationId ?? currentOrganizationId(),
      vendorId,
      partyKey: party?.id ?? `${PARTY_PREFIX.vendor}:${vendorId}`,
      partyName: party?.name ?? 'Unknown',
      invoiceNumber: input.invoiceNumber,
      invoiceDate: input.invoiceDate,
      dueDate: input.dueDate,
      subtotal,
      taxAmount,
      totalAmount,
      paidAmount: 0,
      balanceDue: totalAmount,
      storedStatus: input.status ?? 'RECEIVED',
      status: deriveStatus(totalAmount, totalAmount, input.dueDate, input.status ?? 'RECEIVED'),
    })

    const result: CreateInvoiceResult = {
      ok: true, already_exists: false, invoice_id: invoiceId, invoice_number: input.invoiceNumber,
      subtotal, tax_amount: taxAmount, total_amount: totalAmount, line_count: input.lines.length,
    }
    idempotency.set(input.requestId, result)
    return result
  },

  async recordPayment(input: RecordPaymentInput): Promise<RecordPaymentResult> {
    const replay = idempotency.get(input.requestId)
    if (replay) return { ...(replay as RecordPaymentResult), already_exists: true }

    const customerId = requirePartyId(input.customer, PARTY_PREFIX.customer, 'customer')
    const allocated = applyAllocations(customerInvoices, input.allocations, input.amount)

    const paymentId = nextCustomerPaymentId++
    const party = customers.find((c) => c.customerId === customerId)
    customerPayments.push({
      id: `cp:${paymentId}`, paymentId, organizationId: party?.organizationId ?? currentOrganizationId(), customerId,
      partyKey: party?.id ?? `${PARTY_PREFIX.customer}:${customerId}`,
      partyName: party?.name ?? 'Unknown',
      paymentNumber: `PAY-${paymentId}`,
      paymentDate: input.paymentDate,
      paymentMethod: input.method ?? null,
      transactionReference: input.transactionReference ?? null,
      amountCents: Math.round(input.amount * 100),
      paymentStatus: 'COMPLETED',
      allocatedCents: Math.round(allocated * 100),
    })
    recordAllocationLines(`cp:${paymentId}`, input.allocations, customerInvoices)

    const result: RecordPaymentResult = {
      ok: true, already_exists: false, payment_id: paymentId,
      allocated_amount: allocated, unallocated_amount: round2(input.amount - allocated),
    }
    idempotency.set(input.requestId, result)
    return result
  },

  async recordVendorPayment(input: RecordVendorPaymentInput): Promise<RecordPaymentResult> {
    const replay = idempotency.get(input.requestId)
    if (replay) return { ...(replay as RecordPaymentResult), already_exists: true }

    const vendorId = requirePartyId(input.vendor, PARTY_PREFIX.vendor, 'vendor')
    const allocated = applyAllocations(vendorInvoices, input.allocations, input.amount)

    const paymentId = nextVendorPaymentId++
    const party = vendors.find((v) => v.vendorId === vendorId)
    vendorPayments.push({
      id: `vp:${paymentId}`, paymentId, organizationId: party?.organizationId ?? currentOrganizationId(), vendorId,
      partyKey: party?.id ?? `${PARTY_PREFIX.vendor}:${vendorId}`,
      partyName: party?.name ?? 'Unknown',
      paymentNumber: `VPAY-${paymentId}`,
      paymentDate: input.paymentDate,
      paymentMethod: input.method ?? null,
      transactionReference: input.transactionReference ?? null,
      amountCents: Math.round(input.amount * 100),
      paymentStatus: 'COMPLETED',
      allocatedCents: Math.round(allocated * 100),
    })
    recordAllocationLines(`vp:${paymentId}`, input.allocations, vendorInvoices)

    const result: RecordPaymentResult = {
      ok: true, already_exists: false, payment_id: paymentId,
      allocated_amount: allocated, unallocated_amount: round2(input.amount - allocated),
    }
    idempotency.set(input.requestId, result)
    return result
  },

  async allocatePayment(payment, input): Promise<AllocateResult> {
    const key = typeof payment === 'string' ? payment : `cp:${payment}`
    const existing = customerPayments.find((p) => p.id === key)
    if (!existing) throw new FinanceOperationError('That payment no longer exists.', 'PAYMENT_NOT_FOUND')

    const available = round2((existing.amountCents - existing.allocatedCents) / 100)
    const allocated = applyAllocations(customerInvoices, input, available)
    existing.allocatedCents += Math.round(allocated * 100)
    recordAllocationLines(key, input, customerInvoices)
    return { ok: true, allocated_amount: allocated }
  },

  async allocateVendorPayment(payment, input): Promise<AllocateResult> {
    const key = typeof payment === 'string' ? payment : `vp:${payment}`
    const existing = vendorPayments.find((p) => p.id === key)
    if (!existing) throw new FinanceOperationError('That payment no longer exists.', 'PAYMENT_NOT_FOUND')

    const available = round2((existing.amountCents - existing.allocatedCents) / 100)
    const allocated = applyAllocations(vendorInvoices, input, available)
    existing.allocatedCents += Math.round(allocated * 100)
    recordAllocationLines(key, input, vendorInvoices)
    return { ok: true, allocated_amount: allocated }
  },

  async identifyReceipt(receipt, customer, input): Promise<AllocateResult> {
    const key = typeof receipt === 'string' ? receipt : `ur:${receipt}`
    const found = unidentifiedReceipts.find((r) => r.id === key)
    if (!found) throw new FinanceOperationError('That receipt is no longer unidentified.', 'RECEIPT_NOT_FOUND')

    const customerId = requirePartyId(customer, PARTY_PREFIX.customer, 'customer')
    const amount = round2(found.amountCents / 100)
    const allocated = applyAllocations(customerInvoices, input, amount)

    const paymentId = nextCustomerPaymentId++
    const party = customers.find((c) => c.customerId === customerId)
    customerPayments.push({
      id: `cp:${paymentId}`, paymentId, organizationId: party?.organizationId ?? currentOrganizationId(), customerId,
      partyKey: party?.id ?? `${PARTY_PREFIX.customer}:${customerId}`,
      partyName: party?.name ?? 'Unknown',
      paymentNumber: `PAY-${paymentId}`,
      paymentDate: found.receiptDate,
      paymentMethod: found.paymentMethod,
      transactionReference: found.bankReference,
      amountCents: found.amountCents,
      paymentStatus: 'COMPLETED',
      allocatedCents: Math.round(allocated * 100),
    })
    recordAllocationLines(`cp:${paymentId}`, input, customerInvoices)

    found.receiptStatus = 'IDENTIFIED'
    found.identifiedCustomerPaymentId = paymentId
    found.identifiedAt = found.receiptDate
    return { ok: true, allocated_amount: allocated }
  },
}

function recordAllocationLines(
  paymentKey: string,
  input: AllocationInput[] | undefined,
  records: (CustomerInvoiceSummary | VendorInvoiceSummary)[],
) {
  for (const allocation of input ?? []) {
    const record = records.find((r) => r.id === allocation.invoice)
    if (!record) continue
    allocations.push({
      id: `pa:${nextAllocationId}`,
      lineId: nextAllocationId,
      paymentKey,
      invoiceKey: record.id,
      invoiceNumber: record.invoiceNumber,
      allocatedCents: Math.round(allocation.amount * 100),
    })
    nextAllocationId += 1
  }
}

/**
 * The single place that decides which gateway the MFIN screens talk to.
 *
 * When the real Druthion finance backend exists, implement MfinFinanceGateway
 * against it and return that here instead. No screen changes.
 *
 * ── Why this hook does one more thing ────────────────────────────────────────
 *
 * It supplies the ORGANIZATIONS, and they are real.
 *
 * The workspace decides whether creating an invoice is possible from
 * `snapshot.organizations` — no tenant resolved, no create. That list used to be
 * a single fabricated row ("Druthion Demo Organization"), so removing the
 * fixtures in Phase J would have left every create control permanently disabled
 * and the entity filter permanently empty. Disabling them would not have been
 * honest either: Druthion knows perfectly well which organizations this user
 * belongs to — `useAuth().organizations`, the same source `useMfinOrganizationName`
 * reads — it was simply never asked.
 *
 * ⚠️ Organizations are NOT finance data. They come from the authenticated
 *    session and are the one part of the snapshot that is real today. Customers,
 *    invoices, payments and receipts stay empty until a backend supplies them.
 *
 * ⚠️ Inactive organizations are filtered out. A tenant the user may not act in
 *    must not be offered as somewhere to raise an invoice.
 */
export function useMfinFinance(): MfinFinanceGateway {
  const { organizations: authorized } = useAuth()

  setGatewayOrganizations(
    authorized
      .filter((o) => o.status)
      .map((o) => ({
        organizationId: o.organization_id,
        // Druthion's organization record carries no short code. Blank is the
        // truthful value; inventing "ORG-001" is how the last one got here.
        code: '',
        name: o.organization_name,
      })),
  )

  return prototypeFinanceGateway
}
