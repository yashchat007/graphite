import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { authHashRouteFromLocation } from '../src/lib/auth-hash-route.ts'
import { buildMoveToListMenuItems } from '../src/lib/task-menu-items.ts'

function shouldSeedDemoTasks(remoteTaskCount, local, previewAuth) {
  if (!previewAuth) return false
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

assert.equal(shouldSeedDemoTasks(3, { seeded: false, tasksLength: 0 }, false), false)
assert.equal(shouldSeedDemoTasks(0, { seeded: true, tasksLength: 2 }, false), false)
assert.equal(shouldSeedDemoTasks(2, { seeded: false, tasksLength: 0 }, false), false)
assert.equal(shouldSeedDemoTasks(0, { seeded: false, tasksLength: 0 }, false), false)

import { tasksAreDemoSeedsOnly } from '../src/lib/demo-seed.ts'
assert.equal(tasksAreDemoSeedsOnly([{ id: 'seed-1' }]), true)
assert.equal(tasksAreDemoSeedsOnly([{ id: 'seed-1' }, { id: 'real-9' }]), false)
assert.equal(shouldSeedDemoTasks(0, { seeded: false, tasksLength: 0 }, true), true)

const gate = readFileSync(new URL('../src/components/auth/ClerkAuthGate.tsx', import.meta.url), 'utf8')
const shell = gate.slice(gate.indexOf('function SignInShell'), gate.indexOf('function SessionTaskShell'))
assert.ok(shell.includes('<SignIn'), 'SignIn must be mounted')
assert.equal(shell.includes('<SignUp'), false, 'SignUp must not be mounted')
assert.equal(shell.includes('auth-clerk-pane--hidden'), false, 'no display:none panes')
assert.ok(shell.includes('withSignUp'), 'SignIn must enable combined sign-up card')
assert.ok(!shell.includes('signUpUrl='), 'SignIn must not set signUpUrl')
assert.ok(!shell.includes('signUpForceRedirectUrl'), 'omit signUpForceRedirectUrl on SignIn')
assert.ok(gate.includes('hashchange'), 'legacy #/sign-up redirect must listen for hashchange')

const urls = readFileSync(new URL('../src/lib/auth-urls.ts', import.meta.url), 'utf8')
assert.ok(!urls.includes('signUpUrl:'), 'clerkAuthUrls must not define signUpUrl')

const main = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8')
assert.ok(main.includes('signInUrl={clerkAuthUrls().signInUrl}'))
assert.ok(!main.includes('signUpUrl={'), 'ClerkProvider must omit signUpUrl')

console.log('test-graphite-ux.mjs: ok')