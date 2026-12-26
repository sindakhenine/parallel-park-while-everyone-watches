import { browser, pageFor, out, shot, errors } from './play.mjs'
import { interactions } from './physics.mjs'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
try {
  const p = await pageFor(process.argv.includes('mobile'))
  const mobile = p.viewportSize().width < 500
  const prefix = mobile ? 'm' : 'd'
  const key = async (k) => p.keyboard.press(k)
  const sim = (fn) => p.evaluate(fn)
  async function replay(inputs) {
    return p.evaluate((inputs) => {
      const { game: g, view: v } = window.simulation
      for (const [ticks, gas = 0, steer = 0, brake = false] of inputs) {
        for (let i = 0; i < ticks; i++) {
          g.step({ gas, steer, brake }, 1 / 120)
          if (i % 12 === 0 && !g.result) v.people.update(g, g.t, 0.1, false)
        }
        if (!g.result) v.draw(0.033)
      }
      return {
        x: g.car.x,
        z: g.car.z,
        yaw: g.angle,
        curb: g.curb,
        speed: g.speed,
        shame: g.shame,
        bumps: g.bumps,
        judging: g.judging,
        result: g.result,
        aligned: g.aligned,
      }
    }, inputs)
  }
  async function download(name) {
    const promise = p.waitForEvent('download')
    await p.click('#download')
    const file = await promise
    await file.saveAs(out + '/' + name + '.png')
    const bytes = await readFile(out + '/' + name + '.png')
    assert.equal(bytes.toString('ascii', 1, 4), 'PNG')
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1080, 1350])
  }
  async function fps() {
    const data = await p.evaluate(async () => {
      const gl = window.simulation.view.renderer.getContext()
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      const start = performance.now()
      let frames = 0
      while (performance.now() - start < 1800) {
        await new Promise((resolve) => requestAnimationFrame(resolve))
        frames++
      }
      return {
        renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        fps: (frames * 1000) / (performance.now() - start),
      }
    })
    console.log(data)
  }
  if (!mobile) await interactions(p)
  await shot(p, prefix + 'menu')
  for (const next of [1, 2, 0]) {
    await p.click('#next')
    assert.equal(await sim(() => window.simulation.game.level), next)
    if (next) await shot(p, prefix + 'menu' + next)
  }
  await p.click('#mute')
  assert(await p.locator('#mute').evaluate((b) => b.classList.contains('muted')))
  await p.click('#mute')
  await p.click('#help')
  await shot(p, prefix + 'instructions')
  await p.click('#resume')
  await p.click('#start')
  if (mobile) {
    const actions = await p.context().newCDPSession(p)
    const points = []
    for (const k of ['ArrowRight', 'ArrowDown']) {
      const { x, y, width, height } = await p.locator('[data-key="' + k + '"]').boundingBox()
      points.push({ x: x + width / 2, y: y + height / 2, id: points.length })
    }
    await actions.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points })
    await p.waitForTimeout(540)
    await shot(p, 'touchpress', 0)
    assert(await sim(() => window.simulation.game.steer < -0.2 && window.simulation.game.speed < -0.2))
    await actions.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await p.tap('#reset')
  } else {
    await p.keyboard.down('w')
    await p.keyboard.down('a')
    await p.waitForTimeout(530)
    assert(await sim(() => window.simulation.game.steer > 0.2 && window.simulation.game.speed > 0.2))
    await p.keyboard.up('w')
    await p.keyboard.up('a')
    await p.keyboard.down('Space')
    await p.waitForTimeout(400)
    assert(await sim(() => window.simulation.game.braking && window.simulation.game.speed === 0))
    await p.keyboard.up('Space')
    await key('r')
    await p.keyboard.down('ArrowDown')
    await p.keyboard.down('ArrowRight')
    await p.waitForTimeout(430)
    assert(
      await sim(
        () =>
          window.simulation.game.reverse &&
          window.simulation.game.steer < -0.2 &&
          window.simulation.view.hero.white.color.getHex() === 0xffffff,
      ),
    )
    await p.keyboard.up('ArrowDown')
    await p.keyboard.up('ArrowRight')
    await key('r')
  }
  for (let l = 0; l < 3; l++) {
    assert.equal(await sim(() => window.simulation.game.level), l)
    for (let mode = 0; mode < 3; mode++) {
      await shot(p, prefix + l + 'cam' + mode, mode ? 790 : 330)
      assert.equal(await sim(() => window.simulation.view.mode), mode)
      if (mobile) await p.tap('#camera')
      else await key('c')
    }
    await fps()
    await key('r')
    assert.equal(await sim(() => window.simulation.game.bumps), 0)
    const actions = [
      [
        [174, -1, -1],
        [179, -1, 1],
      ],
      [
        [176, -1, -1],
        [179, -1, 1],
      ],
      [
        [199, -1, -1],
        [156, -1, 1],
        [41, 0, 1, true],
        [62, 0, -1],
        [92, 1, -1],
      ],
    ][l]
    const state = await replay([...actions, [33, 0, 0, true]])
    console.log('aligned', state)
    assert(state.aligned && state.bumps === 0)
    await shot(p, prefix + l + 'green', 260)
    await p.locator('#report').waitFor({ state: 'visible' })
    await shot(p, prefix + l + 'report', 950)
    assert.equal(await sim(() => window.simulation.game.result), 'success')
    await download(prefix + l + 'card')
    if (l !== 2) await p.click('#continue')
  }
  await p.click('#retry')
  assert.equal(await sim(() => window.simulation.game.level), 2)
  let stalled = await replay([[820]])
  console.log('traffic', stalled)
  assert(stalled.shame >= 6 && stalled.judging > 0)
  await shot(p, prefix + 'taxi')
  await replay([[9800]])
  await shot(p, prefix + 'flee', 760)
  await p.locator('#report').waitFor({ state: 'visible' })
  await shot(p, prefix + 'fail', 950)
  assert(await sim(() => !window.simulation.view.taxiModel.visible))
  assert.equal(await p.textContent('#grade'), 'F-')
  await download(prefix + 'failcard')
  await key('r')
  await p.click('#help')
  await shot(p, prefix + 'pause')
  await p.click('#instructions .home')
  await p.click('#next')
  assert.equal(await sim(() => window.simulation.game.level), 0)
  await p.click('#start')
  const curb = await replay([[299, -1, -1]])
  console.log('curb', curb)
  assert(curb.shame >= 8 && curb.shame < 10)
  await shot(p, prefix + 'curb', 220)
  await key('r')
  const tap = await replay([
    [79, -1],
    [100, -1, -1],
    [214, -1, 1],
  ])
  console.log('tap', tap)
  assert(tap.bumps === 1 && tap.shame >= 15 && tap.speed > 0)
  await shot(p, prefix + 'tap', 220)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
