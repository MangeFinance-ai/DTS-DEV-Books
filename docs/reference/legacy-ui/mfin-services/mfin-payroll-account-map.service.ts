import { dbRpc } from '../../../lib/db'
import { logSupabaseError, safeServerMessage } from '../../../lib/supabase-error'

/**
 * Payroll account mapping per legal entity (supabase/ats-adoption/73_payroll_account_mapping_PROPOSED.sql, interface
 * MFIN_PAYROLL_SETUP). Which ledger account each payroll role posts to when a run is posted to the ledger. Nothing
 * about which account is acceptable (chart ownership, account type, control account, project or resource requirements)
 * is decided here: the three functions below are the only judge, and this file sends the caller's choice and shows the
 * server's own refusal sentence rather than re-deciding it.
 *
 * ⚠️ fn_mfin_payroll_account_map_* NAMES NEED NO ENTRY IN src/lib/db.ts. Every `fn_mfin_*` routine already resolves to
 *    the `mfin` schema by the prefix rule in `domainOfFunction`; adding these three to FUNCTION_DOMAIN would be dead
 *    weight, not a safety net (see db.ts's own comment on the routine move).
 */

async function call<T>(operation: string, fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await dbRpc(fn, args)
  if (error) { logSupabaseError(operation, error); throw error }
  return data as T
}

export type PayrollAccountRoleKey = 'NONE' | 'STATUTORY_CODE' | 'DEDUCTION_TYPE'

/** The closed set `mfin.payroll_account_map.deduction_type` accepts (file 73's check constraint). Not every role uses every value. */
export const DEDUCTION_TYPE_OPTIONS = ['pf_employee', 'pf_employer', 'pt', 'tds', 'advance', 'loan', 'other'] as const

export interface PayrollAccountMapping {
  id: string
  statutory_code: string | null
  deduction_type: string | null
  account_id: string
  account_code: string
  account_name: string
  note: string | null
  updated_at: string
}

export interface PayrollAccountRole {
  role_code: string
  role_name: string
  normal_side: 'DEBIT' | 'CREDIT'
  allowed_account_types: string[]
  keyed_by: PayrollAccountRoleKey
  is_required: boolean
  description: string | null
  mappings: PayrollAccountMapping[]
}

export interface PayrollCandidateAccount {
  id: string
  account_code: string
  account_name: string
  account_type_code: string | null
  warnings: string[]
}

export interface PayrollAccountMapList {
  legal_entity: { id: string; code: string; name: string; currency_code: string | null }
  roles: PayrollAccountRole[]
  /** Every account of this entity's chart that passes the ENTITY-level tests. The role's account-type test is applied by the screen, from `role.allowed_account_types`; the server still enforces it on save. */
  candidate_accounts: PayrollCandidateAccount[]
}

export const getPayrollAccountMapList = (legalEntityId: string) =>
  call<PayrollAccountMapList>('getPayrollAccountMapList', 'fn_mfin_payroll_account_map_list', { p_legal_entity_id: legalEntityId })

export interface PayrollAccountMapInput {
  role_code: string
  statutory_code: string | null
  deduction_type: string | null
  account_id: string
  note: string | null
}

export interface PayrollAccountMapSaveResult {
  id: string
  unchanged: boolean
  replaced_id?: string | null
}

export const savePayrollAccountMap = (legalEntityId: string, payload: PayrollAccountMapInput) =>
  call<PayrollAccountMapSaveResult>('savePayrollAccountMap', 'fn_mfin_payroll_account_map_save', { p_legal_entity_id: legalEntityId, p_payload: payload })

export interface PayrollAccountMapReadiness {
  ready: boolean
  missing: string[]
  warnings: string[]
}

export const getPayrollAccountMapReadiness = (legalEntityId: string) =>
  call<PayrollAccountMapReadiness>('getPayrollAccountMapReadiness', 'fn_mfin_payroll_account_map_readiness', { p_legal_entity_id: legalEntityId })

/** Our own refusal sentences (23514, 42501, P0002) pass through; anything else is the fallback. */
export function payrollAccountMapMessage(error: unknown, fallback: string): string {
  return safeServerMessage(error, fallback)
}
