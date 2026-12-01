import { isSyncPushEnabled } from './sync-push-gate'

const PUSH_DEBOUNCE_MS = 700

let pushTimer: ReturnType<typeof setTimeout> | null = null
let pushInFlight = false
let pendingPush = false
let tokenRetryTimer: ReturnType<typeof setTimeout> | null = null

export type GetTokenRef = { current: (() => Promise<string | null>) | null }

type PushRunner = (getTokenRef: GetTokenRef) => Promise<void>
type PullRunner = (getTokenRef: GetTokenRef) => void

let pushRunner: PushRunner | null = null
let pullRunner: PullRunner | null = null

export function registerSyncPushRunner(runner: PushRunner) {
  pushRunner = runner
}

export function registerSyncPullRunner(runner: PullRunner) {
  pullRunner = runner
}

export function cancelPendingSyncPush() {
  pendingPush = false
  if (pushTimer) {
    clearTimeout(pushTimer)
    pushTimer = null
  }
}

export function retrySyncSoon(getTokenRef: GetTokenRef) {
  if (tokenRetryTimer) clearTimeout(tokenRetryTimer)
  tokenRetryTimer = setTimeout(() => {
    if (pushRunner) void pushRunner(getTokenRef)
    pullRunner?.(getTokenRef)
  }, 600)
}

export function scheduleSyncPush(getTokenRef: GetTokenRef) {
  if (!isSyncPushEnabled()) return
  if (!pushRunner) return
  pendingPush = true
  if (pushTimer) clearTimeout(pushTimer)
  pushTimer = setTimeout(() => {
    void runSyncPush(getTokenRef)
  }, PUSH_DEBOUNCE_MS)
}

export async function runSyncPush(getTokenRef: GetTokenRef): Promise<void> {
  if (!pushRunner) return
  if (!isSyncPushEnabled()) {
    pendingPush = false
    return
  }
  if (pushInFlight) {
    pendingPush = true
    return
  }
  pushInFlight = true
  pendingPush = false
  try {
    await pushRunner(getTokenRef)
  } finally {
    pushInFlight = false
    if (pendingPush && isSyncPushEnabled()) scheduleSyncPush(getTokenRef)
  }
}