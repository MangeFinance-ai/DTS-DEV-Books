import { useEffect, useMemo, useState } from 'react'
import { createMfinMasterDataGateway } from './mfin-master-data.gateway'
import { useMfinOrganizationId } from './mfin-organization'

/**
 * Code-list values as picker options — UNIT_OF_MEASURE, BILLING_MODEL,
 * W9_STATUS and the rest (issues #36, #38, #39).
 *
 * ⚠️ BY EXACT `list_code`, NOT BY A NAME HEURISTIC. These lists are seeded by
 *    the tenant default data (20260930230000) and 20260930239000 under fixed
 *    codes; matching on words, as the payment-method loader has to, would let a
 *    tenant's own "Billing model (old)" list answer instead.
 *
 * ⚠️ THE ACTIVE ORGANIZATION'S VALUES ONLY. `code_value` is per organization and
 *    RLS admits every organization the user holds the privilege in; the gateway
 *    filters by the organization it was created for.
 */
export interface CodeValueOption {
  code: string
  label: string
}

const PAGE = { page: 1, pageSize: 200, search: '' } as const

export async function loadCodeValueOptions(
  organizationId: number | null,
  listCode: string,
): Promise<CodeValueOption[]> {
  const gateway = createMfinMasterDataGateway(organizationId)
  const lists = await gateway.listCodeLists({ ...PAGE, search: listCode })
  const list = lists.rows.find(l => l.active && l.listCode.toUpperCase() === listCode.toUpperCase())
  if (!list) return []
  const values = await gateway.listCodeValues(list.id, PAGE)
  return values.rows
    .filter(v => v.active)
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
    .map(v => ({ code: v.valueCode, label: v.valueLabel || v.valueCode }))
}

export interface CodeValueSets {
  loading: boolean
  error: string | null
  optionsFor(listCode: string): CodeValueOption[]
  /** The value's label, or the code itself when the list no longer offers it. */
  labelFor(listCode: string, code: string | null | undefined): string
}

/**
 * Several lists at once, re-read when the active organization changes.
 *
 * ⚠️ ONE HOOK FOR ANY NUMBER OF LISTS: a descriptor declares a varying number of
 *    code columns, and a hook per column would change the hook count between
 *    renders.
 */
export function useCodeValueSets(listCodes: readonly string[]): CodeValueSets {
  const organizationId = useMfinOrganizationId()
  const key = [...new Set(listCodes)].sort().join('|')
  const [state, setState] = useState<{ key: string; sets: Record<string, CodeValueOption[]>; error: string | null } | null>(null)

  useEffect(() => {
    if (!key) return
    let cancelled = false
    const codes = key.split('|')
    Promise.all(codes.map(code => loadCodeValueOptions(organizationId, code)))
      .then(results => {
        if (cancelled) return
        setState({ key: `${organizationId}:${key}`, sets: Object.fromEntries(codes.map((c, i) => [c, results[i]])), error: null })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setState({
          key: `${organizationId}:${key}`, sets: {},
          error: error instanceof Error ? error.message : 'The code list could not be read.',
        })
      })
    return () => { cancelled = true }
  }, [organizationId, key])

  return useMemo<CodeValueSets>(() => {
    const current = state && state.key === `${organizationId}:${key}` ? state : null
    return {
      loading: key !== '' && current === null,
      error: current?.error ?? null,
      optionsFor: (listCode) => current?.sets[listCode] ?? [],
      labelFor: (listCode, code) => {
        if (!code) return ''
        return current?.sets[listCode]?.find(o => o.code === code)?.label ?? code
      },
    }
  }, [state, organizationId, key])
}
