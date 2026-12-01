import { clerkFrontendApiProxy } from '@clerk/backend/proxy'
import type { IncomingMessage, ServerResponse } from 'http'
import type { VercelRequest, VercelResponse } from '@vercel/node'

const PROXY_PATH = '/_clerk'

const FORWARD_HEADERS = new Set([
  'accept',
  'accept-language',
  'authorization',
  'content-type',
  'cookie',
  'origin',
  'referer',
  'user-agent',
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-proto',
  'x-real-ip',
  'x-vercel-forwarded-for',
])

function publishableKey(): string | undefined {
  return process.env.CLERK_PUBLISHABLE_KEY ?? process.env.VITE_CLERK_PUBLISHABLE_KEY
}

function isLatin1(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    if (value.charCodeAt(i) > 255) return false
  }
  return true
}

function shouldForwardHeader(name: string): boolean {
  const lower = name.toLowerCase()
  if (lower === 'host') return false
  if (FORWARD_HEADERS.has(lower)) return true
  if (lower.startsWith('clerk-')) return true
  return false
}

function appendForwardedHeader(headers: Headers, name: string, value: string): void {
  if (!shouldForwardHeader(name) || !isLatin1(name) || !isLatin1(value)) return
  if (name.toLowerCase() === 'cookie') {
    headers.append(name, value)
    return
  }
  headers.set(name, value)
}

function buildProxyUrl(req: IncomingMessage, pathSuffix: string, search: string): string {
  const hostHeader = req.headers['x-forwarded-host'] ?? req.headers.host
  const host = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader
  const protoHeader = req.headers['x-forwarded-proto']
  const proto =
    (Array.isArray(protoHeader) ? protoHeader[0] : protoHeader)?.split(',')[0]?.trim() ?? 'https'
  const path = pathSuffix ? `${PROXY_PATH}/${pathSuffix}` : PROXY_PATH
  return `${proto}://${host}${path}${search}`
}

function pickHeader(req: IncomingMessage, ...names: string[]): string | undefined {
  for (const name of names) {
    const raw = req.headers[name]
    if (raw === undefined) continue
    const value = Array.isArray(raw) ? raw[0] : raw
    if (value) return value
  }
  return undefined
}

function pathFromOriginalUrl(originalUrl: string | undefined): { suffix: string; search: string } {
  if (!originalUrl) return { suffix: '', search: '' }
  try {
    const parsed = originalUrl.startsWith('http')
      ? new URL(originalUrl)
      : new URL(originalUrl, 'https://placeholder.local')
    if (!parsed.pathname.startsWith(`${PROXY_PATH}/`) && parsed.pathname !== PROXY_PATH) {
      return { suffix: '', search: '' }
    }
    const suffix =
      parsed.pathname === PROXY_PATH ? '' : parsed.pathname.slice(`${PROXY_PATH}/`.length)
    return { suffix, search: parsed.search }
  } catch {
    return { suffix: '', search: '' }
  }
}

function resolvePathAndSearch(req: VercelRequest): { pathSuffix: string; search: string } {
  const pathParam = req.query.path ?? req.query.clerkPath
  let pathSuffix = Array.isArray(pathParam)
    ? pathParam.join('/')
    : typeof pathParam === 'string'
      ? pathParam
      : ''

  const searchParams = new URLSearchParams()
  for (const [key, value] of Object.entries(req.query)) {
    if (key === 'path' || key === 'clerkPath') continue
    if (value === undefined) continue
    if (Array.isArray(value)) {
      for (const item of value) searchParams.append(key, item)
    } else {
      searchParams.append(key, String(value))
    }
  }
  let search = searchParams.toString() ? `?${searchParams.toString()}` : ''

  if (!pathSuffix) {
    const fromOriginal = pathFromOriginalUrl(
      pickHeader(req, 'x-vercel-original-url', 'x-original-url', 'x-matched-path'),
    )
    pathSuffix = fromOriginal.suffix
    if (!search && fromOriginal.search) search = fromOriginal.search
  }

  if (!pathSuffix && req.url?.startsWith('/_clerk')) {
    const parsed = new URL(req.url, 'https://placeholder.local')
    pathSuffix =
      parsed.pathname === PROXY_PATH ? '' : parsed.pathname.slice(`${PROXY_PATH}/`.length)
    if (!search && parsed.search) search = parsed.search
  }

  return { pathSuffix, search }
}

async function readRequestBody(
  req: IncomingMessage | VercelRequest,
): Promise<Uint8Array | undefined> {
  if (req.method === 'GET' || req.method === 'HEAD') return undefined

  const vercelReq = req as VercelRequest
  if (vercelReq.body !== undefined && vercelReq.body !== null) {
    if (Buffer.isBuffer(vercelReq.body)) return new Uint8Array(vercelReq.body)
    if (typeof vercelReq.body === 'string') return new Uint8Array(Buffer.from(vercelReq.body))
    return new Uint8Array(Buffer.from(JSON.stringify(vercelReq.body)))
  }

  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  if (chunks.length === 0) return undefined
  return new Uint8Array(Buffer.concat(chunks))
}

function buildForwardedHeaders(req: IncomingMessage): Headers {
  const headers = new Headers()
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue
    if (Array.isArray(value)) {
      for (const v of value) appendForwardedHeader(headers, key, v)
    } else {
      appendForwardedHeader(headers, key, value)
    }
  }
  return headers
}

async function proxyToClerk(
  req: IncomingMessage,
  pathSuffix: string,
  search: string,
): Promise<Response> {
  const url = buildProxyUrl(req, pathSuffix, search)
  const headers = buildForwardedHeaders(req)
  const body = await readRequestBody(req)

  const webReq = new Request(url, {
    method: req.method,
    headers,
    body: body ?? undefined,
  })

  return clerkFrontendApiProxy(webReq, {
    proxyPath: PROXY_PATH,
    publishableKey: publishableKey(),
    secretKey: process.env.CLERK_SECRET_KEY,
  })
}

async function sendWebResponse(res: ServerResponse, webRes: Response): Promise<void> {
  res.statusCode = webRes.status
  webRes.headers.forEach((value, key) => {
    if (key.toLowerCase() === 'set-cookie') {
      res.appendHeader(key, value)
    } else {
      res.setHeader(key, value)
    }
  })
  const body = Buffer.from(await webRes.arrayBuffer())
  res.end(body)
}

export async function handleClerkFapiProxy(
  req: IncomingMessage,
  res: ServerResponse,
  pathSuffix: string,
  search: string,
): Promise<void> {
  try {
    const webRes = await proxyToClerk(req, pathSuffix, search)
    await sendWebResponse(res, webRes)
  } catch (err) {
    console.error('clerk fapi proxy error', err)
    res.statusCode = 502
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: 'Clerk proxy failed' }))
  }
}

export async function handleClerkFapiProxyFromVercel(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  const { pathSuffix, search } = resolvePathAndSearch(req)
  await handleClerkFapiProxy(req, res, pathSuffix, search)
}