import type { ReactNode } from 'react'
import { useGraphiteStore } from '../../store/useGraphiteStore'
import { AppLoadingSkeleton } from '../layout/AppLoadingSkeleton'

/** Signed-in dashboard only — auth shells are not gated on task-store hydration. */
export function DashboardHydrationGate({ children }: { children: ReactNode }) {
  const hydrated = useGraphiteStore((s) => s.hydrated)
  if (!hydrated) return <AppLoadingSkeleton />
  return children
}