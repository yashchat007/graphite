const KEEP_HANDLE = 'yashchat007'

export function emailLocalPart(email: string): string {
  const at = email.indexOf('@')
  if (at <= 0) return email.toLowerCase()
  return email.slice(0, at).toLowerCase()
}

export function userMatchesKeepHandle(input: {
  username: string | null | undefined
  primaryEmail: string | null | undefined
}): boolean {
  if (input.username?.toLowerCase() === KEEP_HANDLE) return true
  if (input.primaryEmail && emailLocalPart(input.primaryEmail) === KEEP_HANDLE) return true
  return false
}

export function resolveKeepUserIdFromMatches(matchingUserIds: string[]): string | null {
  const unique = [...new Set(matchingUserIds)]
  if (unique.length !== 1) return null
  return unique[0]!
}

export function userStateKeysToClear(allUserStateKeys: string[], keepUserId: string): string[] {
  const keepKey = `graphite:user:${keepUserId}`
  return allUserStateKeys.filter((k) => k !== keepKey)
}

export function extractUserIdFromStateKey(key: string): string | null {
  const prefix = 'graphite:user:'
  if (!key.startsWith(prefix)) return null
  const id = key.slice(prefix.length)
  return id.length > 0 ? id : null
}