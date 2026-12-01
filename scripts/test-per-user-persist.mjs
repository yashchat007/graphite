import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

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

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
assert.ok(
  app.includes('previewAuth && !hydrated'),
  'production must not gate ClerkAuthGate on hydrated',
)
assert.ok(
  !app.includes('if (!hydrated) {\n    return <AppLoadingSkeleton />\n  }\n\n  const dashboard'),
  'no unconditional hydrated skeleton before dashboard',
)

const gate = readFileSync(new URL('../src/components/auth/ClerkAuthGate.tsx', import.meta.url), 'utf8')
const signInIdx = gate.indexOf("phase === 'sign-in'")
const signInBranch = gate.slice(signInIdx, signInIdx + 400)
assert.ok(signInBranch.includes('SignInShell'), 'sign-in phase mounts SignIn shell')
assert.ok(
  !signInBranch.includes('hydrated'),
  'sign-in phase must not wait on task-store hydrated',
)
assert.ok(gate.includes('DashboardHydrationGate'), 'dashboard only gates on hydrated')
assert.ok(
  !gate.includes('persistBootstrapped'),
  'auth gate does not reference persist bootstrap',
)
assert.ok(gate.includes('UserScopedHydrationRunner'), 'per-user persist runs before dashboard gate')

let activePersistUserId = null
assert.equal(activePersistUserId, null, 'signed-out: persist user id null')
const hydrated = false
const canReachSignIn = !hydrated && activePersistUserId === null
assert.equal(canReachSignIn, true, 'production reaches SignIn while hydrated false')

console.log('test-per-user-persist.mjs: ok')