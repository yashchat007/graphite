import { clerkFrontendApiProxy } from '@clerk/backend/proxy'
import type { IncomingMessage, ServerResponse } from 'http'
import type { VercelRequest, VercelResponse } from '@vercel/node'

const PROXY_PATH = '/_clerk'

function publishableKey(): string | undefined {
  return process.env.CLERK_PUBLISHABLE_KEY ?? process.env.VITE_CLERK_PUBLISHABLE_KEY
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

async function readRawBody(req: IncomingMessage): Promise<Buffer | undefined> {
  if (req.method === 'GET' || req.method === 'HEAD') return undefined
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  if (chunks.length === 0) return undefined
  return Buffer.concat(chunks)
}

async function proxyToClerk(req: IncomingMessage, pathSuffix: string, search: string): Promise<Response> {
  const url = buildProxyUrl(req, pathSuffix, search)
  const headers = new Headers()
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue
    if (Array.isArray(value)) {
      for (const v of value) headers.append(key, v)
    } else {
      headers.set(key, value)
    }
  }

  const body = await readRawBody(req)
  const webReq = new Request(url, {
    method: req.method,
    headers,
    body: body ? new Uint8Array(body) : undefined,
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
  const raw = req.query.path
  const pathSuffix = Array.isArray(raw) ? raw.join('/') : (raw ?? '')
  const search = req.url?.includes('?') ? req.url.slice(req.url.indexOf('?')) : ''
  await handleClerkFapiProxy(req, res, pathSuffix, search)
}