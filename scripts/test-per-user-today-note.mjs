import assert from 'node:assert/strict'
import {
  DEFAULT_TODAY_NOTE,
  effectiveTodayNote,
  inferTodayNoteCustomized,
  mergeTodayNoteFields,
} from '../shared/today-note.ts'

function mergeNotes(left, right) {
  return { ...left, ...mergeTodayNoteFields(left, right) }
}

const EPOCH = new Date(0).toISOString()

const emptyUserDoc = () => ({
  tasks: [],
  lists: [],
  todayNote: '',
  todayNoteUpdatedAt: EPOCH,
  todayNoteCustomized: false,
  tombstones: [],
})

assert.equal(effectiveTodayNote(emptyUserDoc()), DEFAULT_TODAY_NOTE)
assert.equal(inferTodayNoteCustomized(emptyUserDoc()), false)

// New user sync: empty remote does not wipe default display
const freshClient = {
  ...emptyUserDoc(),
  todayNote: '',
  todayNoteUpdatedAt: '2025-12-01T08:00:00.000Z',
  todayNoteCustomized: false,
}
const mergedNew = mergeNotes(emptyUserDoc(), freshClient)
assert.equal(effectiveTodayNote(mergedNew), DEFAULT_TODAY_NOTE)
assert.equal(mergedNew.todayNoteCustomized, false)

// Existing user custom note unchanged (legacy doc without flag)
// Legacy remote doc (no flag, non-empty note)
const yashRemote = {
  tasks: [],
  lists: [],
  todayNote: 'Ship Graphite auth',
  todayNoteUpdatedAt: '2025-11-20T10:00:00.000Z',
  tombstones: [],
}
const mergedYash = mergeNotes(yashRemote, emptyUserDoc())
assert.equal(effectiveTodayNote(mergedYash), 'Ship Graphite auth')
assert.equal(inferTodayNoteCustomized(mergedYash), true)

// User B unrelated merge — their doc stays separate (merge is per-user; simulate local edit)
const userBRemote = emptyUserDoc()
const userBLocal = {
  ...emptyUserDoc(),
  todayNote: 'My private note',
  todayNoteUpdatedAt: '2025-12-01T09:00:00.000Z',
  todayNoteCustomized: true,
}
const mergedB = mergeNotes(userBRemote, userBLocal)
assert.equal(mergedB.todayNote, 'My private note')
assert.notEqual(mergedB.todayNote, yashRemote.todayNote)

// Cleared note stays empty
const cleared = {
  ...emptyUserDoc(),
  todayNote: '',
  todayNoteUpdatedAt: '2025-12-01T11:00:00.000Z',
  todayNoteCustomized: true,
}
const mergedClear = mergeNotes(emptyUserDoc(), cleared)
assert.equal(effectiveTodayNote(mergedClear), '')
assert.equal(inferTodayNoteCustomized(mergedClear), true)

console.log('test-per-user-today-note.mjs: ok')