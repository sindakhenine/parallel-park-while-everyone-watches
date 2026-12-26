import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { ShuffleBags, groups, storageKey } from '../src/shuffle.ts'
import { createHash } from 'node:crypto'
const { parts } = JSON.parse(readFileSync(new URL('../src/cast.json', import.meta.url), 'utf8'))
const lines = JSON.parse(readFileSync(new URL('../src/lines.json', import.meta.url), 'utf8'))
assert.equal(new Set(lines).size, 32)
assert.equal(new Set(parts).size, 6)
assert.equal(parts.length, 32)
assert.deepEqual(
  Object.values(groups).flat(),
  Array.from({ length: 32 }, (_, i) => i + 1),
)
assert.deepEqual(
  Object.values(groups).map((pool) => pool.length),
  [20, 3, 6, 3],
)
const hashes = lines.map((_, i) =>
  createHash('sha256')
    .update(
      readFileSync(
        new URL('../public/audio/voices/' + String(i + 1).padStart(2, '0') + '.mp3', import.meta.url),
      ),
    )
    .digest('hex'),
)
assert.equal(new Set(hashes).size, 32)
let seed = 17
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
for (const rng of [random, () => 0, () => 0.999999]) {
  let data = ''
  const store = {
    getItem: () => data,
    setItem: (key, entry) => {
      assert.equal(key, storageKey)
      data = entry
    },
  }
  let bags = new ShuffleBags(parts, store, rng)
  const played = { bad: [], good: [], taxi: [], flee: [] }
  for (let n = 0; n < 100; n++) {
    // Overlap category cycles and repeatedly reconstruct the player as on page reload.
    for (let i = 0; i < 20; i++)
      for (const [group, ids] of Object.entries(groups)) {
        if (i >= ids.length) continue
        if (random() < 0.18) bags = new ShuffleBags(parts, store, rng)
        const before = data
        bags.play(group, () => false)
        assert.equal(data, before)
        const last = played[group].at(-1)
        bags.play(group, (id) => {
          assert(ids.includes(id))
          assert.notEqual(id, last)
          played[group].push(id)
          return true
        })
      }
    for (const [group, ids] of Object.entries(groups)) {
      const cycle = played[group].slice(-ids.length)
      assert.deepEqual(new Set(cycle), new Set(ids))
    }
  }
}
console.log(
  '32 distinct clips, six actors and 9600 successful plays across 1200 complete shuffle bags passed.',
)
