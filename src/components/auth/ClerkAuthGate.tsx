import {
  SignIn,
  TaskChooseOrganization,
  TaskResetPassword,
  TaskSetupMFA,
  useClerk,
} from '@clerk/react'
import type { SessionTask } from '@clerk/shared/types'
import { motion } from 'framer-motion'
import { Triangle } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { authHashPath, authHashRouteFromLocation } from '../../lib/auth-hash-route'
import { authHashBase, clerkAuthUrls } from '../../lib/auth-urls'
import { resolveClerkGatePhase } from '../../lib/clerk-auth-state'
import { clerkAppearance } from '../../lib/clerk-appearance'
import { GraphiteErrorBoundary } from '../feedback/GraphiteErrorBoundary'
import { AppLoadingSkeleton } from '../layout/AppLoadingSkeleton'
import { Background } from '../layout/Background'
import { Button } from '../ui/Button'
import { GlassCard } from '../ui/GlassCard'
import { SyncEngineRunner } from '../../hooks/useSyncEngine'
import { UserScopedHydrationRunner } from '../../hooks/useUserScopedHydration'
import { DashboardHydrationGate } from './DashboardHydrationGate'

function useAuthHashRoute(): 'sign-in' | 'sign-up' {
  const [route, setRoute] = useState<'sign-in' | 'sign-up'>(() =>
    typeof window !== 'undefined' ? authHashRouteFromLocation(window.location) : 'sign-in',
  )

  useEffect(() => {
    const sync = () => setRoute(authHashRouteFromLocation(window.location))
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  return route
}

/** Legacy or stray `#/sign-up` → `#/sign-in` while `<SignIn withSignUp />` stays mounted (no loop). */
function redirectLegacySignUpHash() {
  const path = authHashPath(window.location.hash)
  if (path !== '/sign-up' && !path.startsWith('/sign-up/')) return
  const target = clerkAuthUrls().signInUrl
  const targetHash = new URL(target).hash.toLowerCase()
  if (window.location.hash.toLowerCase() === targetHash) return
  window.history.replaceState(null, '', target)
}

function useLegacySignUpHashRedirect() {
  useEffect(() => {
    const run = () => redirectLegacySignUpHash()
    run()
    window.addEventListener('hashchange', run)
    return () => window.removeEventListener('hashchange', run)
  }, [])
}

function AuthStatusPanel({
  title,
  message,
  onRetry,
}: {
  title: string
  message: string
  onRetry?: () => void
}) {
  return (
    <>
      <Background />
      <div className="flex min-h-screen items-center justify-center bg-bg p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.98, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <GlassCard className="p-8">
            <div className="mb-4 flex items-center gap-3">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-lavender/20 bg-white/70"
                aria-hidden
              >
                <Triangle className="h-4 w-4 text-lavender-light" strokeWidth={1.5} />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-heading">Graphite</h1>
                <p className="text-sm text-muted">{title}</p>
              </div>
            </div>
            <p className="mb-4 text-sm text-body">{message}</p>
            {onRetry ? (
              <Button type="button" variant="primary" onClick={onRetry}>
                Retry
              </Button>
            ) : null}
          </GlassCard>
        </motion.div>
      </div>
    </>
  )
}

function SignInShell() {
  const route = useAuthHashRoute()
  useLegacySignUpHashRedirect()
  const { forceRedirectUrl } = clerkAuthUrls()
  const isSignUp = route === 'sign-up'

  return (
    <>
      <Background />
      <div className="flex min-h-screen items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.98, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="w-full max-w-[28rem]"
        >
          <GlassCard className="auth-header-card mb-3 w-full p-6">
            <div className="flex items-center gap-3">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-lavender/20 bg-white/70"
                aria-hidden
              >
                <Triangle className="h-4 w-4 text-lavender-light" strokeWidth={1.5} />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-heading">Graphite</h1>
                <p className="text-sm text-muted">
                  {isSignUp ? 'Create an account to sync tasks' : 'Sign in to sync your tasks'}
                </p>
              </div>
            </div>
          </GlassCard>
          <div className="auth-clerk-column w-full min-w-0 [&_.cl-rootBox]:!mx-0 [&_.cl-rootBox]:!w-full [&_.cl-rootBox]:!max-w-none [&_.cl-cardBox]:!w-full [&_.cl-cardBox]:!max-w-none [&_.cl-card]:!w-full [&_.cl-card]:!max-w-none">
            <SignIn
              key="graphite-clerk-sign-in"
              appearance={clerkAppearance}
              routing="hash"
              withSignUp
              forceRedirectUrl={forceRedirectUrl}
            />
          </div>
        </motion.div>
      </div>
    </>
  )
}

function SessionTaskShell({ taskKey }: { taskKey?: SessionTask['key'] }) {
  const base = authHashBase()

  const task = (() => {
    switch (taskKey) {
      case 'reset-password':
        return <TaskResetPassword appearance={clerkAppearance} redirectUrlComplete={base} />
      case 'choose-organization':
        return <TaskChooseOrganization appearance={clerkAppearance} redirectUrlComplete={base} />
      case 'setup-mfa':
        return <TaskSetupMFA appearance={clerkAppearance} redirectUrlComplete={base} />
      default:
        return null
    }
  })()

  return (
    <>
      <Background />
      <div className="flex min-h-screen items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.98, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <GlassCard className="mb-4 p-6">
            <div className="flex items-center gap-3">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-lavender/20 bg-white/70"
                aria-hidden
              >
                <Triangle className="h-4 w-4 text-lavender-light" strokeWidth={1.5} />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-heading">Graphite</h1>
                <p className="text-sm text-muted">Finish signing in</p>
              </div>
            </div>
            {!task ? (
              <p className="mt-3 text-sm text-body">Complete the step below to open your dashboard.</p>
            ) : null}
          </GlassCard>
          {task ?? <p className="text-center text-sm text-muted">Loading sign-in tasks…</p>}
        </motion.div>
      </div>
    </>
  )
}

export function ClerkAuthGate({ children }: { children: ReactNode }) {
  const clerk = useClerk()
  const session = clerk.session
  const phase = resolveClerkGatePhase({
    status: clerk.status,
    loaded: clerk.loaded,
    hasUser: Boolean(clerk.user),
    hasSession: Boolean(session),
    sessionStatus: session?.status,
    currentTaskKey: session?.currentTask?.key,
  })

  const hydrationRunner = <UserScopedHydrationRunner />

  if (phase === 'loading') {
    return (
      <>
        {hydrationRunner}
        <AppLoadingSkeleton />
      </>
    )
  }

  if (phase === 'error') {
    return (
      <>
        {hydrationRunner}
        <AuthStatusPanel
          title="Couldn't load sign-in"
          message="Clerk could not finish loading on this page. Check your connection and try again."
          onRetry={() => window.location.reload()}
        />
      </>
    )
  }

  if (phase === 'session-task') {
    return (
      <>
        {hydrationRunner}
        <SessionTaskShell taskKey={session?.currentTask?.key} />
      </>
    )
  }

  if (phase === 'sign-in') {
    return (
      <>
        {hydrationRunner}
        <SignInShell />
      </>
    )
  }

  return (
    <GraphiteErrorBoundary compact>
      {hydrationRunner}
      <SyncEngineRunner />
      <DashboardHydrationGate>{children}</DashboardHydrationGate>
    </GraphiteErrorBoundary>
  )
}