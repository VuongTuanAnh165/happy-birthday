<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps<{
  reducedMotion?: boolean
}>()

interface TrailParticle {
  x: number
  y: number
  lastX: number
  lastY: number
  vx: number
  vy: number
  life: number
  decay: number
  color: string
  size: number
  gravity: number
  drag: number
}

interface Rocket {
  x: number
  y: number
  lastX: number
  lastY: number
  vx: number
  vy: number
  targetY: number
  color: string
}

interface Comet {
  x: number
  y: number
  vx: number
  vy: number
  life: number
}

const canvasRef = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null
let width = 0
let height = 0
let rafId: number | null = null
let celebrationTimer: ReturnType<typeof setTimeout> | null = null
let celebrating = false
let startAtMs = 0

let particles: TrailParticle[] = []
let rockets: Rocket[] = []
let comets: Comet[] = []

const PALETTE = [
  '#ff6b9d',
  '#f7cf78',
  '#ffb8d0',
  '#d6bcfa',
  '#ffe599',
  '#ff85a1',
]

function resize() {
  const canvas = canvasRef.value
  if (!canvas) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  width = window.innerWidth
  height = window.innerHeight
  canvas.width = Math.floor(width * dpr)
  canvas.height = Math.floor(height * dpr)
  ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
}

function createBurst(x: number, y: number, count = 95) {
  if (props.reducedMotion) return
  const maxParticles = width <= 768 ? 340 : 620
  if (particles.length > maxParticles) return

  const baseColor = PALETTE[Math.floor(Math.random() * PALETTE.length)]!
  const accentColor = PALETTE[Math.floor(Math.random() * PALETTE.length)]!

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25
    const speed = 1.8 + Math.random() * 6.8
    particles.push({
      x,
      y,
      lastX: x,
      lastY: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      decay: 0.008 + Math.random() * 0.011,
      color: i % 3 === 0 ? accentColor : baseColor,
      size: 1.4 + Math.random() * 2.2,
      gravity: 0.055,
      drag: 0.962,
    })
  }
  ensureLoop()
}

function launchRocket(xRatio = 0.2 + Math.random() * 0.6, yRatio = 0.2 + Math.random() * 0.28) {
  if (props.reducedMotion) return
  const x = width * xRatio
  const startY = height * 0.95
  const targetY = height * yRatio
  rockets.push({
    x,
    y: startY,
    lastX: x,
    lastY: startY,
    vx: (Math.random() - 0.5) * 1.4,
    vy: -(9.5 + Math.random() * 3.5),
    targetY,
    color: PALETTE[Math.floor(Math.random() * PALETTE.length)]!,
  })
  ensureLoop()
}

function burst(xRatio = 0.5, yRatio = 0.32) {
  createBurst(width * xRatio, height * yRatio, width <= 768 ? 85 : 130)
}

function launchShootingStar() {
  if (props.reducedMotion) return
  comets.push({
    x: -40,
    y: height * 0.14,
    vx: Math.max(12, width * 0.016),
    vy: Math.max(3.5, height * 0.005),
    life: 1,
  })
  ensureLoop()
}

function scheduleCelebration() {
  if (!celebrating || props.reducedMotion) return
  const elapsed = (Date.now() - startAtMs) / 1000
  const delay = elapsed < 9 ? 1100 + Math.random() * 650 : elapsed < 25 ? 2100 + Math.random() * 1100 : 3800 + Math.random() * 2200

  celebrationTimer = setTimeout(() => {
    if (!celebrating) return
    if (!document.hidden) {
      const count = elapsed < 8 ? 2 : 1
      for (let i = 0; i < count; i++) {
        launchRocket(0.15 + Math.random() * 0.7, 0.16 + Math.random() * 0.32)
      }
    }
    scheduleCelebration()
  }, delay)
}

function startCelebration() {
  celebrating = true
  startAtMs = Date.now()
  if (celebrationTimer) clearTimeout(celebrationTimer)
  burst(0.5, 0.3)
  setTimeout(() => celebrating && burst(0.28, 0.25), 350)
  setTimeout(() => celebrating && burst(0.72, 0.28), 650)
  scheduleCelebration()
}

