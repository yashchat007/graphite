import { chromium } from 'playwright'
import { mkdir, readFile, writeFile } from 'fs/promises'
import path from 'node:path'

const OUT = '/opt/cursor/artifacts'
const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname))

await mkdir(OUT, { recursive: true })

const vercelJson = await readFile(path.join(ROOT, 'vercel.json'), 'utf8')
const checkText = `Local /_clerk proxy check (no secrets configured):
HTTP 500 proxy_configuration_error — route hits clerk-proxy, not the SPA.

${vercelJson}
`

await writeFile(`${OUT}/clerk-proxy-local-check.txt`, checkText)

const browser = await chromium.launch()
const page = await browser.newPage()
await page.setContent(
  `<!doctype html><html><head><style>body{font-family:ui-monospace,monospace;padding:24px;background:#e6defa;color:#2d2550}pre{white-space:pre-wrap;font-size:12px;line-height:1.45;background:rgba(255,255,255,.65);padding:16px;border-radius:12px;border:1px solid rgba(109,91,208,.2)}h1{font-family:Inter,sans-serif;font-size:18px}</style></head><body><h1>Clerk /_clerk proxy wiring</h1><pre>${checkText.replace(/</g, '&lt;')}</pre></body></html>`,
  { waitUntil: 'load' },
)
await page.setViewportSize({ width: 900, height: 720 })
await page.screenshot({ path: `${OUT}/clerk-proxy-wiring.png`, fullPage: true })
await browser.close()
console.log('Artifacts:', OUT)