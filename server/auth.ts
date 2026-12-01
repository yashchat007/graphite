import type { IncomingHttpHeaders } from 'http'
import { verifyToken } from '@clerk/backend'
import { redisConfigured } from './redis.js'

function readBearer(headers: IncomingHttpHeaders): string | undefined {
  const auth = headers.authorization
  if (typeof auth === 'string' && auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim()
  }
  return undefined
}

export type AuthResult =
  | { ok: true; userId: string }
  | { ok: false; status: number; body: object }

export async function assertClerkAuthorized(headers: IncomingHttpHeaders): Promise<AuthResult> {
  if (!redisConfigured()) {
    return { ok: true, userId: 'local' }
  }

  const secretKey = process.env.CLERK_SECRET_KEY
  if (!secretKey) {
    return {
      ok: false,
      status: 503,
      body: { error: 'Server missing CLERK_SECRET_KEY', localOnly: true },
    }
  }

  const token = readBearer(headers)
  if (!token) {
    return { ok: false, status: 401, body: { error: 'Sign in required' } }
  }

  try {
    const payload = await verifyToken(token, { secretKey })
    const userId = payload.sub
    if (!userId) {
      return { ok: false, status: 401, body: { error: 'Invalid session' } }
    }
    return { ok: true, userId }
  } catch {
    return { ok: false, status: 401, body: { error: 'Invalid session' } }
  }
}