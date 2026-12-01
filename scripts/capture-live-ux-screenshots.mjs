import { spawn } from 'node:child_process'
import { chromium } from 'playwright'

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4173'
const OUT = '/opt/cursor/artifacts'

function startPreview() {
  return spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173'], {
    cwd: new URL('..', import.meta.url).pathname,
    stdio: 'ignore',
    env: {
      ...process.env,
      VITE_GRAPHITE_PREVIEW_AUTH: '1',
    },
  })
}

async function waitForServer(ms = 15000) {
  const start = Date.now()
  while (Date.now() - start < ms) {
    try {
      const res = await fetch(BASE)
      if (res.ok) return
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error('preview server not ready')
}

async function snap(page, name) {
  await page.screenshot({ path: `${OUT}/live-ux-${name}.png` })
}

async function main() {
  const preview = startPreview()
  try {
    await waitForServer()
    const browser = await chromium.launch()
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } })

    await page.goto(`${BASE}/`, { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(800)
    await snap(page, 'app-loaded')

    await page.evaluate(() => {
      window.__graphiteUiTest?.openTaskEditor?.('seed-1')
    })
    await page.waitForTimeout(400)
    await snap(page, 'task-editor-open')
    await page.getByRole('button', { name: 'Cancel' }).click({ force: true })
    await page.waitForTimeout(250)
    await snap(page, 'task-editor-cancel-no-reopen')

    await page.evaluate(() => {
      window.__graphiteUiTest?.setFocusMode?.(false)
      const store = window.__graphiteUiTest
      if (store) {
        // Play path via DOM after reload state
      }
    })
    const playBtn = page.getByLabel('Load in focus timer').first()
    await playBtn.click({ force: true })
    await page.waitForTimeout(400)
    await snap(page, 'task-focus-highlight')

    await page.getByRole('button', { name: 'Upcoming' }).click()
    await page.waitForTimeout(200)
    await page.getByRole('button', { name: 'Today' }).click()
    await page.waitForTimeout(200)
    await snap(page, 'list-switch-no-empty-flash')

    await page.evaluate(() => window.__graphiteUiTest?.setSyncStatus?.('synced'))
    await page.waitForTimeout(200)
    await snap(page, 'sync-indicator-synced')

    await page.evaluate(() => window.__graphiteUiTest?.openCommandPalette?.())
    await page.waitForTimeout(300)
    await snap(page, 'command-palette-fast')

    await browser.close()
    console.log('screenshots saved under', OUT)
  } finally {
    preview.kill('SIGTERM')
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})