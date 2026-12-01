import { Redis } from '@upstash/redis'

export function userStateKey(userId: string): string {
  return `graphite:user:${userId}`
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