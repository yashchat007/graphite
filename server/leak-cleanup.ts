import { createClerkClient } from '@clerk/backend'
import type { User } from '@clerk/backend'
import {
  extractUserIdFromStateKey,
  userMatchesKeepHandle,
  userStateKeysToClear,
} from './keep-user.js'
import {
  getRedis,
  loadLeakCleanupDone,
  listUserStateKeys,
  markLeakCleanupDone,
  userStateKey,
} from './redis.js'

export type LeakCleanupResult =
  | { ran: false; reason: 'already_done' | 'not_keep_user' | 'ambiguous_keep' | 'no_redis' }
  | { ran: true; keysFound: number; keysCleared: number }

function clerkPrimaryEmail(user: User): string | null {
  const primaryId = user.primaryEmailAddressId
  const primary = user.emailAddresses.find((e) => e.id === primaryId)
  return primary?.emailAddress ?? user.emailAddresses[0]?.emailAddress ?? null
}

function toKeepHandleInput(user: User) {
  return {
    username: user.username,
    primaryEmail: clerkPrimaryEmail(user),
  }
}

async function fetchClerkUser(userId: string): Promise<User | null> {
  const secretKey = process.env.CLERK_SECRET_KEY
  if (!secretKey) return null
  const client = createClerkClient({ secretKey })
  try {
    return await client.users.getUser(userId)
  } catch {
    return null
  }
}

export async function maybeRunLeakCleanup(requestUserId: string): Promise<LeakCleanupResult> {
  const redis = getRedis()
  if (!redis) return { ran: false, reason: 'no_redis' }

  if (await loadLeakCleanupDone()) {
    return { ran: false, reason: 'already_done' }
  }

  const requester = await fetchClerkUser(requestUserId)
  if (!requester || !userMatchesKeepHandle(toKeepHandleInput(requester))) {
    return { ran: false, reason: 'not_keep_user' }
  }

  const stateKeys = await listUserStateKeys()
  const redisUserIds = stateKeys
    .map(extractUserIdFromStateKey)
    .filter((id): id is string => Boolean(id))

  const matchingInRedis: string[] = []
  for (const id of redisUserIds) {
    const user = await fetchClerkUser(id)
    if (user && userMatchesKeepHandle(toKeepHandleInput(user))) {
      matchingInRedis.push(id)
    }
  }

  if (matchingInRedis.length > 1) {
    console.log('leak-cleanup', { skipped: true, keysFound: stateKeys.length, keysCleared: 0 })
    return { ran: false, reason: 'ambiguous_keep' }
  }
  if (matchingInRedis.length === 1 && matchingInRedis[0] !== requestUserId) {
    console.log('leak-cleanup', { skipped: true, keysFound: stateKeys.length, keysCleared: 0 })
    return { ran: false, reason: 'ambiguous_keep' }
  }

  const keepUserId = requestUserId
  const toDelete = userStateKeysToClear(stateKeys, keepUserId)
  let cleared = 0
  for (const key of toDelete) {
    if (key === userStateKey(keepUserId)) continue
    await redis.del(key)
    cleared += 1
  }

  await markLeakCleanupDone({ keysFound: stateKeys.length, keysCleared: cleared })
  console.log('leak-cleanup', { keysFound: stateKeys.length, keysCleared: cleared, skipped: false })
  return { ran: true, keysFound: stateKeys.length, keysCleared: cleared }
}