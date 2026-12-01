let syncSubscribed = false
let syncUnsub: (() => void) | null = null

export function isSyncStoreSubscribed(): boolean {
  return syncSubscribed
}

export function attachSyncStoreSubscription(unsub: () => void) {
  syncSubscribed = true
  syncUnsub = unsub
}

export function resetSyncStoreSubscription() {
  syncSubscribed = false
  syncUnsub?.()
  syncUnsub = null
}