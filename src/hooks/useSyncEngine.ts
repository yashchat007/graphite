import { useClerk } from '@clerk/react'
import { useEffect, useRef } from 'react'
import { isClerkClientSignedIn } from '../lib/clerk-auth-state'
import { applySyncDocument, fetchSync, getLocalSyncDocument, pushSync } from '../lib/sync-client'
import { useGraphiteStore } from '../store/useGraphiteStore'
import { useSyncStore } from '../store/useSyncStore'

const PUSH_DEBOUNCE_MS = 700
const PULL_INTERVAL_MS = 15_000

const previewAuth = import.meta.env.VITE_GRAPHITE_PREVIEW_AUTH === '1'

let pushTimer: ReturnType<typeof setTimeout> | null = null
let pushInFlight = false
let pendingPush = false

type GetTokenRef = { current: (() => Promise<string | null>) | null }

export function scheduleSyncPush(getToken: GetTokenRef) {
  pendingPush = true
  if (pushTimer) clearTimeout(pushTimer)
  pushTimer = setTimeout(() => {
    void flushSyncPush(getToken)
  }, PUSH_DEBOUNCE_MS)
}

async function flushSyncPush(getTokenRef: GetTokenRef) {
  if (pushInFlight) {
    pendingPush = true
    return
  }
  const getToken = getTokenRef.current
  if (!getToken) return

  const { setSyncStatus, setLastSyncedAt, setSyncError } = useSyncStore.getState()

  if (!navigator.onLine) {
    setSyncStatus('offline')
    return
  }

  pushInFlight = true
  pendingPush = false
  setSyncStatus('syncing')
  setSyncError(null)

  try {
    const doc = getLocalSyncDocument()
    const result = await pushSync(getToken, doc)
    if (result.status === 401) {
      setSyncStatus('offline')
      setSyncError('Session expired. Sign in again.')
      return
    }
    if (result.status === 429) {
      setSyncStatus('offline')
      setSyncError('Sync rate limit reached. Will retry shortly.')
      return
    }
    if (result.localOnly) {
      setSyncStatus('local-only')
      setLastSyncedAt(new Date().toISOString())
      return
    }
    if (result.document) applySyncDocument(result.document)
    setSyncStatus('synced')
    setLastSyncedAt(new Date().toISOString())
  } catch {
    setSyncStatus('offline')
    setSyncError('Could not reach sync server. Will retry automatically.')
  } finally {
    pushInFlight = false
    if (pendingPush) scheduleSyncPush(getTokenRef)
  }
}

async function pullRemoteState(getToken: () => Promise<string | null>) {
  const { setSyncStatus, setLastSyncedAt, setSyncError } = useSyncStore.getState()

  if (!navigator.onLine) {
    setSyncStatus('offline')
    return
  }

  setSyncStatus('syncing')
  try {
    const result = await fetchSync(getToken)
    if (result.status === 401) {
      setSyncStatus('offline')
      setSyncError('Session expired. Sign in again.')
      return
    }
    if (result.status === 429) {
      setSyncStatus('offline')
      setSyncError('Sync rate limit reached. Will retry shortly.')
      return
    }
    if (result.localOnly) {
      setSyncStatus('local-only')
      setLastSyncedAt(new Date().toISOString())
      return
    }
    if (result.document) {
      const remote = result.document
      const hasRemoteData =
        remote.tasks.length > 0 || remote.lists.length > 0 || remote.todayNote.length > 0
      const local = useGraphiteStore.getState()
      const hasLocal = local.tasks.length > 0
      if (hasRemoteData || !hasLocal) applySyncDocument(remote)
    }
    setSyncStatus('synced')
    setLastSyncedAt(new Date().toISOString())
    setSyncError(null)
  } catch {
    setSyncStatus('offline')
  }
}

export function SyncEngineRunner() {
  useSyncEngine()
  return null
}

export function useSyncEngine() {
  const clerk = useClerk()
  const session = clerk.session
  const hydrated = useGraphiteStore((s) => s.hydrated)
  const getTokenRef = useRef<(() => Promise<string | null>) | null>(null)
  const subscribed = useRef(false)

  const signedIn =
    !previewAuth &&
    clerk.loaded &&
    clerk.status !== 'error' &&
    isClerkClientSignedIn({
      hasUser: Boolean(clerk.user),
      hasSession: Boolean(session),
      sessionStatus: session?.status,
      currentTaskKey: session?.currentTask?.key,
    })

  useEffect(() => {
    getTokenRef.current = async () => {
      if (!session) return null
      try {
        return await session.getToken()
      } catch {
        return null
      }
    }
  }, [session])

  useEffect(() => {
    if (!signedIn || !hydrated) return

    void pullRemoteState(() => getTokenRef.current?.() ?? Promise.resolve(null))

    const onVis = () => {
      if (document.visibilityState === 'visible') {
        void pullRemoteState(() => getTokenRef.current?.() ?? Promise.resolve(null))
      }
    }
    const onOnline = () => {
      void pullRemoteState(() => getTokenRef.current?.() ?? Promise.resolve(null))
      scheduleSyncPush(getTokenRef)
    }
    const onOffline = () => useSyncStore.getState().setSyncStatus('offline')

    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)

    const interval = window.setInterval(
      () => void pullRemoteState(() => getTokenRef.current?.() ?? Promise.resolve(null)),
      PULL_INTERVAL_MS,
    )

    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      clearInterval(interval)
    }
  }, [signedIn, hydrated])

  useEffect(() => {
    if (!signedIn || !hydrated || subscribed.current) return
    subscribed.current = true
    return useGraphiteStore.subscribe((state, prev) => {
      const syncFieldsChanged =
        state.tasks !== prev.tasks ||
        state.lists !== prev.lists ||
        state.todayNote !== prev.todayNote ||
        state.todayNoteCustomized !== prev.todayNoteCustomized ||
        state.tombstones !== prev.tombstones
      if (syncFieldsChanged) scheduleSyncPush(getTokenRef)
    })
  }, [signedIn, hydrated])
}