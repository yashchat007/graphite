import { motion } from 'framer-motion'
import { AlertCircle, Triangle } from 'lucide-react'
import { Background } from '../layout/Background'
import { GlassCard } from '../ui/GlassCard'

export function ClerkConfigError({ message }: { message: string }) {
  return (
    <>
      <Background />
      <div className="flex min-h-screen items-center justify-center p-6">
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
                <p className="text-sm text-muted">Configuration needed</p>
              </div>
            </div>
            <p className="mb-4 flex gap-2 text-sm text-body" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-lavender" aria-hidden />
              {message}
            </p>
            <p className="text-xs text-muted">
              Set <code className="text-body">VITE_CLERK_PUBLISHABLE_KEY</code> for the client and{' '}
              <code className="text-body">CLERK_SECRET_KEY</code> on the server (Vercel env). Enable
              Google sign-in in the Clerk dashboard.
            </p>
          </GlassCard>
        </motion.div>
      </div>
    </>
  )
}