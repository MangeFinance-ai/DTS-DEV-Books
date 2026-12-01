import { dbFrom } from '../../../lib/db'
import { logSupabaseError } from '../../../lib/supabase-error'

/**
 * The parent links of one chart, for the "no cycles" rule (issue #35, MFIN-03).
 *
 * ⚠️ THE SERVER IS THE RULE; THIS IS THE COURTESY. `fn_mfin_account_hierarchy_guard`
 *    (20260930239000) refuses a parent that would loop the hierarchy back on
 *    itself, however deep. The account form uses these links only to stop
 *    OFFERING such a parent, so the user is not handed a choice that is certain
 *    to be refused. Only two columns, and only the chart being edited.
 */
export async function loadAccountParentLinks(chartOfAccountsId: string): Promise<Map<string, string | null>> {
  const { data, error } = await dbFrom('account')
    .select('id, parent_account_id')
    .eq('chart_of_accounts_id', chartOfAccountsId)
  if (error) {
    logSupabaseError('mfinAccountTree:links', error)
    throw error
  }
  const links = new Map<string, string | null>()
  for (const row of (data ?? []) as unknown as { id: string; parent_account_id: string | null }[]) {
    links.set(String(row.id), row.parent_account_id == null ? null : String(row.parent_account_id))
  }
  return links
}

/** Every account below `accountId` — any depth — never including itself. Cycle-safe. */
export function descendantsOf(links: ReadonlyMap<string, string | null>, accountId: string): string[] {
  const children = new Map<string, string[]>()
  for (const [id, parent] of links) {
    if (parent == null) continue
    children.set(parent, [...(children.get(parent) ?? []), id])
  }
  const seen = new Set<string>([accountId])
  const out: string[] = []
  const queue = [...(children.get(accountId) ?? [])]
  while (queue.length) {
    const id = queue.shift()!
    if (seen.has(id)) continue
    seen.add(id)
    out.push(id)
    queue.push(...(children.get(id) ?? []))
  }
  return out
}
