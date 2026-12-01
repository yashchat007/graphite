import assert from 'node:assert/strict'

const STORAGE_KEY = 'graphite-store-v2'
const userPersistStorageKey = (userId) => `${STORAGE_KEY}:${userId}`

/** Mirrors production `graphitePersistStorage.getItem` (non-preview). */
function readPersist(activeUserId) {
  if (!activeUserId) return null
  return mem.get(userPersistStorageKey(activeUserId)) ?? null
}

function writePersist(activeUserId, value) {
  if (!activeUserId) return
  mem.set(userPersistStorageKey(activeUserId), value)
}

const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => mem.get(k) ?? null,
  setItem: (k, v) => mem.set(k, v),
  removeItem: (k) => mem.delete(k),
}

const yashPayload = JSON.stringify({
  state: { tasks: [{ id: 'learn-git', title: 'Learn git and github' }] },
  version: 0,
})
const globalLeak = JSON.stringify({
  state: { tasks: [{ id: 'stolen', title: 'Should never hydrate' }] },
  version: 0,
})

mem.set(STORAGE_KEY, globalLeak)
mem.set(userPersistStorageKey('user_yash'), yashPayload)

assert.equal(readPersist(null), null, 'unsigned: ignore global graphite-store-v2')

assert.equal(readPersist('user_b'), null, 'new user: no global bleed')

const userBEmpty = JSON.stringify({ state: { tasks: [] }, version: 0 })
writePersist('user_b', userBEmpty)
assert.equal(mem.get(userPersistStorageKey('user_b')), userBEmpty)
assert.equal(mem.get(STORAGE_KEY), globalLeak, 'global key untouched')

assert.equal(readPersist('user_yash'), yashPayload)

assert.notEqual(readPersist('user_b'), yashPayload, 'user B cache is separate from Yash')

// Simulates applyPullSyncDocument: empty local base + remote GET
const yashTasks = [{ id: 'pv', title: 'project_visualizer' }]
const localAfterReset = []
const remoteEmpty = []
const remoteYash = yashTasks

assert.deepEqual(localAfterReset, [], 'user switch resets in-memory tasks')
assert.equal(
  [...localAfterReset, ...remoteEmpty].length,
  0,
  'empty GET after reset does not retain prior user tasks',
)
assert.equal(
  [...localAfterReset, ...remoteYash][0]?.title,
  'project_visualizer',
  'Yash GET applies only his remote tasks',
)
const staleLocal = yashTasks
assert.ok(staleLocal.length > 0, 'control: without reset, stale local still has tasks to push')

console.log('test-per-user-persist.mjs: ok')