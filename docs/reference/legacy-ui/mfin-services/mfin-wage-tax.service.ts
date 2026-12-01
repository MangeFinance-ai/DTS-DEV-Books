import { dbRpc } from '../../../lib/db'
import { logSupabaseError, safeServerMessage } from '../../../lib/supabase-error'

/**
 * State wage-tax rules and the state tax estimate (file 60, PROPOSED, NOT APPLIED). Four secured functions are the whole contract; the two tables have no client grant.
 * Workforce computes nothing: it shows what `fn_state_tax_estimate` returns. A rule is a draft until MFIN approves it; an approved rule is never edited, a change is a new dated rule.
 */
export type WageTaxMethod = 'NONE' | 'FLAT_PERCENT' | 'ELECTED_PERCENT' | 'SLAB_AMOUNT'
export type WageTaxStatus = 'draft' | 'approved'
export type WageTaxSlab = { from_amount: number; to_amount: number | null; amount: number }
export type WageTaxRule = {
  rule_id: string; organization_id: number | null
  /** True for the placeholder rows the migration seeds: they are never edited, "Edit" saves the organization's own copy. */
  is_platform: boolean
  country_code: 'US' | 'IN'; state_code: string; state_name: string | null
  tax_type: 'STATE_INCOME_TAX' | 'PROFESSIONAL_TAX'
  method: WageTaxMethod | null; rate: number | null; allowed_percents: number[] | null
  effective_from: string; status: WageTaxStatus; source_note: string | null; approved_at: string | null
  slabs: WageTaxSlab[]
}
export type WageTaxFilters = { country?: 'US' | 'IN' | ''; status?: WageTaxStatus | ''; state?: string }
export type WageTaxRuleInput = {
  country_code?: 'US' | 'IN'; state_code?: string; method?: WageTaxMethod | null; rate?: number | null; allowed_percents?: number[]
  effective_from?: string; source_note?: string | null; slabs?: WageTaxSlab[]
}
export type StateTaxReason = 'NO_STATE' | 'NO_RULE' | 'NO_ELECTION' | 'ELECTION_NOT_ALLOWED' | null
export type StateTaxEstimate = {
  employee_id: string; as_of: string; gross: number; ok: boolean; reason: StateTaxReason; verified: boolean
  state_code?: string; state_name?: string; country_code?: 'US' | 'IN'; tax_type?: string
  rule_id?: string; rule_status?: 'draft' | 'approved' | 'draft_empty'; method?: WageTaxMethod; rate?: number | null; source_note?: string | null
  effective_from?: string; election_percent?: number; amount?: number
}

async function call<T>(operation: string, fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await dbRpc(fn, args)
  if (error) { logSupabaseError(operation, error); throw error }
  return data as T
}

export async function listWageTaxRules(organizationId: number, filters: WageTaxFilters = {}): Promise<WageTaxRule[]> {
  const clean = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined && v !== ''))
  const result = await call<{ rows?: WageTaxRule[] }>('listWageTaxRules', 'fn_wage_tax_rules_list', { p_organization_id: organizationId, p_filters: clean })
  return (result?.rows ?? []).map((r) => ({ ...r, rate: r.rate === null || r.rate === undefined ? null : Number(r.rate), allowed_percents: r.allowed_percents ? r.allowed_percents.map(Number) : null,
    slabs: (r.slabs ?? []).map((s) => ({ from_amount: Number(s.from_amount), to_amount: s.to_amount === null ? null : Number(s.to_amount), amount: Number(s.amount) })) }))
}

export const saveWageTaxRule = (organizationId: number, ruleId: string | null, payload: WageTaxRuleInput) =>
  call<WageTaxRule>('saveWageTaxRule', 'fn_wage_tax_rule_save', { p_organization_id: organizationId, p_rule_id: ruleId, p_payload: payload })

export const approveWageTaxRule = (organizationId: number, ruleId: string) =>
  call<WageTaxRule>('approveWageTaxRule', 'fn_wage_tax_rule_approve', { p_organization_id: organizationId, p_rule_id: ruleId })

export async function getStateTaxEstimate(employeeId: string, gross: number, asOf: string | null): Promise<StateTaxEstimate> {
  const r = await call<StateTaxEstimate>('getStateTaxEstimate', 'fn_state_tax_estimate', { p_employee_id: employeeId, p_gross: gross, p_as_of: asOf })
  return { ...r, rate: r.rate === null || r.rate === undefined ? null : Number(r.rate), amount: r.amount === undefined ? undefined : Number(r.amount) }
}

/** Our own refusal sentences (23514, 42501, P0002) pass through; anything else is the fallback. */
export function wageTaxMessage(error: unknown, fallback: string): string {
  return safeServerMessage(error, fallback)
}
