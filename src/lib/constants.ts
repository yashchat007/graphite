export const STORAGE_KEY = 'graphite-store-v2'

export const SMART_LIST_IDS = {
  inbox: 'inbox',
  today: 'today',
  upcoming: 'upcoming',
  starred: 'starred',
  completed: 'completed',
} as const

export type SmartListId = keyof typeof SMART_LIST_IDS

export const DEFAULT_LISTS = [
  { id: 'work', name: 'Work' },
  { id: 'personal', name: 'Personal' },
  { id: 'study', name: 'Study' },
] as const

export const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined

/** Clerk FAPI proxy on this origin (`/__clerk`). Override with `VITE_CLERK_PROXY_URL` when needed. */
export function clerkProxyUrl(): string | undefined {
  const fromEnv = import.meta.env.VITE_CLERK_PROXY_URL as string | undefined
  if (fromEnv?.trim()) {
    const trimmed = fromEnv.trim()
    return trimmed.endsWith('/') ? trimmed : `${trimmed}/`
  }
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/__clerk/`
  }
  return undefined
}