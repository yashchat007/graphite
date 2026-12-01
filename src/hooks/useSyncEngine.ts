import { useClerk } from '@clerk/react'
import { useEffect, useRef } from 'react'
import { isClerkClientSignedIn } from '../lib/clerk-auth-state'
import { createDemoSeedTasks, previewAuth, shouldSeedDemoTasks } from '../lib/sync-bootstrap'
import {
  applyPullSyncDocument,
  applySyncDocument,
  fetchSync,
  getLocalSyncDocument,
  pushSync,
} from '../lib/sync-client'
import {
  attachSyncStoreSubscription,
  isSyncStoreSubscribed,
  resetSyncStoreSubscription,
} from '../lib/sync-engine-lifecycle'
import { setSyncPushEnabled } from '../lib/sync-push-gate'
import {
  registerSyncPullRunner,
  registerSyncPushRunner,
  retrySyncSoon,
  scheduleSyncPush,
} from '../lib/sync-push-scheduler'
import { finishGraphiteHydration } from '../lib/finish-graphite-hydration'
import { documentFromClient } from '../../shared/sync-merge'
import { useGraphiteStore } from '../store/useGraphiteStore'
import { useSyncStore } from '../store/useSyncStore'
const PULL_INTERVAL_MS = 15_000

type GetTokenRef = { current: (() => Promise<string | null>) | null }

function completeInitialPull(
  result: Awaited<ReturnType<typeof fetchSync>>,
  opts: { postPull?: boolean },
) {
  if (!opts.postPull) return
  if (result.missingToken || result.status === 401 || result.status === 429 || result.status >= 500) {
    return
  }
  if (!result.document && (result.localOnly || result.status === 503)) {
    applyPullSyncDocument(documentFromClient(null))
  }
  finishGraphiteHydration()
}

function applySyncResponse(
  result: Awaited<ReturnType<typeof fetchSync>>,
  opts: { pulling: boolean; postPull?: boolean },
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
    if (opts.postPull) setSyncPushEnabled(true)
    completeInitialPull(result, opts)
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
    if (opts.postPull) setSyncPushEnabled(true)
    completeInitialPull(result, opts)
    return
  }

  if (result.document) {
    if (opts.postPull) {
      applyPullSyncDocument(result.document)
    } else {
      applySyncDocument(result.document)
    }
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
  if (opts.postPull) setSyncPushEnabled(true)
  completeInitialPull(result, opts)
}

async function flushSyncPush(getTokenRef: GetTokenRef) {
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
  }
}

async function pullRemoteState(
  getToken: () => Promise<string | null>,
  getTokenRef: GetTokenRef,
  postPull = false,
) {
  const { setSyncStatus } = useSyncStore.getState()

  if (!navigator.onLine) {
    setSyncStatus('offline')
    return
  }

  setSyncStatus('syncing')
  try {
    const result = await fetchSync(getToken)
    applySyncResponse(result, { pulling: true, postPull }, getTokenRef)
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
  const persistBootstrapped = useGraphiteStore((s) => s.persistBootstrapped)
  const getTokenRef = useRef<(() => Promise<string | null>) | null>(null)
  const activeUserIdRef = useRef<string | null>(null)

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

  const userId = clerk.user?.id ?? null

  useEffect(() => {
    registerSyncPushRunner((ref) => flushSyncPush(ref))
    registerSyncPullRunner((ref) => {
      void pullRemoteState(() => ref.current?.() ?? Promise.resolve(null), ref, false)
    })
  }, [])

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
    if (userId !== activeUserIdRef.current) {
      activeUserIdRef.current = userId
      setSyncPushEnabled(false)
      resetSyncStoreSubscription()
    }
  }, [userId])

  useEffect(() => {
    if (!signedIn || !persistBootstrapped || !userId) return

    useSyncStore.getState().setSyncStatus('syncing')
    const postPull = true
    const pull = () =>
      void pullRemoteState(
        () => getTokenRef.current?.() ?? Promise.resolve(null),
        getTokenRef,
        postPull,
      )

    pull()

    const onVis = () => {
      if (document.visibilityState === 'visible') {
        void pullRemoteState(
          () => getTokenRef.current?.() ?? Promise.resolve(null),
          getTokenRef,
          false,
        )
      }
    }
    const onOnline = () => {
      void pullRemoteState(
        () => getTokenRef.current?.() ?? Promise.resolve(null),
        getTokenRef,
        false,
      )
      scheduleSyncPush(getTokenRef)
    }
    const onOffline = () => useSyncStore.getState().setSyncStatus('offline')

    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)

    const interval = window.setInterval(
      () =>
        void pullRemoteState(
          () => getTokenRef.current?.() ?? Promise.resolve(null),
          getTokenRef,
          false,
        ),
      PULL_INTERVAL_MS,
    )

    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      clearInterval(interval)
    }
  }, [signedIn, persistBootstrapped, userId])

  useEffect(() => {
    if (!signedIn || !persistBootstrapped || !userId || isSyncStoreSubscribed()) return
    const unsub = useGraphiteStore.subscribe((state, prev) => {
      const syncFieldsChanged =
        state.tasks !== prev.tasks ||
        state.lists !== prev.lists ||
        state.todayNote !== prev.todayNote ||
        state.todayNoteCustomized !== prev.todayNoteCustomized ||
        state.tombstones !== prev.tombstones
      if (syncFieldsChanged) scheduleSyncPush(getTokenRef)
    })
    attachSyncStoreSubscription(unsub)
    return unsub
  }, [signedIn, persistBootstrapped, userId])
}