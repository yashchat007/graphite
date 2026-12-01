import { mergeDocuments } from '../../shared/sync-merge'
import type { SyncDocument } from '../../shared/sync-types'
import {
  DEFAULT_TODAY_NOTE,
  effectiveTodayNote,
  inferTodayNoteCustomized,
} from '../../shared/today-note'
import { stripDemoSeedSyncDocument, stripDemoSeedTasks } from './demo-seed'
import { buildSyncDocument, nowIso } from './sync-document'
import { useGraphiteStore } from '../store/useGraphiteStore'
import { syncToList, syncToTask } from './sync-document'

const SYNC_URL = '/api/sync'

export type GetSyncToken = () => Promise<string | null>

export type SyncRequestResult = {
  localOnly: boolean
  document: SyncDocument | null
  status: number
  missingToken?: boolean
}

async function authHeaders(getToken: GetSyncToken): Promise<HeadersInit | null> {
  const token = await getToken()
  if (!token) return null
  return { Authorization: `Bearer ${token}` }
}

export async function fetchSync(getToken: GetSyncToken): Promise<SyncRequestResult> {
  const headers = await authHeaders(getToken)
  if (!headers) return { localOnly: false, document: null, status: 0, missingToken: true }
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
): Promise<SyncRequestResult> {
  const auth = await authHeaders(getToken)
  if (!auth) return { localOnly: false, document: null, status: 0, missingToken: true }
  const headers = {
    ...auth,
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

function emptyClientDocument(): SyncDocument {
  return buildSyncDocument({
    tasks: [],
    lists: [],
    todayNote: DEFAULT_TODAY_NOTE,
    todayNoteUpdatedAt: nowIso(),
    todayNoteCustomized: false,
    tombstones: [],
  })
}

/** Apply remote after account switch or first GET — never merges prior user's in-memory doc. */
export function applyPullSyncDocument(doc: SyncDocument) {
  applySyncDocument(doc, { localBase: emptyClientDocument() })
}

export function applySyncDocument(
  doc: SyncDocument,
  opts?: { localBase?: SyncDocument },
) {
  const state = useGraphiteStore.getState()
  const remote = stripDemoSeedSyncDocument(doc)
  const local =
    opts?.localBase ??
    buildSyncDocument({
      tasks: stripDemoSeedTasks(state.tasks),
      lists: state.lists,
      todayNote: state.todayNote,
      todayNoteUpdatedAt: state.todayNoteUpdatedAt,
      todayNoteCustomized: state.todayNoteCustomized,
      tombstones: state.tombstones,
    })
  const merged = stripDemoSeedSyncDocument(mergeDocuments(local, remote))
  const noteFields = {
    todayNote: merged.todayNote,
    todayNoteUpdatedAt: merged.todayNoteUpdatedAt,
    todayNoteCustomized: merged.todayNoteCustomized,
  }
  useGraphiteStore.setState({
    tasks: merged.tasks.map(syncToTask),
    lists: merged.lists.map(syncToList),
    todayNote: effectiveTodayNote(noteFields),
    todayNoteCustomized: inferTodayNoteCustomized(noteFields),
    todayNoteUpdatedAt: merged.todayNoteUpdatedAt,
    tombstones: merged.tombstones,
    seeded: true,
  })
}

export function getLocalSyncDocument(): SyncDocument {
  const state = useGraphiteStore.getState()
  const customized = state.todayNoteCustomized
  return buildSyncDocument({
    tasks: stripDemoSeedTasks(state.tasks),
    lists: state.lists,
    todayNote: customized ? state.todayNote : '',
    todayNoteUpdatedAt: state.todayNoteUpdatedAt,
    todayNoteCustomized: customized,
    tombstones: state.tombstones,
  })
}