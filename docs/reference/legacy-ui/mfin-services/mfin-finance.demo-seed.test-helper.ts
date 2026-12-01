import { RECORD_PREFIX, PARTY_PREFIX } from '../vendor/finance-contract'
import type {
  AccountSummary, CustomerInvoiceSummary, CustomerPaymentSummary, CustomerSummary,
  EmployeeSummary, ExpenseSummary, OrganizationSummary, PaymentAllocationSummary,
  ReimbursementSummary, UnidentifiedReceiptSummary, VendorInvoiceSummary,
  VendorPaymentSummary, VendorSummary,
} from '../vendor/finance-contract'
import { deriveStatus } from './mfin-finance.adapter'
import type { FinanceSeed } from './finance-seed'

/**
 * The demo finance records, for TESTS ONLY.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ NOTHING IN THE RUNTIME MAY IMPORT THIS FILE. NOT A SCREEN, NOT A PAGE,
 *    NOT THE ADAPTER. `mfin-organization.test.tsx` asserts it.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Every party, invoice, payment and receipt below is invented. They lived in
 * `mfin-finance.adapter.ts` until the MFIN workspace was built against them, at
 * which point keeping them in the runtime meant shipping finance software that
 * displays receivables nobody is owed. They moved here instead of being deleted
 * because a test that needs a populated grid — a KPI total, an allocation, an
 * aged bucket — needs rows, and rows a test supplies are fixtures rather than
 * product data.
 *
 * Use it as:
 *
 *     import { demoFinanceSeed } from '.../mfin-finance.demo-seed.test-helper'
 *     beforeEach(() => resetPrototypeFinance(demoFinanceSeed()))
 *     afterEach(() => resetPrototypeFinance())   // back to empty
 *
 * ⚠️ `demoFinanceSeed()` is a FUNCTION returning fresh objects, not a constant.
 *    The gateway mutates the rows it is seeded with — an allocation updates an
 *    invoice's balanceDue in place — so a shared constant would let one test's
 *    payment change the invoice the next test asserts on.
 */

const PROTOTYPE_ORG = 1
const LEGAL_ENTITY = 'Druthion Demo Entity'

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