function stopCelebration() {
  celebrating = false
  if (celebrationTimer) {
    clearTimeout(celebrationTimer)
    celebrationTimer = null
  }
}

function ensureLoop() {
  if (rafId === null) {
    rafId = requestAnimationFrame(tick)
  }
}

function tick() {
  if (!ctx) {
    rafId = null
    return
  }

  ctx.clearRect(0, 0, width, height)
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'

  const nextRockets: Rocket[] = []
  for (const r of rockets) {
    ctx.beginPath()
    ctx.moveTo(r.lastX, r.lastY)
    ctx.lineTo(r.x, r.y)
    ctx.strokeStyle = r.color
    ctx.lineWidth = 2.6
    ctx.globalAlpha = 0.92
    ctx.stroke()

    r.lastX = r.x
    r.lastY = r.y
    r.x += r.vx
    r.y += r.vy
    r.vy *= 0.985

    if (r.y <= r.targetY || r.vy > -2) {
      createBurst(r.x, r.y, width <= 768 ? 78 : 115)
    } else {
      nextRockets.push(r)
    }
  }
  rockets = nextRockets

  const nextComets: Comet[] = []
  for (const c of comets) {
    ctx.beginPath()
    ctx.moveTo(c.x - c.vx * 4.5, c.y - c.vy * 4.5)
    ctx.lineTo(c.x, c.y)
    ctx.strokeStyle = '#fff5cc'
    ctx.lineWidth = 3.2
    ctx.globalAlpha = c.life
    ctx.stroke()

    for (let s = 0; s < 3; s++) {
      particles.push({
        x: c.x,
        y: c.y,
        lastX: c.x,
        lastY: c.y,
        vx: -c.vx * 0.12 + (Math.random() - 0.5) * 1.4,
        vy: -c.vy * 0.12 + (Math.random() - 0.5) * 1.4,
        life: 0.9,
        decay: 0.02 + Math.random() * 0.015,
        color: s === 0 ? '#ff9ebb' : '#f7cf78',
        size: 1.5 + Math.random() * 1.5,
        gravity: 0.015,
        drag: 0.97,
      })
    }

    c.x += c.vx
    c.y += c.vy
    c.life -= 0.012
    if (c.life > 0 && c.x < width + 100 && c.y < height + 100) {
      nextComets.push(c)
    }
  }
  comets = nextComets

  const nextParticles: TrailParticle[] = []
  for (const p of particles) {
    ctx.beginPath()
    ctx.moveTo(p.lastX, p.lastY)
    ctx.lineTo(p.x, p.y)
    ctx.strokeStyle = p.color
    ctx.lineWidth = p.size
    ctx.globalAlpha = Math.max(0, p.life)
    ctx.stroke()

    p.lastX = p.x
    p.lastY = p.y
    p.x += p.vx
    p.y += p.vy
    p.vy += p.gravity
    p.vx *= p.drag
    p.vy *= p.drag
    p.life -= p.decay

    if (p.life > 0) {
      nextParticles.push(p)
    }
  }
  particles = nextParticles
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = 1

  if (particles.length > 0 || rockets.length > 0 || comets.length > 0) {
    rafId = requestAnimationFrame(tick)
  } else {
    rafId = null
    ctx.clearRect(0, 0, width, height)
  }
}

onMounted(() => {
  resize()
  window.addEventListener('resize', resize, { passive: true })
})

onBeforeUnmount(() => {
  stopCelebration()
  if (rafId !== null) cancelAnimationFrame(rafId)
  window.removeEventListener('resize', resize)
})

defineExpose({
  startCelebration,
  stopCelebration,
  burst,
  launchShootingStar,
})
</script>

<template>
  <canvas
    ref="canvasRef"
    class="fireworks-backdrop pointer-events-none fixed inset-0 z-10 block h-full w-full"
    aria-hidden="true"
  />
</template>
