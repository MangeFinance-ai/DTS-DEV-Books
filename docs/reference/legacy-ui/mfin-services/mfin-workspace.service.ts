import type { GrantedApplication } from '../../auth/types/auth.types'
import type { Direction } from '../vendor/data/ledger'
import { buildMfinNavigation } from './mfin-navigation.service'
import { canonicalInterfaceCode, canonicalModuleCode } from '../mfin-identifiers'

/**
 * Which module a URL means, and which of its tabs the signed-in user may see.
 *
 * ── The authorization rule, in one place ─────────────────────────────────────
 *
 * `/mfin/money-in` and `/mfin/money-out` are module CONTAINERS, not interfaces:
 * there is no `application_interface` row for either, and none is being added.
 * They are reachable exactly when the user holds READ on at least one interface
 * belonging to that module — which is what `tabsForModule` returns, and why an
 * empty result is the same thing as "no access".
 *
 * That rule introduces no new permission mechanism. It is a statement ABOUT the
 * existing grants: `buildMfinNavigation` is the same function the sidebar is
 * built from, and the tabs are the same interface rows the four registered
 * routes resolve to. Nothing here can grant what the database did not.
 *
 * ── The tab labels ───────────────────────────────────────────────────────────
 *
 * ⚠️ THE LABEL MAP USED TO DECIDE VISIBILITY. IT NO LONGER DOES, AND MUST NOT
 *    AGAIN.
 *
 * A tab is one interface, and its label comes from `interface_name` — the
 * database's own name for the screen. `TAB_LABEL_OVERRIDE` below exists only for
 * the handful of screens whose tab caption must read differently from their
 * sidebar entry ("Money In Invoice" is right in an Administration list and wrong
 * above a grid whose heading already says Money In).
 *
 * The defect that shape removes: a frozen map that supplied the label ALSO
 * decided whether a tab appeared, so a newly granted interface — correctly
 * registered, correctly routed, visible in the sidebar — silently had no tab.
 * That looked like a partial grant and was actually a missing map entry, and
 * nothing in the product could tell you which.
 *
 * Now visibility is `module.pages`: the same authorized, navigable, routable,
 * renderable leaves the sidebar draws. `toPage()` in mfin-navigation.service.ts
 * already refuses a row with no route or an unregistered `component_key`, so a
 * tab can never point somewhere that will not render — that check lives once, in
 * the navigation layer, and the tab strip inherits it.
 */

export type MfinModuleCode = 'MIN00001' | 'MOUT00001'

export interface MfinModuleConfig {
  moduleCode: MfinModuleCode
  direction: Direction
  /** The container route. Not an interface — see the note above. */
  route: string
  title: string
}

export const MFIN_MODULES: Readonly<Record<MfinModuleCode, MfinModuleConfig>> = Object.freeze({
  MIN00001: { moduleCode: 'MIN00001', direction: 'in', route: '/mfin/money-in', title: 'Money In' },
  MOUT00001: { moduleCode: 'MOUT00001', direction: 'out', route: '/mfin/money-out', title: 'Money Out' },
})

/**
 * Module config by CANONICAL code, so a renamed row resolves without this file changing.
 * ⚠️ Transitional: when the database serves canonical codes only, fold these back into
 *    MFIN_MODULES and delete the legacy keys.
 */
const MODULE_BY_CANONICAL: Readonly<Record<string, MfinModuleConfig>> = Object.freeze({
  MFIN_MONEY_IN: MFIN_MODULES.MIN00001,
  MFIN_MONEY_OUT: MFIN_MODULES.MOUT00001,
})

/** Config for a module code in either naming, or null. */
export function moduleConfig(moduleCode: string): MfinModuleConfig | null {
  return MFIN_MODULES[moduleCode as MfinModuleCode] ?? MODULE_BY_CANONICAL[canonicalModuleCode(moduleCode)] ?? null
}

/**
 * Tab captions that must differ from `interface_name`. PRESENTATION ONLY.
 *
 * ⚠️ NOT AN ALLOWLIST. A code absent from this map still gets a tab — it just
 *    gets the label the database gave it. Adding an entry here changes wording;
 *    it never changes what the user can reach.
 *
 * Keyed by CANONICAL code and read through `canonicalInterfaceCode`, so the four
 * legacy codes the live database still serves resolve to the same caption as
 * their canonical twins without a second set of entries.
 *
 * Exported because the sidebar leaf and the tab strip must read the same: a
 * sidebar entry called "Money In Invoice" that opens a tab called "Customer
 * Invoice" is two names for one screen.
 */
export const TAB_LABEL_OVERRIDE: Readonly<Record<string, string>> = Object.freeze({
  MFIN_MI_INVOICE: 'Customer Invoice',
  MFIN_MI_PAYMENT: 'Payment',
  MFIN_MO_INVOICE: 'Vendor Invoice',
  MFIN_MO_PAYMENT: 'Payment',
})

/** The caption for one interface: the override when there is one, else the database's name. */
export function tabLabelFor(interfaceCode: string, interfaceName: string): string {
  return TAB_LABEL_OVERRIDE[canonicalInterfaceCode(interfaceCode)] ?? interfaceName
}

