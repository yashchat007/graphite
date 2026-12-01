import assert from 'node:assert/strict'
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

import { readFileSync } from 'node:fs'

const gate = readFileSync(new URL('../src/components/auth/ClerkAuthGate.tsx', import.meta.url), 'utf8')
const shell = gate.slice(gate.indexOf('function SignInShell'), gate.indexOf('function SessionTaskShell'))
assert.ok(shell.includes('isSignUp ?'), 'SignInShell must branch on sign-up hash')
assert.ok(shell.includes('<SignUp'), 'SignUp branch required')
assert.ok(shell.includes('<SignIn'), 'SignIn branch required')
const bothMounted = /<SignIn[\s\S]*\/>\s*<SignUp/.test(shell) || /<SignUp[\s\S]*\/>\s*<SignIn/.test(shell)
assert.equal(bothMounted, false, 'SignIn and SignUp must not be sibling-mounted')

console.log('test-graphite-ux.mjs: ok')