import { ClerkLoaded, ClerkLoading, Show, SignIn, SignUp } from '@clerk/react'
import { motion } from 'framer-motion'
import { Triangle } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { clerkAppearance } from '../../lib/clerk-appearance'
import { Background } from '../layout/Background'
import { GlassCard } from '../ui/GlassCard'

function authHashBase(): string {
  if (typeof window === 'undefined') return '/'
  return `${window.location.origin}${window.location.pathname}`
}

function useAuthHashRoute(): 'sign-in' | 'sign-up' {
  const [route, setRoute] = useState<'sign-in' | 'sign-up'>(() =>
    typeof window !== 'undefined' && window.location.hash.includes('sign-up')
      ? 'sign-up'
      : 'sign-in',
  )

  useEffect(() => {
    const sync = () => {
      setRoute(window.location.hash.includes('sign-up') ? 'sign-up' : 'sign-in')
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  return route
}

function SignInShell() {
  const route = useAuthHashRoute()
  const base = authHashBase()
  const signInUrl = `${base}#/sign-in`
  const signUpUrl = `${base}#/sign-up`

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
                <p className="text-sm text-muted">
                  {route === 'sign-up' ? 'Create an account to sync tasks' : 'Sign in to sync your tasks'}
                </p>
              </div>
            </div>
          </GlassCard>
          {route === 'sign-up' ? (
            <SignUp
              appearance={clerkAppearance}
              routing="hash"
              signInUrl={signInUrl}
              forceRedirectUrl={base}
              signInForceRedirectUrl={base}
            />
          ) : (
            <SignIn
              appearance={clerkAppearance}
              routing="hash"
              signUpUrl={signUpUrl}
              forceRedirectUrl={base}
              signUpForceRedirectUrl={base}
            />
          )}
        </motion.div>
      </div>
    </>
  )
}

export function ClerkAuthGate({ children }: { children: ReactNode }) {
  return (
    <>
      <ClerkLoading>
        <div className="flex min-h-screen items-center justify-center bg-bg text-sm text-muted">
          Loading Graphite…
        </div>
      </ClerkLoading>
      <ClerkLoaded>
        <Show when="signed-out">
          <SignInShell />
        </Show>
        <Show when="signed-in">{children}</Show>
      </ClerkLoaded>
    </>
  )
}