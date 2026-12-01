/**
 * PR screenshots: missing Clerk config gate and dashboard (preview auth mock).
 */
import { chromium } from 'playwright'
import { mkdir } from 'fs/promises'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const OUT = '/opt/cursor/artifacts'
const PORT = 43124

await mkdir(OUT, { recursive: true })

function run(cmd, args, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd: ROOT,
      env: { ...process.env, ...env },
      stdio: 'inherit',
    })
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited ${code}`))))
  })
}

function killPort(port) {
  return new Promise((resolve) => {
    const child = spawn('bash', ['-c', `lsof -ti:${port} | xargs -r kill -9`], {
      cwd: ROOT,
      stdio: 'ignore',
    })
    child.on('exit', () => resolve())
    child.on('error', () => resolve())
  })
}

async function startPreview(env) {
  await killPort(PORT)
  await new Promise((r) => setTimeout(r, 300))
  const proc = spawn(
    'npx',
    ['vite', 'preview', '--host', '127.0.0.1', '--strictPort', '--port', String(PORT)],
    { cwd: ROOT, env: { ...process.env, ...env }, stdio: 'pipe' },
  )
  proc.stdout?.on('data', (d) => process.stderr.write(d))
  proc.stderr?.on('data', (d) => process.stderr.write(d))
  await new Promise((r) => setTimeout(r, 3200))
  return proc
}

// Build without Clerk publishable key (config gate UI)
await run('npm', ['run', 'build'], { VITE_CLERK_PUBLISHABLE_KEY: '' })
let preview = await startPreview({})
const browser = await chromium.launch()
const page = await browser.newPage()
const base = `http://127.0.0.1:${PORT}`

await page.goto(base, { waitUntil: 'networkidle' })
await page.getByText('Configuration needed').waitFor({ timeout: 15000 })
await page.setViewportSize({ width: 1280, height: 800 })
await page.screenshot({ path: `${OUT}/graphite-sign-in-config.png`, fullPage: false })
preview.kill('SIGTERM')
await new Promise((r) => setTimeout(r, 500))

// Build with preview mock (dashboard without real Clerk session)
await run('npm', ['run', 'build'], {
  VITE_GRAPHITE_PREVIEW_AUTH: '1',
})
preview = await startPreview({ VITE_GRAPHITE_PREVIEW_AUTH: '1' })

await page.goto(base, { waitUntil: 'domcontentloaded' })
await page.waitForFunction(() => document.body?.innerText?.includes('Make things'), null, {
  timeout: 25000,
})
await page.setViewportSize({ width: 1440, height: 900 })
await page.waitForTimeout(400)
await page.screenshot({ path: `${OUT}/graphite-dashboard-signed-in.png`, fullPage: false })

await browser.close()
preview.kill('SIGTERM')

// Restore a normal production-shaped build for the branch
await run('npm', ['run', 'build'], { VITE_CLERK_PUBLISHABLE_KEY: '' })

console.log('Saved PR auth artifacts to', OUT)