/**
 * The panels `MoneyWorkspace` itself can render.
 *
 * ⚠️ THIS IS THE "FIXED VIEW ENUM" THE ORIGINAL NEEDS, AND IT IS SCOPED TO THAT.
 *
 * MFIN's workspace body is a switch over three panels; that is structural, not a
 * list of permissions. So the map below answers exactly one question — "if this
 * tab is the active one, which panel does the workspace draw?" — and answers
 * `null` for every other interface, which is the truthful answer: Customers,
 * Receipts, Collections, Vendors and Expenses are full pages with their own
 * routes and components, reached by clicking their tab, not panels inside this
 * shell.
 *
 * It does NOT decide visibility, authorization, or ordering. A granted interface
 * missing from here still appears in the strip and still navigates to its own
 * screen.
 */
export type MfinWorkspaceView = 'customer-invoices' | 'vendor-invoices' | 'payments'

const WORKSPACE_VIEW: Readonly<Record<string, MfinWorkspaceView>> = Object.freeze({
  MFIN_MI_INVOICE: 'customer-invoices',
  MFIN_MO_INVOICE: 'vendor-invoices',
  MFIN_MI_PAYMENT: 'payments',
  MFIN_MO_PAYMENT: 'payments',
})

/** The panel this interface renders inside the workspace, or null when it is its own page. */
export function workspaceViewFor(interfaceCode: string): MfinWorkspaceView | null {
  return WORKSPACE_VIEW[canonicalInterfaceCode(interfaceCode)] ?? null
}

export interface MfinWorkspaceTab {
  interfaceCode: string
  /** The canonical code, for call sites reasoning in the target naming. */
  canonicalCode: string
  label: string
  /** The interface's own route — what a tab click navigates to. */
  route: string
  /** The panel the workspace draws for this tab, or null when it is a page of its own. */
  view: MfinWorkspaceView | null
}

/** True when this pathname is a module container route. */
export function moduleForRoute(pathname: string): MfinModuleCode | null {
  for (const config of Object.values(MFIN_MODULES)) {
    if (config.route === pathname) return config.moduleCode
  }
  return null
}

/**
 * The authorized tabs of one module, in the sidebar's order.
 *
 * Empty means the user may not enter this module at all — there is no such
 * thing as a module workspace with no readable interface in it.
 */
export function tabsForModule(
  moduleCode: MfinModuleCode,
  grantedApplications: GrantedApplication[],
  hasRead: (interfaceCode: string) => boolean,
): MfinWorkspaceTab[] {
  // ⚠️ Compared CANONICALLY, so a module row resolves whether the database serves
  //    MIN00001 or MFIN_MONEY_IN. Matching the literal code would silently return
  //    "no tabs" — i.e. "no access" — the day the rename lands.
  const wanted = canonicalModuleCode(moduleCode)
  const module = buildMfinNavigation(grantedApplications, hasRead)
    .find((m) => m.canonicalCode === wanted)
  if (!module) return []

  // ⚠️ `pages`, not `nodes`: tabs are a PRESENTATION of the module's authorized
  //    sibling leaves, so a leaf nested under a GROUP heading still gets a tab.
  //    Tabs never decide access — they are derived from what the grants already
  //    allowed, which is why this reads the same list the sidebar renders.
  // ⚠️ No filter. Every authorized page in this module is a tab, in the sidebar's
  //    order. `module.pages` has already excluded anything unreadable, unroutable
  //    or unrenderable, so there is nothing left here to exclude — and any filter
  //    added at this point would be a second opinion about access.
  return module.pages.map((iface) => ({
    interfaceCode: iface.interfaceCode,
    canonicalCode: iface.canonicalCode,
    label: tabLabelFor(iface.interfaceCode, iface.label),
    route: iface.route,
    view: workspaceViewFor(iface.interfaceCode),
  }))
}

/**
 * The first tab the workspace SHELL can draw a panel for, or null.
 *
 * Needed by the container routes (`/mfin/money-in`, `/mfin/money-out`), which name
 * no interface. Landing them on `tabs[0]` would open the workspace on, say,
 * Customers — a full page the shell has no panel for — and draw an empty body.
 * When this returns null the module has no workspace-hosted screen at all, and
 * the caller should open the module's first page on its own route instead.
 */
export function firstWorkspaceTab(tabs: MfinWorkspaceTab[]): MfinWorkspaceTab | null {
  return tabs.find((tab) => tab.view !== null) ?? null
}

/**
 * The first module the user may enter, for `/mfin` itself.
 *
 * Money In when they hold anything in it, otherwise Money Out, otherwise null —
 * the order the modules are registered in, which is the order the sidebar shows.
 */
export function firstAuthorizedModule(
  grantedApplications: GrantedApplication[],
  hasRead: (interfaceCode: string) => boolean,
): MfinModuleConfig | null {
  for (const config of Object.values(MFIN_MODULES)) {
    if (tabsForModule(config.moduleCode, grantedApplications, hasRead).length > 0) return config
  }
  return null
}

/** The module that owns an interface code, so a screen route can find its workspace. */
export function moduleForInterface(interfaceCode: string): MfinModuleConfig | null {
  // Canonical first, so MFIN_MI_* and the legacy MI_* both land correctly.
  const canonical = canonicalInterfaceCode(interfaceCode)
  if (canonical.startsWith('MFIN_MI_')) return MFIN_MODULES.MIN00001
  if (canonical.startsWith('MFIN_MO_')) return MFIN_MODULES.MOUT00001
  return null
}
