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