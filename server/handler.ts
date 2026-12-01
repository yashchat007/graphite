import type { IncomingMessage, ServerResponse } from 'http'
import { documentFromClient, mergeDocuments } from '../shared/sync-merge.js'
import type { SyncDocument } from '../shared/sync-types.js'
import { assertClerkAuthorized } from './auth.js'
import { loadUserRemoteState, loadUserStoredDocument } from './load-pruned-state.js'
import {
  applySharedTodayNoteFromClient,
  attachSharedTodayNote,
  userDocWithoutTodayNote,
} from './shared-today-note.js'
import { checkSyncRateLimit } from './rate-limit.js'
import { redisConfigured, saveRemoteState } from './redis.js'

async function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (c) => chunks.push(Buffer.from(c)))
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

export async function handleSyncApi(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    res.statusCode = 204
    res.end()
    return
  }

  if (!redisConfigured()) {
    if (req.method === 'GET') {
      sendJson(res, 200, { localOnly: true, document: null })
      return
    }
    sendJson(res, 503, { localOnly: true, error: 'Sync storage not configured' })
    return
  }

  const auth = await assertClerkAuthorized(req.headers)
  if (!auth.ok) {
    sendJson(res, auth.status, auth.body)
    return
  }

  const allowed = await checkSyncRateLimit(auth.userId)
  if (!allowed) {
    sendJson(res, 429, { error: 'Too many sync requests. Try again in a minute.' })
    return
  }

  try {
    if (req.method === 'GET') {
      const document = await loadUserRemoteState(auth.userId)
      sendJson(res, 200, { localOnly: false, document })
      return
    }

    if (req.method === 'POST') {
      const raw = await readBody(req)
      const payload = JSON.parse(raw || '{}') as { document?: Partial<SyncDocument> }
      const clientDoc = documentFromClient(payload.document)
      const stored = await loadUserStoredDocument(auth.userId)
      const epoch = new Date(0).toISOString()
      const mergedUser = mergeDocuments(
        userDocWithoutTodayNote(stored),
        { ...clientDoc, todayNote: '', todayNoteUpdatedAt: epoch },
      )
      const shared = await applySharedTodayNoteFromClient(auth.userId, stored, {
        text: clientDoc.todayNote,
        updatedAt: clientDoc.todayNoteUpdatedAt,
      })
      await saveRemoteState(auth.userId, userDocWithoutTodayNote(mergedUser))
      const responseDoc = attachSharedTodayNote(mergedUser, shared)
      sendJson(res, 200, { localOnly: false, document: responseDoc })
      return
    }

    sendJson(res, 405, { error: 'Method not allowed' })
  } catch (err) {
    console.error('sync api error', err)
    sendJson(res, 500, { error: 'Sync failed' })
  }
}