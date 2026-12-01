import { Redis } from '@upstash/redis'

export function userStateKey(userId: string): string {
  return `graphite:user:${userId}`
}

export const LEAK_CLEANUP_META_KEY = 'graphite:meta:non-owner-redis-cleared:v1'

export type LeakCleanupMeta = {
  completedAt: string
  keysFound: number
  keysCleared: number
}

export function redisConfigured(): boolean {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN
  return Boolean(url && token)
}

export function getRedis(): Redis | null {
  if (!redisConfigured()) return null
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL!
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN!
  return new Redis({ url, token })
}

export async function loadRemoteState(userId: string): Promise<unknown | null> {
  const redis = getRedis()
  if (!redis) return null
  return redis.get(userStateKey(userId))
}

export async function saveRemoteState(userId: string, value: unknown): Promise<void> {
  const redis = getRedis()
  if (!redis) throw new Error('Redis not configured')
  await redis.set(userStateKey(userId), value)
}

export async function loadLeakCleanupDone(): Promise<boolean> {
  const redis = getRedis()
  if (!redis) return true
  const meta = await redis.get<LeakCleanupMeta>(LEAK_CLEANUP_META_KEY)
  return Boolean(meta?.completedAt)
}

export async function markLeakCleanupDone(stats: {
  keysFound: number
  keysCleared: number
}): Promise<void> {
  const redis = getRedis()
  if (!redis) throw new Error('Redis not configured')
  const meta: LeakCleanupMeta = {
    completedAt: new Date().toISOString(),
    keysFound: stats.keysFound,
    keysCleared: stats.keysCleared,
  }
  await redis.set(LEAK_CLEANUP_META_KEY, meta)
}

/** Lists `graphite:user:*` keys only — never meta or other prefixes. */
export async function listUserStateKeys(): Promise<string[]> {
  const redis = getRedis()
  if (!redis) return []
  const keys: string[] = []
  let cursor = 0
  const pattern = 'graphite:user:*'
  do {
    const [next, batch] = await redis.scan(cursor, { match: pattern, count: 100 })
    cursor = Number(next)
    keys.push(...batch)
  } while (cursor !== 0)
  return keys
}