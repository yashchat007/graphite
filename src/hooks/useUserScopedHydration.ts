import { useClerk } from '@clerk/react'
import { useEffect, useRef } from 'react'
import { resetSyncableGraphiteState } from '../lib/graphite-store-reset'
import { nowIso } from '../lib/sync-document'
import { setActivePersistUserId } from '../lib/persist-user'
import { previewAuth } from '../lib/sync-bootstrap'
import { setSyncPushEnabled } from '../lib/sync-push-gate'
import { useGraphiteStore } from '../store/useGraphiteStore'
import { resetSyncStoreSubscription } from '../lib/sync-engine-lifecycle'
import { cancelPendingSyncPush } from '../lib/sync-push-scheduler'

function finishGraphiteHydration(setHydrated: (v: boolean) => void) {
  const state = useGraphiteStore.getState()
  const ts = nowIso()
  const tasks = state.tasks ?? []
  const lists = state.lists ?? []
  useGraphiteStore.setState({
    tasks: tasks.map((t) => ({
      ...t,
      updatedAt: t.updatedAt ?? t.createdAt ?? ts,
    })),
    lists: lists.map((l) => ({
      ...l,
      updatedAt: l.updatedAt ?? ts,
    })),
    todayNoteUpdatedAt: state.todayNoteUpdatedAt ?? ts,
    tombstones: state.tombstones ?? [],
  })
  setHydrated(true)
}

/** Per-Clerk-user localStorage + in-memory reset before remote pull. */
export function useUserScopedHydration() {
  const clerk = useClerk()
  const userId = clerk.user?.id ?? null
  const lastUserId = useRef<string | null>(null)
  const bootstrapGen = useRef(0)

  useEffect(() => {
    if (previewAuth) return

    if (!clerk.loaded) return

    const { setHydrated } = useGraphiteStore.getState()

    if (!userId) {
      if (lastUserId.current !== null) {
        cancelPendingSyncPush()
        resetSyncStoreSubscription()
        setSyncPushEnabled(false)
        resetSyncableGraphiteState()
        setActivePersistUserId(null)
        lastUserId.current = null
      }
      return
    }

    if (lastUserId.current === userId) return

    const gen = ++bootstrapGen.current
    lastUserId.current = userId

    void (async () => {
      setHydrated(false)
      cancelPendingSyncPush()
      resetSyncStoreSubscription()
      setSyncPushEnabled(false)
      resetSyncableGraphiteState()
      setActivePersistUserId(userId)

      await useGraphiteStore.persist.rehydrate()
      if (gen !== bootstrapGen.current) return

      finishGraphiteHydration(setHydrated)
    })()
  }, [userId, clerk.loaded])
}

export function UserScopedHydrationRunner() {
  useUserScopedHydration()
  return null
}