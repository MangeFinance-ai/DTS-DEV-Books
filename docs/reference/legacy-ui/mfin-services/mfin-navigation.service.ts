import type { GrantedApplication, GrantedInterface, GrantedModule } from '../../auth/types/auth.types'
import type { MfinNavGroup, MfinNavInterface, MfinNavModule, MfinNavNode } from '../types/mfin.types'
import { resolveMfinComponent } from '../mfin-component-registry'
import { canonicalInterfaceCode, canonicalModuleCode } from '../mfin-identifiers'

export const MFIN_APPLICATION_CODE = 'MFIN'

/** `application_interface.interface_type` for a structural heading. */
const GROUP_TYPE = 'GROUP'

/**
 * Sorts after every row that carries a `display_order`. The explicit "unknown".
 *
 * ⚠️ A real number, not Infinity: it is subtracted below, and `Infinity - Infinity`
 *    is NaN, which makes a comparator return NaN and the sort order undefined.
 */
export const UNORDERED = Number.MAX_SAFE_INTEGER

/**
 * ⚠️ THE ORDERING RULE, AND NOW THE WHOLE OF IT.
 *
 * `display_order` is a live column on both `application_interface` and
 * `application_module`, it is selected, and it is authoritative. The two
 * transitional maps that stood in for it while it was believed absent have been
 * deleted — see the note in mfin-identifiers.ts.
 *
 *     display_order → UNORDERED, then label, then canonical code.
 *
 * A row with no order sorts last, alphabetically. That is the explicit fallback,
 * deliberately chosen, and the 42-page hierarchy is NOT encoded here as a
 * substitute for it — the database owns the order.
 */
function orderOf(explicit: number | null): number {
  // ⚠️ `!== null && !== undefined`, not a truthiness check: a display_order of 0
  //    is a perfectly good "first" and `if (explicit)` would discard it.
  if (explicit !== null && explicit !== undefined) return explicit
  return UNORDERED
}

type Sortable = { displayOrder: number | null; canonicalCode: string; label: string }

function byOrderThenLabel(a: Sortable, b: Sortable): number {
  const delta = orderOf(a.displayOrder) - orderOf(b.displayOrder)
  if (delta !== 0) return delta
  const byLabel = a.label.localeCompare(b.label)
  if (byLabel !== 0) return byLabel
  // ⚠️ The final tie-break, and it is not decorative. Two rows sharing an order
  //    AND a label previously fell through to array order — which is whatever
  //    order PostgREST happened to return them in, so the menu could reorder
  //    itself between two loads of the same data. Canonical code is unique per
  //    row, so this makes the sort total.
  return a.canonicalCode.localeCompare(b.canonicalCode)
}

/**
 * Is this row a structural heading?
 *
 * Absent and null both mean PAGE — Administration rows predate the column, and treating them as
 * groups would empty the Administration sidebar.
 */
function isGroupRow(iface: GrantedInterface): boolean {
  return (iface.interface_type ?? '').toUpperCase() === GROUP_TYPE
}

/**
 * A PAGE must clear every one of these. Failing any one means the entry does not exist — not
 * greyed out, not disabled, not a dead link:
 *
 *  1. the user holds READ (FULL_ACCESS already expanded upstream)
 *  2. `is_navigable` is true — the row is meant to appear in a menu at all
 *  3. `route` is set — there is somewhere to navigate to
 *  4. `component_key` is set AND present in the frontend allowlist — there is something to render
 *
 * ⚠️ Tests 3 and 4 are what stop a row added to the database from putting a dead link in the
 *    sidebar, and they are why a null-route PAGE fails closed rather than becoming clickable.
 *    GROUP rows are exempt from 3 and 4 — and only from those — because a heading has no
 *    destination by definition. They are NOT exempt from 1.
 */
function toPage(iface: GrantedInterface, hasRead: (interfaceCode: string) => boolean): MfinNavInterface | null {
  if (!hasRead(iface.interface_code)) return null
  if (iface.is_navigable === false) return null
  if (!iface.route || !iface.component_key) return null
  if (!resolveMfinComponent(iface.component_key)) return null
  return {
    kind: 'page',
    interfaceId: iface.interface_id,
    interfaceCode: iface.interface_code,
    canonicalCode: canonicalInterfaceCode(iface.interface_code),
    label: iface.interface_name,
    route: iface.route,
    componentKey: iface.component_key,
    displayOrder: iface.display_order ?? null,
  }
}

