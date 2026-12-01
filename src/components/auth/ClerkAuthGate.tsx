import {
  SignIn,
  SignUp,
  TaskChooseOrganization,
  TaskResetPassword,
  TaskSetupMFA,
  useClerk,
} from '@clerk/react'
import type { SessionTask } from '@clerk/shared/types'
import { motion } from 'framer-motion'
import { Triangle } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { authHashRouteFromLocation } from '../../lib/auth-hash-route'
import { authHashBase, clerkAuthUrls } from '../../lib/auth-urls'
import { resolveClerkGatePhase } from '../../lib/clerk-auth-state'
import { clerkAppearance } from '../../lib/clerk-appearance'
import { GraphiteErrorBoundary } from '../feedback/GraphiteErrorBoundary'
import { AppLoadingSkeleton } from '../layout/AppLoadingSkeleton'
import { Background } from '../layout/Background'
import { Button } from '../ui/Button'
import { GlassCard } from '../ui/GlassCard'
import { SyncEngineRunner } from '../../hooks/useSyncEngine'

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

function AuthColumnLink({
  route,
  signInUrl,
  signUpUrl,
}: {
  route: 'sign-in' | 'sign-up'
  signInUrl: string
  signUpUrl: string
}) {
  if (route === 'sign-up') {
    return (
      <p className="mt-4 text-center text-sm text-muted">
        Already have an account?{' '}
        <a className="font-medium text-[#6d5bd0] hover:text-[#5f4fc5]" href={signInUrl}>
          Sign in
        </a>
      </p>
    )
  }
  return (
    <p className="mt-4 text-center text-sm text-muted">
      New here?{' '}
      <a className="font-medium text-[#6d5bd0] hover:text-[#5f4fc5]" href={signUpUrl}>
        Create an account
      </a>
    </p>
  )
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
  const { signInUrl, signUpUrl, forceRedirectUrl } = clerkAuthUrls()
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
          <GlassCard className="mb-3 w-full p-6">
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
          <div className="w-full [&_.cl-rootBox]:w-full [&_.cl-cardBox]:w-full [&_.cl-card]:w-full">
            {isSignUp ? (
              <SignUp
                key="graphite-sign-up"
                appearance={clerkAppearance}
                routing="hash"
                signUpUrl={signUpUrl}
                signInUrl={signInUrl}
                forceRedirectUrl={forceRedirectUrl}
                signInForceRedirectUrl={forceRedirectUrl}
              />
            ) : (
              <SignIn
                key="graphite-sign-in"
                appearance={clerkAppearance}
                routing="hash"
                signUpUrl={signUpUrl}
                forceRedirectUrl={forceRedirectUrl}
                signUpForceRedirectUrl={forceRedirectUrl}
              />
            )}
          </div>
          <AuthColumnLink route={route} signInUrl={signInUrl} signUpUrl={signUpUrl} />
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

  if (phase === 'loading') {
    return <AppLoadingSkeleton />
  }

  if (phase === 'error') {
    return (
      <AuthStatusPanel
        title="Couldn't load sign-in"
        message="Clerk could not finish loading on this page. Check your connection and try again."
        onRetry={() => window.location.reload()}
      />
    )
  }

  if (phase === 'session-task') {
    return <SessionTaskShell taskKey={session?.currentTask?.key} />
  }

  if (phase === 'sign-in') {
    return <SignInShell />
  }

  return (
    <GraphiteErrorBoundary compact>
      <SyncEngineRunner />
      {children}
    </GraphiteErrorBoundary>
  )
}