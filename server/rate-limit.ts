import { getRedis, redisConfigured } from './redis.js'

const SYNC_WINDOW_SEC = 60
const SYNC_MAX_REQUESTS = 120

export async function checkSyncRateLimit(userId: string): Promise<boolean> {
  if (!redisConfigured() || userId === 'local') return true

  const redis = getRedis()
  if (!redis) return true

  const key = `graphite:ratelimit:sync:${userId}`
  const count = await redis.incr(key)
  if (count === 1) {
    await redis.expire(key, SYNC_WINDOW_SEC)
  }
  return count <= SYNC_MAX_REQUESTS
}