import { ClerkLoaded, ClerkLoading, Show, SignIn } from '@clerk/react'
import { motion } from 'framer-motion'
import { Triangle } from 'lucide-react'
import type { ReactNode } from 'react'
import { clerkAppearance } from '../../lib/clerk-appearance'
import { Background } from '../layout/Background'
import { GlassCard } from '../ui/GlassCard'

function SignInShell() {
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
                <p className="text-sm text-muted">Sign in to sync your tasks</p>
              </div>
            </div>
          </GlassCard>
          <SignIn
            appearance={clerkAppearance}
            routing="hash"
            forceRedirectUrl={typeof window !== 'undefined' ? window.location.href : '/'}
            signUpForceRedirectUrl={typeof window !== 'undefined' ? window.location.href : '/'}
          />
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