import { STORAGE_KEY } from './constants'

let activePersistUserId: string | null = null

export function setActivePersistUserId(userId: string | null) {
  activePersistUserId = userId
}

export function getActivePersistUserId(): string | null {
  return activePersistUserId
}

export function userPersistStorageKey(userId: string): string {
  return `${STORAGE_KEY}:${userId}`
}