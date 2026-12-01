import assert from 'node:assert/strict'
import { isClerkClientSignedIn, resolveClerkGatePhase } from '../src/lib/clerk-auth-state.ts'

assert.equal(
  resolveClerkGatePhase({
    status: 'loading',
    loaded: false,
    hasUser: false,
    hasSession: false,
  }),
  'loading',
)

assert.equal(
  resolveClerkGatePhase({
    status: 'error',
    loaded: false,
    hasUser: false,
    hasSession: false,
  }),
  'error',
)

// Claims gap: user + session present — treat as signed-in (must not use useAuth throw path)
assert.equal(
  resolveClerkGatePhase({
    status: 'ready',
    loaded: true,
    hasUser: true,
    hasSession: true,
    sessionStatus: 'active',
  }),
  'signed-in',
)

assert.equal(
  isClerkClientSignedIn({
    hasUser: true,
    hasSession: true,
    sessionStatus: 'active',
  }),
  true,
)

assert.equal(
  resolveClerkGatePhase({
    status: 'ready',
    loaded: true,
    hasUser: true,
    hasSession: true,
    sessionStatus: 'pending',
    currentTaskKey: 'reset-password',
  }),
  'session-task',
)

console.log('test-clerk-auth-state.mjs: ok')