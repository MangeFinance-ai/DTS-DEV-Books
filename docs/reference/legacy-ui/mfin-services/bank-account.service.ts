import { dbFrom, dbRpc } from '../../../lib/db'
import { logSupabaseError } from '../../../lib/supabase-error'
import { MfinNotConnectedError, emptyPage, type MfinPage } from './mfin-contracts'

/**
 * Bank accounts — Administration > Accounting Setup > Bank Accounts.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ `mfin.bank_account` IS NEVER READ DIRECTLY. `v_bank_account` IS THE ONLY READ PATH.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * `account_number_enc` and `routing_code_enc` are `bytea` columns with no SELECT
 * grant to `authenticated` at all (confirmed against live grants: 21 of 23
 * columns are granted, those two are not). A `select *` or a direct column list
 * naming either one 42501s. `v_bank_account` projects everything a screen is
 * allowed to see — `account_number_masked`, `account_number_last4`, `can_reveal`
 * — and nothing this file does reaches past it except the one reveal RPC below,
 * which is audited and rate-limited on the server.
 *
 * Every write goes through the four RPCs (`fn_mfin_bank_account_save`,
 * `_set_status`, `_reveal`, `fn_mfin_bank_book_balance`) — never a direct
 * insert/update on `bank_account`, which the screen could not do correctly even
 * if RLS allowed it: the encrypted columns have to be written through
 * `pgp_sym_encrypt` inside the function, not from the browser.
 */

export type BankAccountOwnerType = 'ORGANIZATION' | 'CUSTOMER' | 'VENDOR'

export interface BankAccountRecord {
  id: string
  organizationId: number
  legalEntityId: string | null
  legalEntityCode: string | null
  ownerType: BankAccountOwnerType
  customerId: string | null
  vendorId: string | null
  ownerCode: string | null
  ownerName: string | null
  accountCode: string
  accountHolderName: string
  bankName: string
  accountNumberMasked: string | null
  accountNumberLast4: string | null
  accountType: string
  currencyCode: string
  glAccountId: string | null
  glAccountCode: string | null
  glAccountName: string | null
  openedDate: string | null
  status: string
  inactiveReason: string | null
  isDefault: boolean
  /** Whether THIS caller may call `revealBankAccount` for THIS row. Never recomputed in the browser. */
  canReveal: boolean
  createdAt: string
  updatedAt: string
}

const COLUMNS = [
  'id', 'organization_id', 'legal_entity_id', 'legal_entity_code', 'owner_type', 'customer_id', 'vendor_id',
  'owner_code', 'owner_name', 'account_code', 'account_holder_name', 'bank_name',
  'account_number_masked', 'account_number_last4', 'account_type', 'currency_code',
  'gl_account_id', 'gl_account_code', 'gl_account_name', 'opened_date', 'status', 'inactive_reason',
  'is_default', 'can_reveal', 'created_at', 'updated_at',
].join(', ')

function toRecord(row: Record<string, unknown>): BankAccountRecord {
  return {
    id: String(row.id),
    organizationId: Number(row.organization_id),
    legalEntityId: row.legal_entity_id === null ? null : String(row.legal_entity_id),
    legalEntityCode: row.legal_entity_code === null ? null : String(row.legal_entity_code),
    ownerType: String(row.owner_type) as BankAccountOwnerType,
    customerId: row.customer_id === null ? null : String(row.customer_id),
    vendorId: row.vendor_id === null ? null : String(row.vendor_id),
    ownerCode: row.owner_code === null ? null : String(row.owner_code),
    ownerName: row.owner_name === null ? null : String(row.owner_name),
    accountCode: String(row.account_code ?? ''),
    accountHolderName: String(row.account_holder_name ?? ''),
    bankName: String(row.bank_name ?? ''),
    accountNumberMasked: row.account_number_masked === null ? null : String(row.account_number_masked),
    accountNumberLast4: row.account_number_last4 === null ? null : String(row.account_number_last4),
    accountType: String(row.account_type ?? ''),
    currencyCode: String(row.currency_code ?? ''),
    glAccountId: row.gl_account_id === null ? null : String(row.gl_account_id),
    glAccountCode: row.gl_account_code === null ? null : String(row.gl_account_code),
    glAccountName: row.gl_account_name === null ? null : String(row.gl_account_name),
    openedDate: row.opened_date === null ? null : String(row.opened_date),
    status: String(row.status ?? ''),
    inactiveReason: row.inactive_reason === null ? null : String(row.inactive_reason),
    isDefault: row.is_default === true,
    canReveal: row.can_reveal === true,
    createdAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? ''),
  }
}

/** Every bank account the caller's organization and RLS allow. DataTable does search/filter/sort/paging client-side, same as every other MFin list screen. */
export async function listBankAccounts(): Promise<MfinPage<BankAccountRecord>> {
  const { data, error } = await dbFrom('v_bank_account').select(COLUMNS).order('account_code', { ascending: true })
  if (error) { logSupabaseError('listBankAccounts', error); throw error }
  const rows = ((data ?? []) as unknown as Record<string, unknown>[]).map(toRecord)
  return { rows, total: rows.length, page: 1, pageSize: Math.max(rows.length, 1) }
}

