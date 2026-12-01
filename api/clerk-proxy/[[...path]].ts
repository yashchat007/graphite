import type { VercelRequest, VercelResponse } from '@vercel/node'
import { handleClerkFapiProxyFromVercel } from '../../server/clerk-proxy-handler.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  await handleClerkFapiProxyFromVercel(req, res)
}