/**
 * Builds one module's node tree: groups with their authorized children, and ungrouped pages.
 *
 * Hierarchy comes from `parent_interface_id`. A page whose parent is a GROUP nests under it; a
 * page with no parent, or whose parent is not a visible group, sits at module level. That last
 * clause matters: a page must never disappear because its heading was filtered out.
 */
function buildModuleNodes(module: GrantedModule, hasRead: (interfaceCode: string) => boolean): { nodes: MfinNavNode[]; pages: MfinNavInterface[] } {
  const groupRows = module.interfaces.filter(isGroupRow)
  const pageRows = module.interfaces.filter((iface) => !isGroupRow(iface))

  // A group is authorized in its own right — a heading the user may not READ is not shown, and
  // neither are its children, which are filtered on their own grants anyway.
  const groups = new Map<number, MfinNavGroup>()
  for (const row of groupRows) {
    if (!hasRead(row.interface_code)) continue
    groups.set(row.interface_id, {
      kind: 'group',
      interfaceId: row.interface_id,
      interfaceCode: row.interface_code,
      canonicalCode: canonicalInterfaceCode(row.interface_code),
      label: row.interface_name,
      displayOrder: row.display_order ?? null,
      children: [],
    })
  }

  const looseNodes: MfinNavNode[] = []
  const allPages: MfinNavInterface[] = []

  for (const row of pageRows) {
    const page = toPage(row, hasRead)
    if (!page) continue
    allPages.push(page)

    const parent = row.parent_interface_id !== null ? groups.get(row.parent_interface_id) : undefined
    if (parent) parent.children.push(page)
    else looseNodes.push(page)
  }

  for (const group of groups.values()) {
    // ⚠️ An empty heading is worse than no heading: it advertises screens the user cannot reach.
    if (group.children.length === 0) continue
    group.children.sort((a, b) => byOrderThenLabel(a, b))
    looseNodes.push(group)
  }

  looseNodes.sort((a, b) => byOrderThenLabel(a, b))
  allPages.sort((a, b) => byOrderThenLabel(a, b))
  return { nodes: looseNodes, pages: allPages }
}

/**
 * Builds the MFIN sidebar from the grants already resolved at sign-in — application → module →
 * optional group → interface, straight out of `getGrantedApplications()`.
 *
 * No independent menu constant and no extra query: this is a pure transform of data AuthContext
 * is holding anyway. The 42-page target hierarchy is NOT encoded here and must never be — what
 * renders is whatever the authorized database rows say, and nothing else.
 */
export function buildMfinNavigation(
  grantedApplications: GrantedApplication[],
  hasRead: (interfaceCode: string) => boolean,
): MfinNavModule[] {
  const mfin = grantedApplications.find((app) => app.application_code === MFIN_APPLICATION_CODE)
  if (!mfin || mfin.is_navigable === false) return []

  return mfin.modules
    .map((module) => {
      const { nodes, pages } = buildModuleNodes(module, hasRead)
      return {
        moduleId: module.module_id,
        moduleCode: module.module_code,
        canonicalCode: canonicalModuleCode(module.module_code),
        label: module.module_name,
        displayOrder: module.display_order ?? null,
        // ⚠️ From Havi's branch, kept. `application_module.is_navigable` false hides the whole
        //    module — it is the module-level twin of the `is_navigable` test `toPage` already
        //    applies to each interface. Null/absent means navigable, so Administration modules
        //    that predate the column are unaffected.
        isNavigable: module.is_navigable !== false,
        nodes,
        pages,
      }
    })
    // Two independent reasons a module is not shown, and they are not the same statement:
    //   · the database says it is not navigable — an explicit instruction;
    //   · nothing inside it is reachable by this user — an empty heading, worse than none.
    .filter((module) => module.isNavigable && module.pages.length > 0)
    .sort((a, b) => byOrderThenLabel(a, b))
}

/** Every reachable page across all modules, in order. */
export function allMfinPages(modules: MfinNavModule[]): MfinNavInterface[] {
  return modules.flatMap((module) => module.pages)
}

