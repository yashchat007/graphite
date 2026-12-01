import { mergeDocuments } from '../../shared/sync-merge'
import type { SyncDocument } from '../../shared/sync-types'
import { buildSyncDocument } from './sync-document'
import { useGraphiteStore } from '../store/useGraphiteStore'
import { syncToList, syncToTask } from './sync-document'

const SYNC_URL = '/api/sync'

export type GetSyncToken = () => Promise<string | null>

async function authHeaders(getToken: GetSyncToken): Promise<HeadersInit> {
  const token = await getToken()
  if (!token) throw new Error('Not signed in')
  return { Authorization: `Bearer ${token}` }
}

export async function fetchSync(getToken: GetSyncToken): Promise<{
  localOnly: boolean
  document: SyncDocument | null
  status: number
}> {
  const headers = await authHeaders(getToken)
  const res = await fetch(SYNC_URL, { method: 'GET', headers })
  const data = (await res.json().catch(() => ({}))) as {
    localOnly?: boolean
    document?: SyncDocument | null
    error?: string
  }
  return {
    localOnly: Boolean(data.localOnly),
    document: data.document ?? null,
    status: res.status,
  }
}

export async function pushSync(
  getToken: GetSyncToken,
  document: SyncDocument,
): Promise<{
  localOnly: boolean
  document: SyncDocument | null
  status: number
}> {
  const headers = {
    ...(await authHeaders(getToken)),
    'Content-Type': 'application/json',
  }
  const res = await fetch(SYNC_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({ document }),
  })
  const data = (await res.json().catch(() => ({}))) as {
    localOnly?: boolean
    document?: SyncDocument | null
    error?: string
  }
  return {
    localOnly: Boolean(data.localOnly),
    document: data.document ?? null,
    status: res.status,
  }
}

export function applySyncDocument(doc: SyncDocument) {
  const state = useGraphiteStore.getState()
  const epoch = new Date(0).toISOString()
  const local = buildSyncDocument({
    tasks: state.tasks,
    lists: state.lists,
    todayNote: '',
    todayNoteUpdatedAt: epoch,
    tombstones: state.tombstones,
  })
  const remoteUser = {
    ...doc,
    todayNote: '',
    todayNoteUpdatedAt: epoch,
  }
  const merged = mergeDocuments(local, remoteUser)
  useGraphiteStore.setState({
    tasks: merged.tasks.map(syncToTask),
    lists: merged.lists.map(syncToList),
    todayNote: doc.todayNote,
    todayNoteUpdatedAt: doc.todayNoteUpdatedAt,
    tombstones: merged.tombstones,
    seeded: true,
  })
}

export function getLocalSyncDocument(): SyncDocument {
  const state = useGraphiteStore.getState()
  return buildSyncDocument({
    tasks: state.tasks,
    lists: state.lists,
    todayNote: state.todayNote,
    todayNoteUpdatedAt: state.todayNoteUpdatedAt,
    tombstones: state.tombstones,
  })
}