export async function getBankAccount(id: string): Promise<BankAccountRecord | null> {
  const { data, error } = await dbFrom('v_bank_account').select(COLUMNS).eq('id', id).maybeSingle()
  if (error) { logSupabaseError('getBankAccount', error); throw error }
  return data ? toRecord(data as unknown as Record<string, unknown>) : null
}

export interface BankAccountInput {
  ownerType: BankAccountOwnerType
  legalEntityId: string | null
  customerId: string | null
  vendorId: string | null
  accountCode: string
  holderName: string
  bankName: string
  /**
   * ⚠️ THE FULL NUMBER, SENT ONCE, NEVER STORED IN THIS MODULE AFTER THE CALL RETURNS.
   *    Omitted (undefined) on an edit that is not changing the number — the RPC
   *    keeps the stored value when this key is absent from the payload.
   */
  accountNumber?: string
  routingCode?: string
  accountType: string
  currencyCode: string
  glAccountId: string | null
  openedDate: string | null
  status: string
  inactiveReason: string | null
  isDefault: boolean
}

/** Create (id omitted) or update (id given) one bank account. Returns the row's id. */
export async function saveBankAccount(input: BankAccountInput, id?: string): Promise<string> {
  const payload: Record<string, unknown> = {
    ownerType: input.ownerType,
    legalEntityId: input.legalEntityId,
    customerId: input.customerId,
    vendorId: input.vendorId,
    accountCode: input.accountCode,
    holderName: input.holderName,
    bankName: input.bankName,
    accountType: input.accountType,
    currencyCode: input.currencyCode,
    glAccountId: input.glAccountId,
    openedDate: input.openedDate,
    status: input.status,
    inactiveReason: input.inactiveReason,
    isDefault: input.isDefault,
  }
  // Only sent when actually provided — see the field's own note above.
  if (input.accountNumber !== undefined) payload.accountNumber = input.accountNumber
  if (input.routingCode !== undefined) payload.routingCode = input.routingCode

  const { data, error } = await dbRpc('fn_mfin_bank_account_save', { p_payload: payload, p_id: id ?? null })
  if (error) {
    logSupabaseError('saveBankAccount', error)
    if ((error as { code?: string }).code === 'PGRST202') throw new MfinNotConnectedError('Saving a bank account')
    throw error
  }
  return String(data)
}

/** Inactivate/reactivate. The server's refusal text (unmatched statement lines, non-zero ledger balance) is surfaced verbatim — never rewritten. */
export async function setBankAccountStatus(id: string, status: string, reason: string | null): Promise<void> {
  const { error } = await dbRpc('fn_mfin_bank_account_set_status', { p_id: id, p_status: status, p_reason: reason })
  if (error) { logSupabaseError('setBankAccountStatus', error); throw error }
}

export interface RevealedBankNumbers {
  accountNumber: string
  routingCode: string | null
}

/**
 * The ONE call that returns a full account/routing number.
 *
 * ⚠️ THE CALLER MUST HOLD THE RESULT IN COMPONENT STATE ONLY. Never logged, never
 *    put in a toast, never passed through `logSupabaseError` (the success path
 *    here never does). Audited and rate-limited (20 per 10 minutes) on the server
 *    — a limit refusal surfaces as an ordinary thrown error with the server's
 *    own message, not a generic one, so the person sees the real limit.
 */
export async function revealBankAccount(id: string): Promise<RevealedBankNumbers> {
  const { data, error } = await dbRpc('fn_mfin_bank_account_reveal', { p_id: id })
  if (error) {
    // ⚠️ No value to redact here — a failed reveal carries no number. Logged exactly
    //    like any other RPC error; the hard rule is about the SUCCESS payload.
    logSupabaseError('revealBankAccount', error)
    throw error
  }
  const d = (data ?? {}) as { accountNumber?: string; routingCode?: string | null }
  return { accountNumber: String(d.accountNumber ?? ''), routingCode: d.routingCode == null ? null : String(d.routingCode) }
}

/** Book balance as of a date, from posted journal activity — read-only, nothing cached here. */
export async function getBankBookBalance(bankAccountId: string, asOf: string): Promise<number> {
  const { data, error } = await dbRpc('fn_mfin_bank_book_balance', { p_bank_account_id: bankAccountId, p_as_of: asOf })
  if (error) { logSupabaseError('getBankBookBalance', error); throw error }
  return Number(data ?? 0)
}

export function emptyBankAccountPage(): MfinPage<BankAccountRecord> {
  return emptyPage<BankAccountRecord>()
}

// ── Validation (mirrors the database's own rules; the server is still the gate) ──

/** 6–17 digits once spaces and dashes are stripped. */
export function isValidAccountNumber(raw: string): boolean {
  const digits = raw.replace(/[\s-]/g, '')
  return /^\d{6,17}$/.test(digits)
}

/** 9-digit routing number, or IFSC (ABCD0123456), or SWIFT (8 or 11 alphanumerics). */
export function isValidRoutingCode(raw: string): boolean {
  const v = raw.trim().toUpperCase()
  if (/^\d{9}$/.test(v)) return true
  if (/^[A-Z]{4}0[A-Z0-9]{6}$/.test(v)) return true
  if (/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(v)) return true
  return false
}
