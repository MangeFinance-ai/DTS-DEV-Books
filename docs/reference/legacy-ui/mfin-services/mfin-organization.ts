import { useMemo } from 'react'
import { useAuth } from '../../auth/context/AuthContext'

/**
 * The organization label MFIN screens display.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ WHY THIS EXISTS — IT REPLACES A REAL DEFECT
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * MFIN's ported filter state derived this from the FINANCE SNAPSHOT:
 *
 *     const organizationName = (current?.organizations ?? []).map(o => o.name).join(' · ')
 *
 * The snapshot comes from the finance gateway, which is currently the prototype
 * adapter — so every user, in every tenant, saw `"Druthion Demo Organization"`
 * from a fixture array. Not a cosmetic problem: the organization label is how a
 * user in a multi-tenant product confirms which books they are looking at, and
 * it was showing a name belonging to nobody.
 *
 * The authenticated organization is already resolved at sign-in and has been all
 * along. `AuthProvider` loads it via the caller-bound access read (fn_current_identity_and_access)
 * and exposes it as `useAuth().organizations`; the same
 * value drives the Administration organization pickers. No new query, no new
 * source of truth — this reads what authentication already knows.
 *
 * ── Impersonation ────────────────────────────────────────────────────────────
 *
 * `useAuth().organizations` is already narrowed to the impersonated tenant while
 * an impersonation session is active (see AuthContext). Reading it here rather
 * than the raw list means MFIN shows the organization the admin is ACTING AS,
 * which is the one whose numbers are on screen.
 */
/**
 * The organization MFIN acts in, or null when there is no single answer.
 *
 * ⚠️ THE ACTIVE ORGANIZATION FIRST, THE SOLE MEMBERSHIP SECOND (issues #35–#46).
 *    The database answers "which tenant" with `admin.fn_caller_organization_id()`:
 *    `user_context.active_organization_id`, else the home organization. The user
 *    menu's Switch Organization writes that context and `AuthContext` mirrors it as
 *    `activeOrganizationId`. MFIN used to ignore it and act only when the user
 *    belonged to exactly one organization — so an administrator in two
 *    organizations could not create anything, and the screens and the server could
 *    disagree about the tenant. Now:
 *
 *      active organization (if it is one of the user's active organizations)
 *        else the only active organization
 *          else null — the caller refuses rather than guessing
 *
 * ⚠️ NULL IS STILL A REAL ANSWER, NOT A LOADING STATE. Every caller must refuse
 *    rather than pick the first — `useMfinData` and the invoice and settlement
 *    option loaders do.
 *
 * ⚠️ ONE DEFINITION, ON PURPOSE (CLAUDE.md rule 4a's reasoning): two answers to
 *    "which tenant is this" is how a screen writes into one organization while
 *    showing another.
 */
export function resolveMfinOrganizationId(
  organizations: { organization_id: number; status: boolean }[],
  activeOrganizationId: number | null | undefined,
): number | null {
  const active = organizations.filter((organization) => organization.status)
  if (activeOrganizationId != null && active.some((o) => o.organization_id === activeOrganizationId)) {
    return activeOrganizationId
  }
  return active.length === 1 ? active[0].organization_id : null
}

export function useMfinOrganizationId(): number | null {
  const { organizations, activeOrganizationId } = useAuth()
  return resolveMfinOrganizationId(organizations, activeOrganizationId)
}

/** Kept for the existing call sites (including one ported vendor file); same answer as `useMfinOrganizationId`. */
export function useSoleOrganizationId(): number | null {
  return useMfinOrganizationId()
}

export function useMfinOrganizationName(): string {
  const { organizations, activeOrganizationId, identity } = useAuth()

  return useMemo(() => {
    // The organization whose books are on screen — the same one the server reads —
    // not every membership joined together (that read "A · B" while showing A's data).
    const id = resolveMfinOrganizationId(organizations, activeOrganizationId)
    if (id != null) return organizations.find((org) => org.organization_id === id)?.organization_name ?? ''
    const names = organizations.filter((org) => org.status).map((org) => org.organization_name)
    if (names.length > 0) return names.join(' · ')
    // A signed-in user always has an organization; this is the "still resolving"
    // moment, not a real state. Empty string lets callers fall back to their own
    // neutral wording rather than printing a placeholder that looks like data.
    return identity ? '' : ''
  }, [organizations, activeOrganizationId, identity])
}
