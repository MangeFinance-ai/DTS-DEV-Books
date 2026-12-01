import { dbFrom, dbRpc } from '../../../lib/db'

/**
 * Which OPTIONAL database pieces exist: the Sprint 2 migrations (20261108100000 / 110000 / 120000) and the Sprint 7.5 ones
 * (20261109101000 posting_hold, 110000 held create, 120000 edit a held invoice; 130000 only adds the allocation and credit-note
 * triggers and has nothing to probe). The app must work whether or not they are applied, so every use of one asks here first.
 * Apply order is A, C, D, B: held create (B) goes last and refuses to run before C and D, so a database with held invoices has them all.
 *
 * ⚠️ ONLY "NOT FOUND" IS ABSENT (function not found, column not found). An error WITH A SQLSTATE from the function means it exists; a
 *    failure with no SQLSTATE (network, gateway, expired token) proves nothing, and neither does a COLUMN probe that fails for another reason, so the whole answer is
 *    "absent" and is not cached -- the next screen tries again. Nothing is created or changed by a probe: a function is
 *    called with null arguments it cannot act on (every one of them refuses a null payload before it writes), and the
 *    columns are selected with `limit(0)`.
 */
export interface MfinCapabilities {
  /** `fn_mfin_peek_ar_invoice_number` exists: the builder may show the next number. */
  numberPeek: boolean
  /** `ar_invoice.service_period_start/end` exist: a create may send the period keys. */
  servicePeriod: boolean
  /** `ar_invoice.row_version` exists: an edit may send `expectedVersion`. */
  rowVersion: boolean
  /** `ar_invoice.posting_hold` exists: a read may select it, and the screens can tell a held invoice from a posted one. */
  postingHold: boolean
  /** `fn_mfin_create_ar_invoice_held` exists: the builder's Save draft keeps the invoice out of the ledger until its first payment is recorded. */
  heldCreate: boolean
  /** `fn_mfin_update_ar_invoice_draft` exists: a held invoice can be edited in full (lines, hours, rates, invoice date, service month). */
  draftUpdate: boolean
  /** `fn_mfin_update_ar_invoice` exists (20260914100000): the draft invoice page may offer the payment-term panel (Sprint 7.3). */
  termsUpdate: boolean
  /** `fn_mfin_update_ap_invoice_unpaid` exists (20261109160000): an unpaid vendor bill can be edited in place. */
  apUpdate: boolean
}

export const NO_CAPABILITIES: MfinCapabilities = {
  numberPeek: false, servicePeriod: false, rowVersion: false,
  postingHold: false, heldCreate: false, draftUpdate: false, termsUpdate: false, apUpdate: false,
}

/** "The thing is not there" as PostgREST / Postgres say it: a function or a column that does not exist. */
function isMissing(error: { code?: string; message?: string }): boolean {
  const code = error.code ?? ''
  return code === 'PGRST202' || code === '42883' || code === '42703' || code === 'PGRST204'
    || /could not find the function|does not exist/i.test(error.message ?? '')
}

/** True when `error` says "this column does not exist". Shared by reads that must work on a database without the column. */
export const isMissingError = isMissing

/** A SQLSTATE is exactly five characters of digits and capitals ('P0001', '42501', '22023'). PostgREST's own codes ('PGRST301') and a transport failure (no code) are not. */
const isSqlState = (code: string | undefined): boolean => /^[0-9A-Z]{5}$/.test(code ?? '')

async function columnExists(column: string): Promise<boolean> {
  const { error } = await dbFrom('ar_invoice').select(column).limit(0)
  if (!error) return true
  // A user who may not read the table cannot read the column either: for a READ there is nothing to ask for, which is what "absent" means here.
  if (error.code === '42501') return false
  if (isMissing(error)) return false
  throw error
}

/**
 * ⚠️ ONLY "NOT FOUND" MEANS ABSENT. The function is called with null arguments, which a real one may well refuse
 *    (a null-argument error, a permission error): any answer except "function not found" proves it exists.
 */
async function functionExists(name: string, args: Record<string, null>): Promise<boolean> {
  const { error } = await dbRpc(name, args)
  if (!error) return true
  if (isMissing(error)) return false
  // ⚠️ "EXISTS" NEEDS EVIDENCE THAT THE FUNCTION RAN. An error with a SQLSTATE is the function (or the database) answering: it refused the null
  //    arguments, or the caller may not execute it, so it is there. Anything else (a gateway or network failure, an expired token, PostgREST loading
  //    its schema cache, a 429 or 5xx) says nothing about the function: the probe cannot be answered, and a wrong "exists" would be cached for the whole
  //    session and send every Save draft to a function that is not there.
  if (isSqlState(error.code)) return true
  throw Object.assign(new Error(error.message || 'The capability probe could not be answered'), { code: error.code })
}

/** Throws when the answer cannot be trusted; the caller treats that as "absent, try again later". */
export async function probeMfinCapabilities(): Promise<MfinCapabilities> {
  const [numberPeek, servicePeriod, rowVersion, postingHold, heldCreate, draftUpdate, termsUpdate, apUpdate] = await Promise.all([
    functionExists('fn_mfin_peek_ar_invoice_number', { p_legal_entity_id: null, p_accounting_period_id: null }),
    columnExists('service_period_start'), columnExists('row_version'), columnExists('posting_hold'),
    functionExists('fn_mfin_create_ar_invoice_held', { p_header: null, p_lines: null }),
    functionExists('fn_mfin_update_ar_invoice_draft', { p_payload: null }),
    functionExists('fn_mfin_update_ar_invoice', { p_invoice_id: null, p_patch: null }),
    functionExists('fn_mfin_update_ap_invoice_unpaid', { p_payload: null }),
  ])
  holdKnown = postingHold
  return { numberPeek, servicePeriod, rowVersion, postingHold, heldCreate, draftUpdate, termsUpdate, apUpdate }
}

/**
 * ⚠️ WHETHER `ar_invoice.posting_hold` EXISTS, FOR READS THAT RUN OUTSIDE REACT (the invoice list is loaded by the ported finance snapshot).
 *    The column is a property of the DATABASE, not of a tenant, so one answer serves the page. The full probe above records its answer here,
 *    so a screen that has already probed costs the list nothing; if nothing has asked yet the one column is asked once (concurrent callers
 *    share that one request). A read that must name the column is sent ONLY after this says yes. A probe that cannot be answered says "no"
 *    and is not remembered: the list is read exactly as it was before migration A existed, and the next load asks again.
 */
let holdKnown: boolean | null = null
let holdAsking: Promise<boolean> | null = null

/** Forgets the answer. Tests, and a sign-out that wants the next session to ask again. */
export function resetKnownPostingHold(): void { holdKnown = null; holdAsking = null }

export function postingHoldAvailable(): Promise<boolean> {
  if (holdKnown !== null) return Promise.resolve(holdKnown)
  holdAsking ??= columnExists('posting_hold').then(
    (v) => { holdKnown = v; holdAsking = null; return v },
    () => { holdAsking = null; return false },
  )
  return holdAsking
}
