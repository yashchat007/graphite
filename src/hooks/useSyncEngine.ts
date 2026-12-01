import { useClerk } from '@clerk/react'
import { useEffect, useRef } from 'react'
import { isClerkClientSignedIn } from '../lib/clerk-auth-state'
import { createDemoSeedTasks, shouldSeedDemoTasks } from '../lib/sync-bootstrap'
import { applySyncDocument, fetchSync, getLocalSyncDocument, pushSync } from '../lib/sync-client'
import { useGraphiteStore } from '../store/useGraphiteStore'
import { useSyncStore } from '../store/useSyncStore'

const PUSH_DEBOUNCE_MS = 700
const PULL_INTERVAL_MS = 15_000

const previewAuth = import.meta.env.VITE_GRAPHITE_PREVIEW_AUTH === '1'

let pushTimer: ReturnType<typeof setTimeout> | null = null
let pushInFlight = false
let pendingPush = false
let tokenRetryTimer: ReturnType<typeof setTimeout> | null = null

type GetTokenRef = { current: (() => Promise<string | null>) | null }

function retrySyncSoon(getTokenRef: GetTokenRef) {
  if (tokenRetryTimer) clearTimeout(tokenRetryTimer)
  tokenRetryTimer = setTimeout(() => {
    void flushSyncPush(getTokenRef)
    void pullRemoteState(() => getTokenRef.current?.() ?? Promise.resolve(null), getTokenRef)
  }, 600)
}

function applySyncResponse(
  result: Awaited<ReturnType<typeof fetchSync>>,
  opts: { pulling: boolean },
  getTokenRef: GetTokenRef,
) {
  const { setSyncStatus, setLastSyncedAt, setSyncError } = useSyncStore.getState()

  if (result.missingToken) {
    setSyncStatus('syncing')
    setSyncError(null)
    retrySyncSoon(getTokenRef)
    return
  }

  if (result.status === 401) {
    setSyncStatus('offline')
    setSyncError('Session expired. Sign in again.')
    return
  }

  if (result.status === 429) {
    setSyncStatus('syncing')
    setSyncError('Sync rate limit reached. Retrying…')
    retrySyncSoon(getTokenRef)
    return
  }

  if (result.status === 503 && result.localOnly) {
    setSyncStatus('local-only')
    setSyncError('Sync server is not fully configured.')
    setLastSyncedAt(new Date().toISOString())
    return
  }

  if (result.status >= 500) {
    setSyncStatus('offline')
    setSyncError('Sync server error. Will retry automatically.')
    retrySyncSoon(getTokenRef)
    return
  }

  if (result.localOnly) {
    setSyncStatus('local-only')
    setLastSyncedAt(new Date().toISOString())
    setSyncError(null)
    return
  }

  if (result.document) {
    applySyncDocument(result.document)
    if (opts.pulling) {
      const local = useGraphiteStore.getState()
      if (
        shouldSeedDemoTasks(result.document.tasks.length, {
          seeded: local.seeded,
          tasksLength: useGraphiteStore.getState().tasks.length,
        })
      ) {
        useGraphiteStore.setState({ tasks: createDemoSeedTasks(), seeded: true })
      }
    }
  }

  setSyncStatus('synced')
  setLastSyncedAt(new Date().toISOString())
  setSyncError(null)
}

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
  const { setSyncStatus, setSyncError } = useSyncStore.getState()

  if (!getToken) {
    setSyncStatus('syncing')
    retrySyncSoon(getTokenRef)
    return
  }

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
    applySyncResponse(result, { pulling: false }, getTokenRef)
  } catch {
    setSyncStatus('offline')
    setSyncError('Could not reach sync server. Will retry automatically.')
    retrySyncSoon(getTokenRef)
  } finally {
    pushInFlight = false
    if (pendingPush) scheduleSyncPush(getTokenRef)
  }
}

async function pullRemoteState(
  getToken: () => Promise<string | null>,
  getTokenRef: GetTokenRef,
) {
  const { setSyncStatus } = useSyncStore.getState()

  if (!navigator.onLine) {
    setSyncStatus('offline')
    return
  }

  setSyncStatus('syncing')
  try {
    const result = await fetchSync(getToken)
    applySyncResponse(result, { pulling: true }, getTokenRef)
  } catch {
    const { setSyncStatus, setSyncError } = useSyncStore.getState()
    setSyncStatus('offline')
    setSyncError('Could not reach sync server. Will retry automatically.')
    retrySyncSoon(getTokenRef)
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
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const token = await session.getToken()
          if (token) return token
        } catch {
          // retry below
        }
        await new Promise((r) => setTimeout(r, 80 * (attempt + 1)))
      }
      return null
    }
  }, [session])

  useEffect(() => {
    if (!signedIn || !hydrated) return

    useSyncStore.getState().setSyncStatus('syncing')
    const pull = () =>
      void pullRemoteState(() => getTokenRef.current?.() ?? Promise.resolve(null), getTokenRef)

    pull()

    const onVis = () => {
      if (document.visibilityState === 'visible') pull()
    }
    const onOnline = () => {
      pull()
      scheduleSyncPush(getTokenRef)
    }
    const onOffline = () => useSyncStore.getState().setSyncStatus('offline')

    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)

    const interval = window.setInterval(
      () =>
        void pullRemoteState(() => getTokenRef.current?.() ?? Promise.resolve(null), getTokenRef),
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