/**
 * The nav entry whose route matches this pathname, or null.
 *
 * Matching accepts the canonical route and its transitional alias, so a URL bookmarked under
 * either naming resolves to the same screen while the rename is in flight.
 */
export function findMfinInterfaceByRoute(
  modules: MfinNavModule[],
  pathname: string,
): { module: MfinNavModule; iface: MfinNavInterface } | null {
  for (const module of modules) {
    for (const page of module.pages) {
      if (page.route === pathname) return { module, iface: page }
    }
  }
  return null
}

/** The page carrying this interface code — canonical or legacy — or null. */
export function findMfinInterfaceByCode(
  modules: MfinNavModule[],
  interfaceCode: string,
): { module: MfinNavModule; iface: MfinNavInterface } | null {
  const wanted = canonicalInterfaceCode(interfaceCode)
  for (const module of modules) {
    for (const page of module.pages) {
      if (page.canonicalCode === wanted) return { module, iface: page }
    }
  }
  return null
}

// ── The /mfin landing preference ─────────────────────────────────────────────
//
// ⚠️ PRESENTATION ONLY. NOTHING BELOW DECIDES ACCESS.
//
// Everything here operates on `modules` — the tree `buildMfinNavigation` already
// filtered by grant and already sorted by the database's `display_order`. It can
// only ever pick between screens the user may already reach, and it can never
// surface one they may not. Removing it entirely would change which authorized
// screen /mfin opens; it would not change what anybody is allowed to see.

/**
 * The module codes that name MFIN Administration, in every naming this build meets.
 *
 * `20260911133000_register_mfin_parties.sql` uses `ADMIN`; the canonical target naming would
 * be `MFIN_ADMINISTRATION`. Both are matched, plus the bare `ADMINISTRATION` spelling, so a
 * rename does not silently turn the landing preference off.
 */
const ADMINISTRATION_MODULE_CODES: ReadonlySet<string> = new Set([
  'ADMIN', 'ADMINISTRATION', 'MFIN_ADMIN', 'MFIN_ADMINISTRATION',
])

/** Is this module MFIN Administration? Used only by the landing preference below. */
export function isAdministrationModule(module: MfinNavModule): boolean {
  return ADMINISTRATION_MODULE_CODES.has(module.moduleCode.toUpperCase())
    || ADMINISTRATION_MODULE_CODES.has(module.canonicalCode.toUpperCase())
}

/**
 * The page `/mfin` should open when there is no Dashboard to open.
 *
 * ⚠️ WHY THIS IS NOT SIMPLY `modules[0].pages[0]`.
 *
 * `20260911133000_register_mfin_parties.sql` gives the MFIN ADMIN module `display_order` 10 —
 * ahead of Money In (20) and Money Out (30) — so that a FINADMIN whose only grants are
 * Customers and Vendors enters a screen they can actually use. That ordering is right for the
 * SIDEBAR and is left exactly as the database states it.
 *
 * It is wrong for the product's front door. `/mfin` means "open MFIN", and a user who does
 * finance work should land in finance, not in the master-data screens that configure it —
 * even though those sort first. So the preference is:
 *
 *   1. the first authorized page of the first NON-Administration module, if there is one;
 *   2. otherwise the first authorized page at all, which for an admin-only user is
 *      Administration — the whole point of step 2 is that such a user still lands somewhere;
 *   3. otherwise null, and the caller shows its no-access state.
 *
 * Within each step the database's order is what picks the winner. This never reorders
 * anything and never reads a grant of its own.
 */
export function mfinLandingPage(modules: MfinNavModule[]): MfinNavInterface | null {
  const business = modules.find((module) => !isAdministrationModule(module) && module.pages.length > 0)
  if (business) return business.pages[0]
  // ⚠️ Not `modules[0].pages[0]` even here: a module with no reachable page is already
  //    filtered out of the tree, but this stays honest if that ever stops being true.
  return modules.find((module) => module.pages.length > 0)?.pages[0] ?? null
}

/** True when the user can reach any MFIN screen at all — decides whether to offer MFIN at all. */
export function hasAnyMfinAccess(modules: MfinNavModule[]): boolean {
  return modules.length > 0
}
