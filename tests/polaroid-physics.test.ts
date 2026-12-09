import { describe, it, expect } from 'vitest'
import { createPolaroidBody, stepPolaroidBodies } from '../app/composables/useZeroGravityPolaroids'

describe('Zero-Gravity Polaroid Sky Physics', () => {
  it('explodes radially, decelerates smoothly to ambient drift, and stays inside safe viewport bounds', () => {
    const bounds = { width: 390, height: 844, topSafe: 124, bottomSafe: 128, cardHalfW: 53, cardHalfH: 69 }
    const bodies = Array.from({ length: 9 }, (_, idx) => createPolaroidBody(idx, 9, 195, 405, bounds))
    const body = bodies[0]!

    expect(Math.hypot(body.vx, body.vy)).toBeGreaterThan(0.5)

    for (let i = 0; i < 240; i++) {
      stepPolaroidBodies(bodies, bounds, 1 / 60, i * 0.016)
    }

    const speedAfterSettle = Math.hypot(body.vx, body.vy)
    expect(speedAfterSettle).toBeLessThanOrEqual(2.2)
    for (const b of bodies) {
      expect(b.x).toBeGreaterThanOrEqual(bounds.cardHalfW)
      expect(b.x).toBeLessThanOrEqual(bounds.width - bounds.cardHalfW)
      expect(b.y).toBeGreaterThanOrEqual(bounds.topSafe + bounds.cardHalfH)
      expect(b.y).toBeLessThanOrEqual(bounds.height - bounds.bottomSafe - bounds.cardHalfH)
    }
    const xs = bodies.map(b => b.x)
    const ys = bodies.map(b => b.y)
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(150)
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(220)
  })
})
