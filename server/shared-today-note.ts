import {
  SHARED_TODAY_NOTE_REDIS_KEY,
  bootstrapTodayNoteFromUserDoc,
  emptySharedTodayNote,
  parseSharedTodayNote,
  resolveTodayNoteConflict,
  type SharedTodayNoteRecord,
} from '../shared/shared-today-note.js'
import type { SyncDocument } from '../shared/sync-types.js'
import { getRedis } from './redis.js'

export { SHARED_TODAY_NOTE_REDIS_KEY }

async function readSharedTodayNote(): Promise<SharedTodayNoteRecord | null> {
  const redis = getRedis()
  if (!redis) return null
  const raw = await redis.get(SHARED_TODAY_NOTE_REDIS_KEY)
  return parseSharedTodayNote(raw)
}

/** SETNX bootstrap from this user's per-user document (once). */
async function tryBootstrapSharedTodayNote(
  userId: string,
  userDoc: SyncDocument,
): Promise<SharedTodayNoteRecord> {
  const existing = await readSharedTodayNote()
  if (existing) return existing

  const seed = bootstrapTodayNoteFromUserDoc(
    { text: userDoc.todayNote, updatedAt: userDoc.todayNoteUpdatedAt },
    userId,
  )

  const redis = getRedis()
  if (!redis) return emptySharedTodayNote()

  const initial = seed ?? emptySharedTodayNote()
  await redis.set(SHARED_TODAY_NOTE_REDIS_KEY, initial, { nx: true })
  return (await readSharedTodayNote()) ?? initial
}

export async function getSharedTodayNoteForUser(
  userId: string,
  userDoc: SyncDocument,
): Promise<SharedTodayNoteRecord> {
  const existing = await readSharedTodayNote()
  if (existing) return existing
  return tryBootstrapSharedTodayNote(userId, userDoc)
}

export async function applySharedTodayNoteFromClient(
  userId: string,
  userDoc: SyncDocument,
  client: { text: string; updatedAt: string },
): Promise<SharedTodayNoteRecord> {
  const shared = await getSharedTodayNoteForUser(userId, userDoc)
  const { record, saved } = resolveTodayNoteConflict(client, shared)

  if (!saved) return shared

  const redis = getRedis()
  if (!redis) return record

  await redis.set(SHARED_TODAY_NOTE_REDIS_KEY, {
    text: record.text,
    updatedAt: record.updatedAt,
    updatedBy: userId,
  })
  return { ...record, updatedBy: userId }
}

export function attachSharedTodayNote(doc: SyncDocument, shared: SharedTodayNoteRecord): SyncDocument {
  return {
    ...doc,
    todayNote: shared.text,
    todayNoteUpdatedAt: shared.updatedAt,
  }
}

export function userDocWithoutTodayNote(doc: SyncDocument): SyncDocument {
  return {
    ...doc,
    todayNote: '',
    todayNoteUpdatedAt: new Date(0).toISOString(),
  }
}