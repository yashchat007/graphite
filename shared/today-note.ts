import type { SyncDocument } from './sync-types.js'

export const DEFAULT_TODAY_NOTE = 'Capture ideas before they slip away.'

const EPOCH = new Date(0).toISOString()

type TodayNoteFields = Pick<SyncDocument, 'todayNote' | 'todayNoteUpdatedAt' | 'todayNoteCustomized'>

export function inferTodayNoteCustomized(fields: TodayNoteFields): boolean {
  if (fields.todayNoteCustomized === true) return true
  if (fields.todayNoteCustomized === false) return false
  if (fields.todayNote.trim() !== '') return true
  if (fields.todayNoteUpdatedAt > EPOCH) return true
  return false
}

/** Text shown in the textarea (default until the user edits). */
export function effectiveTodayNote(fields: TodayNoteFields): string {
  if (inferTodayNoteCustomized(fields)) return fields.todayNote
  return DEFAULT_TODAY_NOTE
}

function maxIso(a: string, b: string): string {
  return a >= b ? a : b
}

export function mergeTodayNoteFields(left: TodayNoteFields, right: TodayNoteFields): TodayNoteFields {
  const leftCustom = inferTodayNoteCustomized(left)
  const rightCustom = inferTodayNoteCustomized(right)

  if (!leftCustom && !rightCustom) {
    return {
      todayNote: '',
      todayNoteUpdatedAt: maxIso(left.todayNoteUpdatedAt, right.todayNoteUpdatedAt),
      todayNoteCustomized: false,
    }
  }
  if (!leftCustom && rightCustom) {
    return {
      todayNote: right.todayNote,
      todayNoteUpdatedAt: right.todayNoteUpdatedAt,
      todayNoteCustomized: true,
    }
  }
  if (leftCustom && !rightCustom) {
    return {
      todayNote: left.todayNote,
      todayNoteUpdatedAt: left.todayNoteUpdatedAt,
      todayNoteCustomized: true,
    }
  }

  const at = maxIso(left.todayNoteUpdatedAt, right.todayNoteUpdatedAt)
  const note = at === left.todayNoteUpdatedAt ? left.todayNote : right.todayNote
  return {
    todayNote: note,
    todayNoteUpdatedAt: at,
    todayNoteCustomized: true,
  }
}