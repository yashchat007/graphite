import type { SyncDocument } from '../shared/sync-types.js'
import { documentFromClient } from '../shared/sync-merge.js'
import { loadRemoteState } from './redis.js'
import {
  attachSharedTodayNote,
  getSharedTodayNoteForUser,
  userDocWithoutTodayNote,
} from './shared-today-note.js'

/** Per-user blob only (today note fields in Redis are legacy; not returned as-is). */
export async function loadUserStoredDocument(userId: string): Promise<SyncDocument> {
  const raw = await loadRemoteState(userId)
  return documentFromClient(raw as Partial<SyncDocument> | null | undefined)
}

export async function loadUserRemoteState(userId: string): Promise<SyncDocument> {
  const userDoc = await loadUserStoredDocument(userId)
  const shared = await getSharedTodayNoteForUser(userId, userDoc)
  return attachSharedTodayNote(userDocWithoutTodayNote(userDoc), shared)
}