import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { IncomingMessage, ServerResponse } from 'http'
import type { Plugin } from 'vite'
import { defineConfig, loadEnv } from 'vite'
import { handleClerkFapiProxy, matchClerkProxyRequest } from './server/clerk-proxy-handler.js'
import { handleSyncApi } from './server/handler.js'

function graphiteApiDevPlugin(): Plugin {
  return {
    name: 'graphite-api-dev',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '')
      for (const [key, value] of Object.entries(env)) {
        if (value !== undefined && process.env[key] === undefined) process.env[key] = value
      }
      server.middlewares.use((req, res, next) => {
        const full = req.url ?? ''
        const [url, search = ''] = full.split('?')
        const clerkProxy = url ? matchClerkProxyRequest(url) : null
        if (clerkProxy) {
          void handleClerkFapiProxy(
            req as IncomingMessage,
            res as ServerResponse,
            clerkProxy.suffix,
            search ? `?${search}` : '',
            clerkProxy.proxyPath,
          )
          return
        }
        if (!url?.startsWith('/api/')) return next()
        if (url === '/api/sync') {
          void handleSyncApi(req as IncomingMessage, res as ServerResponse)
          return
        }
        next()
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), graphiteApiDevPlugin()],
  server: {
    port: 43123,
    host: true,
  },
})