import type { ClerkStatus } from '@clerk/shared/types'
import type { SessionStatus, SessionTask } from '@clerk/shared/types'

export type ClerkGatePhase = 'loading' | 'error' | 'sign-in' | 'session-task' | 'signed-in'

export function resolveClerkGatePhase(input: {
  status: ClerkStatus
  loaded: boolean
  hasUser: boolean
  hasSession: boolean
  sessionStatus?: SessionStatus
  currentTaskKey?: SessionTask['key']
}): ClerkGatePhase {
  if (input.status === 'error') return 'error'
  if (!input.loaded || input.status === 'loading') return 'loading'
  if (
    input.hasSession &&
    (input.sessionStatus === 'pending' || input.currentTaskKey !== undefined)
  ) {
    return 'session-task'
  }
  if (input.hasUser && input.hasSession) return 'signed-in'
  return 'sign-in'
}

/** Signed-in from Clerk client state (safe when JWT claims are not hydrated yet). */
export function isClerkClientSignedIn(input: {
  hasUser: boolean
  hasSession: boolean
  sessionStatus?: SessionStatus
  currentTaskKey?: SessionTask['key']
}): boolean {
  return (
    resolveClerkGatePhase({
      status: 'ready',
      loaded: true,
      ...input,
    }) === 'signed-in'
  )
}