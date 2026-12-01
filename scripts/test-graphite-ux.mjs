import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { authHashRouteFromLocation } from '../src/lib/auth-hash-route.ts'
import { buildMoveToListMenuItems } from '../src/lib/task-menu-items.ts'

function shouldSeedDemoTasks(remoteTaskCount, local) {
  if (remoteTaskCount > 0) return false
  if (local.seeded || local.tasksLength > 0) return false
  return true
}

assert.equal(authHashRouteFromLocation({ hash: '#/sign-up' }), 'sign-up')
assert.equal(authHashRouteFromLocation({ hash: '#/sign-up?redirect_url=%2F' }), 'sign-up')
assert.equal(authHashRouteFromLocation({ hash: '#/sign-in' }), 'sign-in')
assert.equal(
  authHashRouteFromLocation({ hash: '#/sign-in?redirect_url=https%3A%2F%2Fx%2F%23%2Fsign-up' }),
  'sign-in',
  'redirect_url query must not flip route',
)

const lists = [
  { id: 'work', name: 'Work' },
  { id: 'study', name: 'Study' },
]
const menu = buildMoveToListMenuItems(lists, 'work')
assert.ok(menu.find((m) => m.listId === 'study' && !m.disabled))
assert.ok(menu.find((m) => m.listId === 'work' && m.disabled))

assert.equal(shouldSeedDemoTasks(3, { seeded: false, tasksLength: 0 }), false)
assert.equal(shouldSeedDemoTasks(0, { seeded: true, tasksLength: 2 }), false)
assert.equal(shouldSeedDemoTasks(2, { seeded: false, tasksLength: 0 }), false)

import { tasksAreDemoSeedsOnly } from '../src/lib/demo-seed.ts'
assert.equal(tasksAreDemoSeedsOnly([{ id: 'seed-1' }]), true)
assert.equal(tasksAreDemoSeedsOnly([{ id: 'seed-1' }, { id: 'real-9' }]), false)
assert.equal(shouldSeedDemoTasks(0, { seeded: false, tasksLength: 0 }), true)

const gate = readFileSync(new URL('../src/components/auth/ClerkAuthGate.tsx', import.meta.url), 'utf8')
const shell = gate.slice(gate.indexOf('function SignInShell'), gate.indexOf('function SessionTaskShell'))
assert.ok(shell.includes('auth-clerk-pane'), 'dual Clerk panes required')
assert.ok(shell.includes('auth-clerk-pane--hidden'), 'inactive pane must hide via CSS class')
assert.ok(
  /<SignIn[\s\S]*\/>\s*<\/div>[\s\S]*<SignUp/.test(shell) ||
    /<SignUp[\s\S]*\/>\s*<\/div>[\s\S]*<SignIn/.test(shell),
  'SignIn and SignUp must both be mounted (stable keys)',
)
assert.ok(shell.includes('key="graphite-clerk-sign-in"'), 'stable SignIn key')
assert.ok(shell.includes('key="graphite-clerk-sign-up"'), 'stable SignUp key')

console.log('test-graphite-ux.mjs: ok')