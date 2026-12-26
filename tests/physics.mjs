import assert from 'node:assert/strict'

// Use the same TypeScript module and fixed timestep as the live game.
export async function interactions(page) {
  const checks = await page.evaluate(async () => {
    const { Drive, overlaps, streets } = await import('/parking/src/drive.ts')
    const rows = []
    for (let level = 0; level < streets.length; level++) {
      const g = new Drive(level)
      const advance = (ticks, gas = 0, steer = 0, brake = false) => {
        for (let i = 0; i < ticks; i++) {
          g.step({ gas, steer, brake }, 1 / 120)
          if (g.parked.some((b) => overlaps(g.car, b)) || (level && overlaps(g.car, g.taxi)))
            throw Error('Overlapping collision at ' + g.t)
        }
      }
      const reset = () => Object.assign(g, new Drive(level))
      advance(299 + (level === 2 ? 10 : 0), -1, -1)
      const curb = g.shame
      advance(155, 1, -1)
      const leftCurb = g.curb > 0.18
      reset()
      if (level === 0) {
        advance(79, -1)
        advance(100, -1, -1)
        advance(214, -1, 1)
      } else {
        advance(166, -1, -1)
        advance(level === 1 ? 209 : 193, -1, 1)
      }
      const collision = g.shame === 15 && g.shake > 0 && g.bumps === 1 && g.speed > 0
      const before = { ...g.car }
      advance(114, 1, 1)
      const recovery = Math.hypot(g.car.x - before.x, g.car.z - before.z)
      reset()
      advance(785)
      const honk = g.shame
      const flash = g.flash > 0
      reset()
      g.judging = g.spec.crowd
      advance(25000)
      const failed = g.result === 'fail' && g.shame === 100
      reset()
      g.car.x = -1.05
      g.car.z = 0
      advance(90)
      g.car.yaw = Math.PI / 9
      advance(1)
      const resetHold = g.held === 0 && !g.aligned
      g.car.yaw = 0
      advance(119)
      const early = g.result !== ''
      advance(2)
      const locked = g.result === 'success'
      const grades = []
      for (const t of [0, 24, 44, 68, 99]) {
        g.t = g.spec.par + t
        grades.push(g.grade)
      }
      rows.push({
        level,
        curb,
        leftCurb,
        collision,
        recovery,
        honk,
        flash,
        failed,
        resetHold,
        early,
        locked,
        grades,
      })
    }
    return rows
  })
  for (const row of checks) {
    console.log('Physics', row)
    assert.equal(row.curb, 8)
    assert(row.leftCurb && row.collision && row.recovery > 0.4)
    assert.equal(row.honk, row.level ? 6 : 0)
    assert.equal(row.flash, !!row.level)
    assert(row.failed && row.resetHold && !row.early && row.locked)
    assert.deepEqual(row.grades, ['S+', 'A', 'B', 'C', 'D-'])
  }
}
