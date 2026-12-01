import { dbFrom } from '../../../lib/db'
import { logSupabaseError } from '../../../lib/supabase-error'
import { auditedWrite } from './mfin-master-data.gateway'

// Writes go through the audited helpers, whose error translation already turns
// the 239000 refusals (duplicate pair, functional currency, currency in use)
// into sentences — see `integrityErrorMessage`.

/**
 * Legal-entity currencies (issue #41, MFIN-08). Live table
 * `legal_entity_currency`: which currencies an entity may transact in.
 *
 * ⚠️ THE SERVER OWNS THE RULES (20260930239000, `fn_mfin_legal_entity_currency_guard`):
 *    `is_functional` is FORCED from `legal_entity.functional_currency_code`, the
 *    functional currency cannot be deactivated, a currency still used by an
 *    active customer, vendor or project cannot be deactivated, and a currency
 *    appears once per entity. Nothing here decides any of that — the screen
 *    offers the action and shows the server's sentence when it refuses.
 *
 * ⚠️ `is_functional` IS NEVER SENT. A browser that could set it could give an
 *    entity two functional currencies.
 */
export interface LegalEntityCurrencyRecord {
  id: string
  legalEntityId: string
  currencyCode: string
  currencyName: string | null
  isFunctional: boolean
  active: boolean
}

const COLUMNS = 'id, legal_entity_id, currency_code, is_functional, status, currency(currency_name)'

type Row = {
  id: string; legal_entity_id: string; currency_code: string; is_functional: boolean; status: string
  currency?: { currency_name?: string | null } | null
}

export async function listLegalEntityCurrencies(legalEntityId: string): Promise<LegalEntityCurrencyRecord[]> {
  const { data, error } = await dbFrom('legal_entity_currency')
    .select(COLUMNS)
    .eq('legal_entity_id', legalEntityId)
    .order('is_functional', { ascending: false })
    .order('currency_code', { ascending: true })
  if (error) {
    logSupabaseError('mfinLegalEntityCurrency:list', error)
    throw error
  }
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: r.id,
    legalEntityId: r.legal_entity_id,
    // char(3): trimmed, never re-cased — the code is the currency's identity.
    currencyCode: String(r.currency_code).trim(),
    currencyName: r.currency?.currency_name ?? null,
    isFunctional: r.is_functional === true,
    active: r.status === 'ACTIVE',
  }))
}

export async function addLegalEntityCurrency(legalEntityId: string, currencyCode: string): Promise<{ id: string }> {
  return auditedWrite.insert('legal_entity_currency', 'id', {
    legal_entity_id: legalEntityId,
    currency_code: currencyCode.trim(),
    status: 'ACTIVE',
  })
}

export async function setLegalEntityCurrencyActive(id: string, active: boolean): Promise<{ id: string }> {
  return auditedWrite.update('legal_entity_currency', 'id', id, {
    status: active ? 'ACTIVE' : 'INACTIVE',
  })
}
