import { clerkFrontendApiProxy } from '@clerk/backend/proxy'
import type { IncomingMessage, ServerResponse } from 'http'
import type { VercelRequest, VercelResponse } from '@vercel/node'

export const CLERK_PROXY_PATHS = ['/__clerk', '/_clerk'] as const
export const CLERK_DEFAULT_PROXY_PATH = '/__clerk'

const INTERNAL_QUERY_KEYS = new Set(['path', 'clerkPath', 'clerkMount'])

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

function proxyPathFromMount(mount: unknown): string {
  if (mount === '_clerk') return '/_clerk'
  if (mount === '__clerk') return '/__clerk'
  return CLERK_DEFAULT_PROXY_PATH
}

export function filterClerkQuerySearch(search: string): string {
  if (!search || search === '?') return ''
  const raw = search.startsWith('?') ? search.slice(1) : search
  const params = new URLSearchParams(raw)
  for (const key of [...params.keys()]) {
    if (INTERNAL_QUERY_KEYS.has(key)) params.delete(key)
  }
  const filtered = params.toString()
  return filtered ? `?${filtered}` : ''
}

function buildProxyUrl(
  req: IncomingMessage,
  proxyPath: string,
  pathSuffix: string,
  search: string,
): string {
  const hostHeader = req.headers['x-forwarded-host'] ?? req.headers.host
  const host = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader
  const protoHeader = req.headers['x-forwarded-proto']
  const proto =
    (Array.isArray(protoHeader) ? protoHeader[0] : protoHeader)?.split(',')[0]?.trim() ?? 'https'
  const path = pathSuffix ? `${proxyPath}/${pathSuffix}` : proxyPath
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

function clerkPathFromUrl(url: string): {
  suffix: string
  search: string
  proxyPath: string
} | null {
  try {
    const parsed = url.startsWith('http')
      ? new URL(url)
      : new URL(url, 'https://placeholder.local')
    for (const proxyPath of CLERK_PROXY_PATHS) {
      if (parsed.pathname === proxyPath || parsed.pathname.startsWith(`${proxyPath}/`)) {
        const suffix =
          parsed.pathname === proxyPath
            ? ''
            : parsed.pathname.slice(`${proxyPath}/`.length)
        return {
          suffix,
          search: filterClerkQuerySearch(parsed.search),
          proxyPath,
        }
      }
    }
  } catch {
    return null
  }
  return null
}

function searchFromQueryObject(query: VercelRequest['query']): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (INTERNAL_QUERY_KEYS.has(key)) continue
    if (value === undefined) continue
    if (Array.isArray(value)) {
      for (const item of value) params.append(key, item)
    } else {
      params.append(key, String(value))
    }
  }
  const built = params.toString()
  return built ? `?${built}` : ''
}

function resolvePathSearchAndProxy(req: VercelRequest): {
  pathSuffix: string
  search: string
  proxyPath: string
} {
  let proxyPath = proxyPathFromMount(req.query.clerkMount)

  const pathParam = req.query.path ?? req.query.clerkPath
  let pathSuffix = Array.isArray(pathParam)
    ? pathParam.join('/')
    : typeof pathParam === 'string'
      ? pathParam
      : ''

  let search = searchFromQueryObject(req.query)

  const originalUrl = pickHeader(req, 'x-vercel-original-url', 'x-original-url', 'x-matched-path')
  const fromOriginal = originalUrl ? clerkPathFromUrl(originalUrl) : null
  if (fromOriginal) {
    pathSuffix = pathSuffix || fromOriginal.suffix
    proxyPath = fromOriginal.proxyPath
    if (!search && fromOriginal.search) search = fromOriginal.search
  }

  if (!pathSuffix && req.url) {
    const fromApiUrl = clerkPathFromUrl(req.url)
    if (fromApiUrl) {
      pathSuffix = fromApiUrl.suffix
      proxyPath = fromApiUrl.proxyPath
      if (!search && fromApiUrl.search) search = fromApiUrl.search
    }
  }

  return { pathSuffix, search, proxyPath }
}

function requestContentType(req: IncomingMessage): string {
  const raw = req.headers['content-type']
  const value = Array.isArray(raw) ? raw[0] : raw
  return value?.split(';')[0]?.trim().toLowerCase() ?? ''
}

export function encodeParsedBody(body: unknown, contentType: string): Uint8Array | undefined {
  if (body === undefined || body === null) return undefined
  if (Buffer.isBuffer(body)) return new Uint8Array(body)
  if (typeof body === 'string') return new Uint8Array(Buffer.from(body, 'utf8'))

  const ct = contentType.toLowerCase()
  if (typeof body === 'object' && !Array.isArray(body)) {
    const record = body as Record<string, unknown>
    if (ct.includes('application/x-www-form-urlencoded')) {
      const params = new URLSearchParams()
      for (const [key, value] of Object.entries(record)) {
        if (value === undefined || value === null) continue
        if (typeof value === 'string') params.append(key, value)
        else if (typeof value === 'number' || typeof value === 'boolean') params.append(key, String(value))
        else params.append(key, String(value))
      }
      return new Uint8Array(Buffer.from(params.toString(), 'utf8'))
    }
    if (ct.includes('application/json')) {
      return new Uint8Array(Buffer.from(JSON.stringify(body), 'utf8'))
    }
  }

  return undefined
}

async function readRequestBody(
  req: IncomingMessage | VercelRequest,
): Promise<Uint8Array | undefined> {
  if (req.method === 'GET' || req.method === 'HEAD') return undefined

  const chunks: Buffer[] = []
  try {
    for await (const chunk of req) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
    }
  } catch {
    /* Vercel may mark the stream consumed when body is parsed */
  }
  if (chunks.length > 0) {
    return new Uint8Array(Buffer.concat(chunks))
  }

  const vercelReq = req as VercelRequest
  if (vercelReq.body === undefined || vercelReq.body === null) return undefined

  return encodeParsedBody(vercelReq.body, requestContentType(req))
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
  proxyPath: string,
  pathSuffix: string,
  search: string,
): Promise<Response> {
  const url = buildProxyUrl(req, proxyPath, pathSuffix, search)
  const headers = buildForwardedHeaders(req)
  const body = await readRequestBody(req)

  const webReq = new Request(url, {
    method: req.method,
    headers,
    body: body ?? undefined,
  })

  return clerkFrontendApiProxy(webReq, {
    proxyPath,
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
  proxyPath: string = CLERK_DEFAULT_PROXY_PATH,
): Promise<void> {
  try {
    const webRes = await proxyToClerk(req, proxyPath, pathSuffix, search)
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
  const { pathSuffix, search, proxyPath } = resolvePathSearchAndProxy(req)
  await handleClerkFapiProxy(req, res, pathSuffix, search, proxyPath)
}

export function matchClerkProxyRequest(pathname: string): {
  proxyPath: string
  suffix: string
} | null {
  for (const proxyPath of CLERK_PROXY_PATHS) {
    if (pathname === proxyPath) return { proxyPath, suffix: '' }
    if (pathname.startsWith(`${proxyPath}/`)) {
      return { proxyPath, suffix: pathname.slice(`${proxyPath}/`.length) }
    }
  }
  return null
}