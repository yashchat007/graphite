import { motion } from 'framer-motion'
import { useSyncStore } from '../../store/useSyncStore'

const TOOLTIP = {
  synced: 'Synced',
  syncing: 'Syncing…',
  offline: 'Offline — will retry',
  'local-only': 'Local only (sync not configured)',
} as const

const DOT = {
  synced: 'bg-[#5B9E6B]',
  syncing: 'bg-[#C7A35A]',
  offline: 'bg-[#8E8E93]',
  'local-only': 'bg-[#8E8E93]',
} as const

export function SyncIndicator() {
  const displayStatus = useSyncStore((s) => s.syncStatus)
  const spin = displayStatus === 'syncing'

  if (displayStatus === 'local-only') {
    return null
  }

  if (displayStatus === 'synced') {
    return (
      <span className="group relative inline-flex h-2 w-2 shrink-0" role="status" aria-label={TOOLTIP.synced}>
        <span className={`inline-block h-2 w-2 rounded-full ${DOT.synced}`} />
        <span className="glass-panel pointer-events-none absolute -bottom-8 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-md px-2 py-1 text-[10px] text-heading opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
          {TOOLTIP.synced}
        </span>
      </span>
    )
  }

  return (
    <span
      className="group relative inline-flex h-2 w-2 shrink-0"
      role="status"
      aria-label={TOOLTIP[displayStatus]}
    >
      <motion.span
        className={`inline-block h-2 w-2 rounded-full ${DOT[displayStatus]}`}
        animate={spin ? { opacity: [1, 0.35, 1] } : { opacity: 1 }}
        transition={{ repeat: spin ? Infinity : 0, duration: 1.2, ease: 'easeInOut' }}
      />
      <span className="glass-panel pointer-events-none absolute -bottom-8 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-md px-2 py-1 text-[10px] text-heading opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
        {TOOLTIP[displayStatus]}
      </span>
    </span>
  )
}