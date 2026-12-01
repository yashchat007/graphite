let syncPushEnabled = false

export function setSyncPushEnabled(enabled: boolean) {
  syncPushEnabled = enabled
}

export function isSyncPushEnabled(): boolean {
  return syncPushEnabled
}