import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../auth/context/AuthContext'
import { NO_CAPABILITIES, probeMfinCapabilities, type MfinCapabilities } from './mfin-capabilities'

/**
 * One probe per session, per user and active organization. The cache is keyed that way and everything
 * under another key is dropped, so a switch of organization or a sign-out never shows one tenant's
 * answer to another. A failed probe is not cached.
 *
 * ⚠️ While the probe runs the answer is "absent", so nothing optional is sent before it is known. Three flags say where it is:
 *      · `ready`   false for at most PROBE_WAIT_MS: a screen that only READS keeps Save disabled until then, and after it proceeds treating the
 *                  optional pieces as absent (a late answer still updates the hook);
 *      · `pending` true until the probe has ANSWERED (or has failed), however long that takes (up to PROBE_TIMEOUT_MS);
 *      · `failed`  true when the probe could not be answered (twice: one automatic retry after PROBE_RETRY_MS) or timed out. `recheck()` asks again.
 *    A screen whose BEHAVIOUR depends on the answer must not guess: the Invoice Builder's Save is off while `pending` or `failed`, because
 *    guessing "absent" there saves an invoice that posts to the ledger at once instead of one that stays editable until its first payment.
 */
export const PROBE_WAIT_MS = 2000
export const PROBE_TIMEOUT_MS = 10_000
export const PROBE_RETRY_MS = 300
const cache = new Map<string, Promise<MfinCapabilities>>()

export function clearMfinCapabilitiesCache(): void { cache.clear() }

/** One probe, abandoned (as failed) when it has not answered by `ms`. */
function askOnce(ms: number): Promise<MfinCapabilities> {
  return new Promise<MfinCapabilities>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('The capability probe did not answer in time')), ms)
    probeMfinCapabilities().then((v) => { clearTimeout(timer); resolve(v) }, (e) => { clearTimeout(timer); reject(e) })
  })
}

/** The probe, with ONE automatic retry: a network blip at page load should not look like a database without the feature. */
function ask(): Promise<MfinCapabilities> {
  return askOnce(PROBE_TIMEOUT_MS).catch(() => new Promise<MfinCapabilities>((resolve, reject) => {
    setTimeout(() => { askOnce(PROBE_TIMEOUT_MS).then(resolve, reject) }, PROBE_RETRY_MS)
  }))
}

export type MfinCapabilityState = MfinCapabilities & {
  ready: boolean
  /** True until the probe has answered or failed. */
  pending: boolean
  /** True when the probe could not be answered; the pieces then read as absent. */
  failed: boolean
  /** Forget a failed answer and ask again. */
  recheck: () => void
}

export function useMfinCapabilities(): MfinCapabilityState {
  const { identity, activeOrganizationId } = useAuth() as {
    identity?: { auth_user_id?: string } | null; activeOrganizationId?: number | null
  }
  const userId = identity?.auth_user_id ?? null
  const key = userId ? `${userId}:${activeOrganizationId ?? ''}` : null
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<{ key: string | null; caps: MfinCapabilities; ready: boolean; answered: boolean; failed: boolean }>({
    key, caps: NO_CAPABILITIES, ready: key === null, answered: key === null, failed: false,
  })

  useEffect(() => {
    for (const k of [...cache.keys()]) if (k !== key) cache.delete(k)
    if (!key) { setState({ key, caps: NO_CAPABILITIES, ready: true, answered: true, failed: false }); return }
    let live = true
    const timer = setTimeout(() => { if (live) setState((cur) => (cur.key === key ? { ...cur, ready: true } : cur)) }, PROBE_WAIT_MS)
    let p = cache.get(key)
    if (!p) {
      p = ask()
      cache.set(key, p)
      p.catch(() => { if (cache.get(key) === p) cache.delete(key) })
    }
    p.then((caps) => { if (live) setState({ key, caps, ready: true, answered: true, failed: false }) })
      .catch(() => { if (live) setState({ key, caps: NO_CAPABILITIES, ready: true, answered: false, failed: true }) })
    return () => { live = false; clearTimeout(timer) }
  }, [key, attempt])

  const recheck = useCallback(() => {
    if (key) cache.delete(key)
    setState({ key, caps: NO_CAPABILITIES, ready: false, answered: false, failed: false })
    setAttempt((n) => n + 1)
  }, [key])

  // A stale answer for a previous key is never returned.
  return state.key === key
    ? { ...state.caps, ready: state.ready, pending: !state.answered && !state.failed, failed: state.failed, recheck }
    : { ...NO_CAPABILITIES, ready: false, pending: true, failed: false, recheck }
}
