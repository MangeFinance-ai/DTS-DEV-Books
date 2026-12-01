import type { FinanceSnapshot } from '../vendor/services/finance/snapshot'

/**
 * The four states a finance read can be in, as ONE value.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ THE STATE THAT WAS MISSING WAS `not-connected`, AND ITS ABSENCE WAS A LIE.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * `MfinDataGateway` — the thirty screens built in Phases B–I — has carried a
 * `notConnected` flag since the day it was written, so those screens can say
 * "not connected to a data source yet" instead of the subtly different and
 * currently untrue "there are none".
 *
 * `MfinFinanceGateway` — the ported workspace, its four tabs and the Dashboard —
 * never had one. It could tell "loading" from "loaded" from "failed", carefully,
 * with a comment explaining each. It could not tell **a successful read that
 * returned nothing** from **no backend at all**. So an unconnected tenant was
 * told, in words:
 *
 *     "No invoices yet — nothing has been recorded for your organization
 *      in this period."
 *     "No payments recorded."
 *     "No unidentified receipts — every credit received has been matched
 *      to a customer."
 *
 * Each of those is a claim that a database was read and found empty. None of
 * them was true, and the last one is a reconciliation statement about money.
 *
 * ── Why a union and not a fifth boolean ──────────────────────────────────────
 *
 * `financeLoading`, `financeLoaded`, `financeError` and `financeRefreshing`
 * already exist and each earns its place — `filter-state.tsx` documents the
 * specific defect behind every one. Adding `financeNotConnected` beside them
 * would make five flags with unstated precedence, and a screen that checked
 * them in the wrong order would show "not connected" over a real failure.
 *
 * This collapses the question a screen actually asks — *what do I render?* — to
 * one value with the precedence decided once, here. The booleans stay for what
 * they individually mean; nothing that reads them changes.
 */
export type FinanceStatus = 'loading' | 'ready' | 'not-connected' | 'error'

export interface FinanceStatusInput {
  snapshot: FinanceSnapshot | null
  /** A read is in flight AND nothing usable is on screen yet. */
  loading: boolean
  error: string | null
}

/**
 * The single derivation. Order is the whole content of this function.
 *
 *   1. `error` wins over everything. A failed read is not an empty one, and it
 *      is not an unconnected one either — we asked, and something broke.
 *   2. No snapshot yet and a read in flight is `loading`. Note this is also the
 *      first paint, which is where "$0.00" used to appear.
 *   3. No snapshot, no error, nothing in flight — nothing has been asked for.
 *      Treated as `loading` rather than `ready`: "ready with no data" is a claim
 *      about the tenant and we have not earned it.
 *   4. A snapshot that says `notConnected` is `not-connected` **even when it
 *      carries rows**. The in-memory gateway holds records a user created this
 *      session; they are real to them and must still render. What `not-connected`
 *      changes is the EMPTY state, exactly as `MfinPage.notConnected` does on the
 *      other gateway — one discipline, two gateways.
 *   5. Otherwise `ready`, and a zero-row `ready` is an honest empty tenant.
 *
 * ⚠️ A refresh in flight over an existing snapshot is NOT `loading`. The
 *    previous rows stay on screen deliberately — blanking them would flash every
 *    list to "no rows", which is the worse lie — and `financeRefreshing` is the
 *    flag that says they are one round trip old.
 */
export function financeStatusOf({ snapshot, loading, error }: FinanceStatusInput): FinanceStatus {
  if (error) return 'error'
  if (!snapshot) return loading ? 'loading' : 'loading'
  return snapshot.notConnected ? 'not-connected' : 'ready'
}

/**
 * What an unconnected finance screen says.
 *
 * One sentence, defined once, so the workspace, the payment tabs and the
 * Dashboard cannot drift into three different phrasings of the same fact.
 */
export const FINANCE_NOT_CONNECTED_TITLE = 'Finance data is not connected yet.'

/** The second line. Says why there is nothing, without claiming there is nothing. */
export const FINANCE_NOT_CONNECTED_HINT =
  'No finance data source is wired up, so records cannot be listed. This is not a statement that your organization has none.'
