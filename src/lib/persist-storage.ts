import type { StateStorage } from 'zustand/middleware'
import { STORAGE_KEY } from './constants'
import { getActivePersistUserId, userPersistStorageKey } from './persist-user'
import { previewAuth } from './sync-bootstrap'

const LEGACY_STORAGE_KEY = 'graphite-store-v1'

/**
 * Production: per-Clerk-user keys only (`graphite-store-v2:<userId>`).
 * Preview mode: legacy unkeyed key (no Clerk).
 */
export const graphitePersistStorage: StateStorage = {
  getItem: () => {
    if (previewAuth) {
      const v2 = localStorage.getItem(STORAGE_KEY)
      if (v2) return v2
      const v1 = localStorage.getItem(LEGACY_STORAGE_KEY)
      if (v1) {
        localStorage.setItem(STORAGE_KEY, v1)
        localStorage.removeItem(LEGACY_STORAGE_KEY)
        return v1
      }
      return null
    }
    const userId = getActivePersistUserId()
    if (!userId) return null
    return localStorage.getItem(userPersistStorageKey(userId))
  },
  setItem: (_name, value) => {
    if (previewAuth) {
      localStorage.setItem(STORAGE_KEY, value)
      return
    }
    const userId = getActivePersistUserId()
    if (!userId) return
    localStorage.setItem(userPersistStorageKey(userId), value)
  },
  removeItem: () => {
    if (previewAuth) {
      localStorage.removeItem(STORAGE_KEY)
      return
    }
    const userId = getActivePersistUserId()
    if (!userId) return
    localStorage.removeItem(userPersistStorageKey(userId))
  },
}