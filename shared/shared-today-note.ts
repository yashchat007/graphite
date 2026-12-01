export const SHARED_TODAY_NOTE_REDIS_KEY = 'graphite:shared:today-note'

export type SharedTodayNoteRecord = {
  text: string
  updatedAt: string
  updatedBy?: string
}

const EPOCH = new Date(0).toISOString()

export function maxIso(a: string, b: string): string {
  return a >= b ? a : b
}

/** Last-write-wins for shared today note (strict client win only when newer than shared). */
export function resolveTodayNoteConflict(
  client: { text: string; updatedAt: string },
  shared: SharedTodayNoteRecord | null,
): { record: SharedTodayNoteRecord; saved: boolean } {
  if (!shared) {
    return { record: { text: client.text, updatedAt: client.updatedAt }, saved: true }
  }
  if (client.updatedAt > shared.updatedAt) {
    return {
      record: { text: client.text, updatedAt: client.updatedAt },
      saved: true,
    }
  }
  return {
    record: { text: shared.text, updatedAt: shared.updatedAt, updatedBy: shared.updatedBy },
    saved: false,
  }
}

/** Payload to SETNX once from a user document's legacy today note fields. */
export function bootstrapTodayNoteFromUserDoc(
  userNote: { text: string; updatedAt: string },
  userId: string,
): SharedTodayNoteRecord | null {
  if (!userNote.text.trim() && userNote.updatedAt === EPOCH) return null
  return {
    text: userNote.text,
    updatedAt: userNote.updatedAt,
    updatedBy: userId,
  }
}

export function parseSharedTodayNote(raw: unknown): SharedTodayNoteRecord | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  if (typeof o.text !== 'string' || typeof o.updatedAt !== 'string') return null
  const updatedBy = typeof o.updatedBy === 'string' ? o.updatedBy : undefined
  return { text: o.text, updatedAt: o.updatedAt, updatedBy }
}

export function emptySharedTodayNote(): SharedTodayNoteRecord {
  return { text: '', updatedAt: EPOCH }
}