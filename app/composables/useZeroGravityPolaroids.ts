export interface PolaroidBody {
  index: number
  x: number
  y: number
  homeX: number
  homeY: number
  vx: number
  vy: number
  rotation: number
  rotSpeed: number
  phase: number
  paused: boolean
}

export interface PolaroidBounds {
  width: number
  height: number
  topSafe: number
  bottomSafe: number
  cardHalfW: number
  cardHalfH: number
}

export function createPolaroidBody(
  index: number,
  total: number,
  startX: number,
  startY: number,
  bounds?: Partial<PolaroidBounds>,
): PolaroidBody {
  const w = bounds?.width ?? 390
  const h = bounds?.height ?? 844
  const topSafe = bounds?.topSafe ?? 124
  const bottomSafe = bounds?.bottomSafe ?? 128
  const halfW = bounds?.cardHalfW ?? 53
  const halfH = bounds?.cardHalfH ?? 69

  const cols = w <= 640 ? 3 : 4
  const rows = Math.max(1, Math.ceil(total / cols))
  const col = index % cols
  const row = Math.floor(index / cols)

  const usableW = Math.max(120, w - halfW * 2 - 20)
  const usableH = Math.max(180, h - topSafe - bottomSafe - halfH * 2)
  const homeX = halfW + 10 + ((col + 0.5) / cols) * usableW + (Math.random() - 0.5) * 20
  const homeY = topSafe + halfH + ((row + 0.5) / rows) * usableH + (Math.random() - 0.5) * 20

  // Initial burst velocity launches cards cleanly outward into their sky grid zones
  const dx = homeX - startX
  const dy = homeY - startY
  const travelFrames = 11
  return {
    index,
    x: startX,
    y: startY,
    homeX,
    homeY,
    vx: dx / travelFrames,
    vy: dy / travelFrames,
    rotation: (Math.random() - 0.5) * 18,
    rotSpeed: (Math.random() - 0.5) * 0.2,
    phase: index * 1.15,
    paused: false,
  }
}

export function stepPolaroidBodies(
  bodies: PolaroidBody[],
  bounds: PolaroidBounds,
  dtSec: number,
  elapsedSec: number,
) {
  const frameScale = Math.min(dtSec * 60, 2.5)
  const minX = bounds.cardHalfW + 8
  const maxX = Math.max(minX + 10, bounds.width - bounds.cardHalfW - 8)
  const minY = bounds.topSafe + bounds.cardHalfH + 6
  const maxY = Math.max(minY + 10, bounds.height - bounds.bottomSafe - bounds.cardHalfH - 6)

  // Guide cards toward their distributed sky zone during initial bloom so they never stay clumped
  if (elapsedSec < 2.8) {
    for (const b of bodies) {
      if (b.paused) continue
      b.vx += (b.homeX - b.x) * 0.022 * frameScale
      b.vy += (b.homeY - b.y) * 0.022 * frameScale
    }
  }

  // Pairwise soft repulsion so cards stay legible with clear separation
  const minDistX = bounds.cardHalfW * 2.05
  const minDistY = bounds.cardHalfH * 1.85
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i]!
    if (a.paused) continue
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j]!
      if (b.paused) continue
      const dx = a.x - b.x
      const dy = a.y - b.y
      if (Math.abs(dx) < minDistX && Math.abs(dy) < minDistY) {
        const dist = Math.hypot(dx, dy) || 1
        const push = 0.28 * frameScale
        a.vx += (dx / dist) * push
        a.vy += (dy / dist) * push
        b.vx -= (dx / dist) * push
        b.vy -= (dy / dist) * push
      }
    }
  }

  for (const b of bodies) {
    if (b.paused) continue

    const speed = Math.hypot(b.vx, b.vy)
    if (speed > 0.5) {
      const damping = Math.pow(0.925, frameScale)
      b.vx *= damping
      b.vy *= damping
    }

    const swayX = Math.cos(elapsedSec * 0.75 + b.phase) * 0.12
    const swayY = Math.sin(elapsedSec * 0.95 + b.phase) * 0.12

    b.x += (b.vx + swayX) * frameScale
    b.y += (b.vy + swayY) * frameScale
    b.rotation += b.rotSpeed * frameScale

    if (b.rotation > 16) {
      b.rotation = 16
      b.rotSpeed *= -1
    } else if (b.rotation < -16) {
      b.rotation = -16
      b.rotSpeed *= -1
    }

    if (b.x < minX) {
      b.x = minX
      b.vx = Math.abs(b.vx) * 0.85
    } else if (b.x > maxX) {
      b.x = maxX
      b.vx = -Math.abs(b.vx) * 0.85
    }

    if (b.y < minY) {
      b.y = minY
      b.vy = Math.abs(b.vy) * 0.85
    } else if (b.y > maxY) {
      b.y = maxY
      b.vy = -Math.abs(b.vy) * 0.85
    }
  }
}
