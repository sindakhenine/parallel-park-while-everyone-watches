import { browser, pageFor, out, errors } from './play.mjs'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const lines = JSON.parse(readFileSync(new URL('../src/lines.json', import.meta.url), 'utf8'))
try {
  const page = await pageFor()
  await page.click('#prev')
  await page.click('#start')
  await page.locator('#bubble[data-loaded="32"]').waitFor({ state: 'attached' })
  assert.deepEqual(
    await page.evaluate(() => [window.simulation.audio.ctx.state, window.simulation.speech.buffers.size]),
    ['running', 32],
  )
  await page.keyboard.down('d')
  await page.waitForTimeout(180)
  await page.keyboard.up('d')
  await page.locator('#bubble').waitFor({ state: 'visible' })
  await page.waitForFunction(() => window.simulation.game.t > 1.8)
  const status = () =>
    page.evaluate(() => {
      const { view, speech, audio } = window.simulation
      const caption = document.querySelector('#bubble')
      const id = Number(caption.dataset.line)
      const actor = view.people.people[Number(caption.dataset.speaker)]
      return {
        text: caption.textContent,
        id,
        visible: !caption.hidden,
        speaker: caption.dataset.speaker,
        match: speech.source?.buffer === speech.buffers.get(id),
        bounce: actor?.upper.position.y,
        head: actor?.head.rotation.z,
        gain: audio.master.gain.value,
        start: speech.active?.start,
      }
    })
  const first = await status()
  console.log(first)
  assert(first.visible && first.bounce && first.head && first.match && first.gain > 0.8)
  assert.equal(first.text, lines[first.id - 1])
  await page.click('#mute')
  await page.waitForTimeout(120)
  assert((await status()).gain < 0.01)
  await page.click('#mute')
  await page.waitForTimeout(130)
  assert((await status()).gain > 0.8)
  await page.evaluate(() => {
    window.simulation.speech.react('tap')
    window.simulation.speech.react('curb')
  })
  assert.equal((await status()).id, first.id)
  await page.waitForFunction(() => window.simulation.game.t > 3.1)
  await page.evaluate(() => window.simulation.speech.react('tap'))
  await page.waitForFunction(() => document.querySelector('#bubble').dataset.reason === 'tap')
  const second = await status()
  assert(
    second.match &&
      second.start - first.start >= 3.5 &&
      second.speaker !== first.speaker &&
      second.id !== first.id,
  )
  console.log(
    'Matching MP3, caption, head turn, bounce and mute passed. Seconds between lines:',
    second.start - first.start,
  )
  await page.evaluate(() => {
    window.simulation.game.shame = 100
  })
  await page.waitForFunction(() => document.querySelector('#bubble').dataset.reason === 'fail')
  const end = await status()
  assert(
    end.match &&
      end.start - second.start >= 3.5 &&
      end.id >= 30 &&
      end.id <= 32 &&
      end.text === lines[end.id - 1],
  )
  await page.waitForTimeout(350)
  await page.screenshot({ path: out + '/voiced-flee.png' })
  await page.keyboard.press('r')
  assert(
    await page.evaluate(() => !window.simulation.speech.source && document.querySelector('#bubble').hidden),
  )
  assert.deepEqual(errors, [])
  console.log('Queued flee reaction and immediate restart passed.')
} finally {
  await browser.close()
}
