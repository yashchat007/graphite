import assert from 'node:assert/strict'
import {
  SHARED_TODAY_NOTE_REDIS_KEY,
  bootstrapTodayNoteFromUserDoc,
  resolveTodayNoteConflict,
} from '../shared/shared-today-note.ts'

assert.equal(SHARED_TODAY_NOTE_REDIS_KEY, 'graphite:shared:today-note')

// Newer client wins
const newer = resolveTodayNoteConflict(
  { text: 'Team standup at 3', updatedAt: '2025-12-01T12:00:00.000Z' },
  { text: 'Old note', updatedAt: '2025-12-01T11:00:00.000Z', updatedBy: 'user_a' },
)
assert.equal(newer.saved, true)
assert.equal(newer.record.text, 'Team standup at 3')

// Stale client does not overwrite
const stale = resolveTodayNoteConflict(
  { text: 'My private draft', updatedAt: '2025-12-01T10:00:00.000Z' },
  { text: 'Shared winner', updatedAt: '2025-12-01T11:00:00.000Z', updatedBy: 'user_b' },
)
assert.equal(stale.saved, false)
assert.equal(stale.record.text, 'Shared winner')

// Tie goes to shared (no save)
const tie = resolveTodayNoteConflict(
  { text: 'Attempt tie', updatedAt: '2025-12-01T11:00:00.000Z' },
  { text: 'Shared tie', updatedAt: '2025-12-01T11:00:00.000Z' },
)
assert.equal(tie.saved, false)
assert.equal(tie.record.text, 'Shared tie')

// SETNX bootstrap picks requesting user's legacy note
const boot = bootstrapTodayNoteFromUserDoc(
  { text: 'Yash morning plan', updatedAt: '2025-12-01T09:30:00.000Z' },
  'user_yash',
)
assert.ok(boot)
assert.equal(boot.text, 'Yash morning plan')
assert.equal(boot.updatedBy, 'user_yash')

// Empty bootstrap skipped
const emptyBoot = bootstrapTodayNoteFromUserDoc(
  { text: '', updatedAt: new Date(0).toISOString() },
  'user_x',
)
assert.equal(emptyBoot, null)

console.log('test-shared-today-note.mjs: ok')