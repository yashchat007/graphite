import type { SyncDocument } from '../shared/sync-types.js'
import { documentFromClient } from '../shared/sync-merge.js'
import { loadRemoteState } from './redis.js'

export async function loadUserRemoteState(userId: string): Promise<SyncDocument> {
  const raw = await loadRemoteState(userId)
  return documentFromClient(raw as Partial<SyncDocument> | null | undefined)
}