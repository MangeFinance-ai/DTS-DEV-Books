import type {
  AccountSummary, CustomerInvoiceSummary, CustomerPaymentSummary, CustomerSummary,
  EmployeeSummary, ExpenseSummary, OrganizationSummary, PaymentAllocationSummary,
  ReimbursementSummary, UnidentifiedReceiptSummary, VendorInvoiceSummary,
  VendorPaymentSummary, VendorSummary,
} from '../vendor/finance-contract'

/**
 * What the in-memory finance gateway starts with.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ PRODUCTION STARTS EMPTY. THAT IS THE POINT OF THIS FILE.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The MFIN workspace used to open on four customers, four vendors, eleven
 * invoices and five payments — none of which exist anywhere. They were there to
 * make the ported screens render, and they did their job: every tab, filter,
 * chart and drawer was built and reviewed against them.
 *
 * The cost was that the product could not be looked at honestly. "Meridian
 * Health Systems owes 18,400" is a sentence about somebody's books, rendered by
 * finance software, with nothing behind it. Anyone opening MFIN — the team, a
 * reviewer, a customer — read invented receivables as real ones, and there was
 * no way to tell from the screen.
 *
 * So the records are gone from the runtime and the seed is a PARAMETER. The
 * production gateway is constructed with `emptyFinanceSeed()`, and every screen
 * now renders its genuine first-run state: no rows, and an empty state that says
 * so. Tests that need rows build the few they need and pass them to
 * `resetPrototypeFinance`, which is why the demo records still exist — in
 * `mfin-finance.demo-seed.test-helper.ts`, imported by test files only.
 *
 * ⚠️ Nothing here is a substitute for the real tables. An empty MFIN is not a
 *    connected MFIN; it is an unconnected one telling the truth about it.
 */
export interface FinanceSeed {
  organizations: OrganizationSummary[]
  employees: EmployeeSummary[]
  accounts: AccountSummary[]
  customers: CustomerSummary[]
  vendors: VendorSummary[]
  customerInvoices: CustomerInvoiceSummary[]
  vendorInvoices: VendorInvoiceSummary[]
  expenses: ExpenseSummary[]
  reimbursements: ReimbursementSummary[]
  customerPayments: CustomerPaymentSummary[]
  vendorPayments: VendorPaymentSummary[]
  allocations: PaymentAllocationSummary[]
  unidentifiedReceipts: UnidentifiedReceiptSummary[]
}

/**
 * The seed production uses: nothing.
 *
 * ⚠️ A fresh object every call, never one shared constant. The gateway copies a
 *    seed's rows into arrays it then mutates, and a shared literal would let one
 *    test's created invoice leak into the next caller's "empty" tenant.
 */
export function emptyFinanceSeed(): FinanceSeed {
  return {
    organizations: [],
    employees: [],
    accounts: [],
    customers: [],
    vendors: [],
    customerInvoices: [],
    vendorInvoices: [],
    expenses: [],
    reimbursements: [],
    customerPayments: [],
    vendorPayments: [],
    allocations: [],
    unidentifiedReceipts: [],
  }
}
