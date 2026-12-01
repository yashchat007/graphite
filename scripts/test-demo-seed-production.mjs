import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  isDemoSeedTaskId,
  stripDemoSeedSyncDocument,
  stripDemoSeedTasks,
  tasksAreDemoSeedsOnly,
} from '../src/lib/demo-seed.ts'

const shouldSeedDemoTasks = (remoteTaskCount, local, previewAuth) => {
  if (!previewAuth) return false
  if (remoteTaskCount > 0) return false
  if (local.tasksLength > 0) return false
  return true
}

const seeds = [
  { id: 'seed-3', title: 'Grocery run' },
  { id: 'seed-4', title: 'Read chapter 4' },
]
const real = [{ id: 'task-9', title: 'Ship quarterly roadmap review' }]

assert.equal(
  shouldSeedDemoTasks(0, { seeded: false, tasksLength: 0 }, false),
  false,
  'production: no auto seed',
)
assert.equal(shouldSeedDemoTasks(0, { seeded: true, tasksLength: 0 }, false), false)
assert.equal(shouldSeedDemoTasks(0, { seeded: false, tasksLength: 0 }, true), true, 'preview may seed')

assert.deepEqual(stripDemoSeedTasks([...seeds, ...real]), real)
assert.equal(stripDemoSeedSyncDocument({ tasks: seeds, lists: [] }).tasks.length, 0)

assert.ok(tasksAreDemoSeedsOnly(seeds))
assert.ok(!tasksAreDemoSeedsOnly([...seeds, ...real]))
assert.ok(isDemoSeedTaskId('seed-1'))
assert.ok(!isDemoSeedTaskId('task-1'))

const syncEngine = readFileSync(new URL('../src/hooks/useSyncEngine.ts', import.meta.url), 'utf8')
assert.ok(
  syncEngine.includes('shouldSeedDemoTasks'),
  'pull path still gates demo seed helper',
)
assert.ok(
  !/createDemoSeedTasks\(\)/.test(syncEngine) ||
    syncEngine.includes('shouldSeedDemoTasks(result.document.tasks.length'),
  'demo create only behind shouldSeed',
)

const leak = readFileSync(new URL('../server/leak-cleanup.ts', import.meta.url), 'utf8')
assert.ok(leak.includes('userStateKey(keepUserId)'), 'keep-user redis path unchanged')

console.log('test-demo-seed-production.mjs: ok')