export function demoFinanceSeed(): FinanceSeed {
  function invoice(
    seq: number, party: CustomerSummary | VendorSummary, prefix: string, number: string,
    issue: string, due: string, total: number, paid: number, stored: string,
  ): CustomerInvoiceSummary & VendorInvoiceSummary {
    const balance = round2(total - paid)
    return {
      id: `${prefix}:${seq}`,
      invoiceId: seq,
      organizationId: PROTOTYPE_ORG,
      customerId: 'customerId' in party ? party.customerId : 0,
      vendorId: 'vendorId' in party ? party.vendorId : 0,
      partyKey: party.id,
      partyName: party.name,
      invoiceNumber: number,
      invoiceDate: issue,
      dueDate: due,
      subtotal: total,
      taxAmount: 0,
      totalAmount: total,
      paidAmount: paid,
      balanceDue: balance,
      storedStatus: stored,
      status: deriveStatus(balance, total, due, stored),
    }
  }

  const organizations: OrganizationSummary[] = [
    { organizationId: PROTOTYPE_ORG, code: 'ORG-001', name: 'Druthion Demo Organization' },
  ]

  const employees: EmployeeSummary[] = [
    { employeeId: 1, organizationId: PROTOTYPE_ORG, code: 'EMP-001', name: 'Priya Mehta' },
    { employeeId: 2, organizationId: PROTOTYPE_ORG, code: 'EMP-002', name: 'Jordan Alvarez' },
  ]

  const customers: CustomerSummary[] = [
    { id: `${PARTY_PREFIX.customer}:1`, customerId: 1, organizationId: PROTOTYPE_ORG, code: 'CUST-0001', name: 'Meridian Health Systems', paymentTermsDays: 30, active: true, legalEntity: LEGAL_ENTITY, portalStatus: 'Invited', category: 'Professional Services' },
    { id: `${PARTY_PREFIX.customer}:2`, customerId: 2, organizationId: PROTOTYPE_ORG, code: 'CUST-0002', name: 'Cobalt Logistics Pvt Ltd', paymentTermsDays: 45, active: true, legalEntity: LEGAL_ENTITY, portalStatus: 'Active', category: 'Staffing' },
    { id: `${PARTY_PREFIX.customer}:3`, customerId: 3, organizationId: PROTOTYPE_ORG, code: 'CUST-0003', name: 'Northwind Retail Group', paymentTermsDays: 15, active: true, legalEntity: LEGAL_ENTITY, portalStatus: 'Active', category: 'Managed Services' },
    { id: `${PARTY_PREFIX.customer}:4`, customerId: 4, organizationId: PROTOTYPE_ORG, code: 'CUST-0004', name: 'Aurora Renewables', paymentTermsDays: 60, active: true, legalEntity: LEGAL_ENTITY, portalStatus: 'Not invited', category: 'Licensing' },
  ]

  const vendors: VendorSummary[] = [
    { id: `${PARTY_PREFIX.vendor}:1`, vendorId: 1, organizationId: PROTOTYPE_ORG, code: 'VEND-0001', name: 'Halcyon Cloud Services', paymentTermsDays: 30, active: true, legalEntity: LEGAL_ENTITY, portalStatus: 'Active', category: 'Software' },
    { id: `${PARTY_PREFIX.vendor}:2`, vendorId: 2, organizationId: PROTOTYPE_ORG, code: 'VEND-0002', name: 'Tessellate Design Studio', paymentTermsDays: 14, active: true, legalEntity: LEGAL_ENTITY, portalStatus: 'Invited', category: 'Professional Fees' },
    { id: `${PARTY_PREFIX.vendor}:3`, vendorId: 3, organizationId: PROTOTYPE_ORG, code: 'VEND-0003', name: 'Ridgeline Facilities Management', paymentTermsDays: 30, active: true, legalEntity: LEGAL_ENTITY, portalStatus: 'Active', category: 'Facilities' },
    { id: `${PARTY_PREFIX.vendor}:4`, vendorId: 4, organizationId: PROTOTYPE_ORG, code: 'VEND-0004', name: 'Kestrel Freight Forwarding', paymentTermsDays: 45, active: true, legalEntity: LEGAL_ENTITY, portalStatus: 'Not invited', category: 'Subcontractors' },
  ]

  const accounts: AccountSummary[] = [
    { accountId: 1, organizationId: PROTOTYPE_ORG, code: '6010', name: 'Software & subscriptions', accountType: 'EXPENSE' },
    { accountId: 2, organizationId: PROTOTYPE_ORG, code: '6020', name: 'Professional services', accountType: 'EXPENSE' },
    { accountId: 3, organizationId: PROTOTYPE_ORG, code: '6100', name: 'Facilities & rent', accountType: 'EXPENSE' },
    { accountId: 4, organizationId: PROTOTYPE_ORG, code: '6200', name: 'Freight & logistics', accountType: 'EXPENSE' },
  ]

  const customerInvoices: CustomerInvoiceSummary[] = [
    invoice(1, customers[0], RECORD_PREFIX.customerInvoice, 'INV-1042', '2026-07-02', '2026-08-01', 18400, 0, 'SENT'),
    invoice(2, customers[2], RECORD_PREFIX.customerInvoice, 'INV-1047', '2026-08-21', '2026-09-05', 6250.5, 0, 'SENT'),
    invoice(3, customers[1], RECORD_PREFIX.customerInvoice, 'INV-1051', '2026-08-28', '2026-10-12', 425000, 100000, 'SENT'),
    invoice(4, customers[3], RECORD_PREFIX.customerInvoice, 'INV-1055', '2026-09-01', '2026-10-31', 92500, 0, 'SENT'),
    invoice(5, customers[0], RECORD_PREFIX.customerInvoice, 'INV-1058', '2026-06-14', '2026-07-14', 12250, 12250, 'SENT'),
    invoice(6, customers[2], RECORD_PREFIX.customerInvoice, 'INV-1061', '2026-09-08', '2026-09-23', 3400, 0, 'DRAFT'),
  ]

  const vendorInvoices: VendorInvoiceSummary[] = [
    invoice(1, vendors[0], RECORD_PREFIX.vendorInvoice, 'BILL-2210', '2026-08-10', '2026-09-09', 9120, 0, 'RECEIVED'),
    invoice(2, vendors[2], RECORD_PREFIX.vendorInvoice, 'BILL-2218', '2026-07-18', '2026-08-17', 3400, 0, 'RECEIVED'),
    invoice(3, vendors[1], RECORD_PREFIX.vendorInvoice, 'BILL-2231', '2026-08-25', '2026-09-08', 186000, 86000, 'APPROVED'),
    invoice(4, vendors[3], RECORD_PREFIX.vendorInvoice, 'BILL-2240', '2026-09-02', '2026-10-17', 24800, 0, 'RECEIVED'),
    invoice(5, vendors[0], RECORD_PREFIX.vendorInvoice, 'BILL-2244', '2026-06-30', '2026-07-30', 8760, 8760, 'APPROVED'),
  ]

  const expenses: ExpenseSummary[] = [
    { id: 'ex:1', expenseId: 1, organizationId: PROTOTYPE_ORG, expenseDate: '2026-08-14', expenseType: 'Travel', description: 'Client site visit — Phoenix', amount: 1240.55, taxAmount: 0, expenseStatus: 'APPROVED', employeeId: 1, employeeName: 'Priya Mehta', vendorKey: null, vendorName: null },
    { id: 'ex:2', expenseId: 2, organizationId: PROTOTYPE_ORG, expenseDate: '2026-09-02', expenseType: 'Software', description: 'Design tooling seats', amount: 480, taxAmount: 0, expenseStatus: 'SUBMITTED', employeeId: 2, employeeName: 'Jordan Alvarez', vendorKey: vendors[1].id, vendorName: vendors[1].name },
  ]

  const reimbursements: ReimbursementSummary[] = [
    { id: 'rb:1', reimbursementId: 1, organizationId: PROTOTYPE_ORG, requestDate: '2026-08-20', amount: 1240.55, approvedAmount: 1240.55, reimbursementStatus: 'APPROVED', employeeId: 1, employeeName: 'Priya Mehta', expenseId: 1, paymentReference: null },
  ]

  const customerPayments: CustomerPaymentSummary[] = [
    { id: 'cp:1', paymentId: 1, organizationId: PROTOTYPE_ORG, customerId: 2, partyKey: customers[1].id, partyName: customers[1].name, paymentNumber: 'PAY-5001', paymentDate: '2026-09-03', paymentMethod: 'Wire', transactionReference: 'WIRE-88213', amountCents: 10_000_000, paymentStatus: 'COMPLETED', allocatedCents: 10_000_000 },
    { id: 'cp:2', paymentId: 2, organizationId: PROTOTYPE_ORG, customerId: 1, partyKey: customers[0].id, partyName: customers[0].name, paymentNumber: 'PAY-5002', paymentDate: '2026-09-07', paymentMethod: 'ACH', transactionReference: 'ACH-4471', amountCents: 1_225_000, paymentStatus: 'COMPLETED', allocatedCents: 1_225_000 },
    { id: 'cp:3', paymentId: 3, organizationId: PROTOTYPE_ORG, customerId: 3, partyKey: customers[2].id, partyName: customers[2].name, paymentNumber: 'PAY-5003', paymentDate: '2026-09-09', paymentMethod: 'Card', transactionReference: null, amountCents: 500_000, paymentStatus: 'COMPLETED', allocatedCents: 0 },
  ]

  const vendorPayments: VendorPaymentSummary[] = [
    { id: 'vp:1', paymentId: 1, organizationId: PROTOTYPE_ORG, vendorId: 2, partyKey: vendors[1].id, partyName: vendors[1].name, paymentNumber: 'VPAY-3001', paymentDate: '2026-09-04', paymentMethod: 'Wire', transactionReference: 'WIRE-77120', amountCents: 8_600_000, paymentStatus: 'COMPLETED', allocatedCents: 8_600_000 },
    { id: 'vp:2', paymentId: 2, organizationId: PROTOTYPE_ORG, vendorId: 1, partyKey: vendors[0].id, partyName: vendors[0].name, paymentNumber: 'VPAY-3002', paymentDate: '2026-08-01', paymentMethod: 'ACH', transactionReference: 'ACH-9902', amountCents: 876_000, paymentStatus: 'COMPLETED', allocatedCents: 876_000 },
  ]

  const allocations: PaymentAllocationSummary[] = [
    { id: 'pa:1', lineId: 1, paymentKey: 'cp:1', invoiceKey: 'ci:3', invoiceNumber: 'INV-1051', allocatedCents: 10_000_000 },
    { id: 'pa:2', lineId: 2, paymentKey: 'cp:2', invoiceKey: 'ci:5', invoiceNumber: 'INV-1058', allocatedCents: 1_225_000 },
    { id: 'pa:3', lineId: 3, paymentKey: 'vp:1', invoiceKey: 'vi:3', invoiceNumber: 'BILL-2231', allocatedCents: 8_600_000 },
    { id: 'pa:4', lineId: 4, paymentKey: 'vp:2', invoiceKey: 'vi:5', invoiceNumber: 'BILL-2244', allocatedCents: 876_000 },
  ]

  const unidentifiedReceipts: UnidentifiedReceiptSummary[] = [
    { id: 'ur:1', receiptId: 1, organizationId: PROTOTYPE_ORG, receiptDate: '2026-09-06', amountCents: 340_000, paymentMethod: 'ACH', bankReference: 'ACH-55219', remitterName: 'NORTHWIND RTL', notes: null, receiptStatus: 'UNIDENTIFIED', identifiedCustomerPaymentId: null, identifiedAt: null },
  ]


  return {
    organizations, employees, accounts, customers, vendors,
    customerInvoices, vendorInvoices, expenses, reimbursements,
    customerPayments, vendorPayments, allocations, unidentifiedReceipts,
  }
}
