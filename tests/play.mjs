import { chromium } from 'playwright-core'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'

export const out = await mkdtemp(join(tmpdir(), 'parking-tests-'))
console.log('Test screenshots:', out)
export const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
const server = await createServer({
  server: { host: '127.0.0.1', port: 5198, strictPort: false },
  logLevel: 'error',
})
browser.on('disconnected', () => void server.close())
await server.listen()
const gameURL = new URL('?test', server.resolvedUrls.local[0])
export const errors = []
export async function pageFor(mobile = false) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    hasTouch: mobile,
    isMobile: mobile,
  })
  page.setDefaultTimeout(11000)
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) {
      console.log(m.text())
      if (m.type() === 'error') errors.push(m.text())
    }
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e)
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.goto(gameURL.href)
  await page.waitForFunction(() => window.simulation)
  return page
}
export async function shot(p, n, t = 400) {
  await p.waitForTimeout(t)
  await p.screenshot({ path: out + '/' + n + '.png', timeout: 20000 })
  console.log(
    n,
    await p.evaluate(() => {
      const { view, game } = window.simulation
      return [
        view.renderer.info.render.calls,
        view.renderer.info.render.triangles,
        view.time.toFixed(2),
        game.t.toFixed(2),
      ]
    }),
  )
}
