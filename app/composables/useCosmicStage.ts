import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import gsap from 'gsap'
import type { ChapterId } from '#shared/types/experience'

export interface CosmicStageController {
  mount: (canvas: HTMLCanvasElement) => void
  setChapter: (chapter: ChapterId) => void
  setHeartbeatCharge: (progress0to1: number) => void
  setCandleLit: (lit: boolean) => void
  setWindIntensity: (intensity0to1: number) => void
  setReducedMotion: (reduced: boolean) => void
  setPaused: (paused: boolean) => void
  launchFireworkBurst: (normalizedX?: number, normalizedY?: number) => void
  launchShootingStar: () => void
  dispose: () => void
}

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const ctx = c.getContext('2d')!
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.28, 'rgba(255,244,230,0.88)')
  grad.addColorStop(0.65, 'rgba(255,180,210,0.24)')
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 64, 64)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createFlameShape(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.065, 0.04),
    new THREE.Vector2(0.09, 0.11),
    new THREE.Vector2(0.06, 0.2),
    new THREE.Vector2(0.015, 0.29),
    new THREE.Vector2(0, 0.34),
  ]
  return new THREE.LatheGeometry(pts, 20)
}

export function createCosmicStage(options?: { reducedMotion?: boolean; isMobile?: boolean }): CosmicStageController {
  let renderer: THREE.WebGLRenderer | null = null
  let composer: EffectComposer | null = null
  let bloomPass: UnrealBloomPass | null = null
  let scene: THREE.Scene | null = null
  let camera: THREE.PerspectiveCamera | null = null
  let resizeObserver: ResizeObserver | null = null
  let timer: THREE.Timer | null = null

  const disposables: Array<{ dispose: () => void }> = []
  let activeChapter: ChapterId = 'heartbeat'
  let heartbeatCharge = 0
  let candleLit = false
  let windIntensity = 0
  let userReducedMotion = Boolean(options?.reducedMotion)
  let osReducedMotion = false
  let externallyPaused = false
  let animateFn: ((timestamp: number) => void) | null = null

  const pointer = { x: 0, y: 0 }
  let cakeGroup: THREE.Group | null = null
  let outerFlameMesh: THREE.Mesh | null = null
  let innerFlameMesh: THREE.Mesh | null = null
  let flameHaloSprite: THREE.Sprite | null = null
  let flameLight: THREE.PointLight | null = null
  let starsPoints: THREE.Points | null = null
  let starPosAttr: THREE.BufferAttribute | null = null
  let smokePoints: THREE.Points | null = null
  let smokePosAttr: THREE.BufferAttribute | null = null

  // Pre-allocated Rising Smoke Wisps pool (24 soft wisps)
  const SMOKE_COUNT = 24
  const sPos = new Float32Array(SMOKE_COUNT * 3)
  const sVel = new Float32Array(SMOKE_COUNT * 3)
  const sLife = new Float32Array(SMOKE_COUNT)
  let smokeCursor = 0

  let mq: MediaQueryList | null = null
  let onMqChange: ((e: MediaQueryListEvent) => void) | null = null
  let onPointerMove: ((e: PointerEvent) => void) | null = null
  let onVisibility: (() => void) | null = null

  const isReduced = () => userReducedMotion || osReducedMotion

  function spawnSmokeWisps() {
    for (let i = 0; i < 16; i++) {
      const idx = smokeCursor
      smokeCursor = (smokeCursor + 1) % SMOKE_COUNT
      const i3 = idx * 3
      sPos[i3] = (Math.random() - 0.5) * 0.14
      sPos[i3 + 1] = 1.05 + Math.random() * 0.1
      sPos[i3 + 2] = (Math.random() - 0.5) * 0.12
      sVel[i3] = (Math.random() - 0.5) * 0.25
      sVel[i3 + 1] = 0.65 + Math.random() * 0.55
      sVel[i3 + 2] = (Math.random() - 0.5) * 0.2
      sLife[idx] = 1
    }
  }

  function buildCake(spriteTex: THREE.CanvasTexture): THREE.Group {
    const group = new THREE.Group()

    const plateMat = new THREE.MeshStandardMaterial({ color: 0xfff5eb, roughness: 0.22, metalness: 0.25 })
    const tier1Mat = new THREE.MeshStandardMaterial({ color: 0xffd1e2, roughness: 0.52, metalness: 0.05 })
    const tier2Mat = new THREE.MeshStandardMaterial({ color: 0xffe8d6, roughness: 0.48, metalness: 0.05 })
    const tier3Mat = new THREE.MeshStandardMaterial({ color: 0xf7b2cc, roughness: 0.46, metalness: 0.08 })
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfffdf9, roughness: 0.35, metalness: 0.02 })
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf7cf78, roughness: 0.22, metalness: 0.8 })
    const berryMat = new THREE.MeshStandardMaterial({ color: 0xe63956, roughness: 0.28, metalness: 0.1 })
    const candleMat = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.38 })
    const candleStripeMat = new THREE.MeshStandardMaterial({ color: 0xff6b9d, roughness: 0.38 })
    const outerFlameMat = new THREE.MeshBasicMaterial({ color: 0xff9f43, transparent: true, opacity: 0.92 })
    const innerFlameMat = new THREE.MeshBasicMaterial({ color: 0xfff6cc })
    const haloMat = new THREE.SpriteMaterial({
      map: spriteTex,
      color: 0xffc86b,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })

    const plateGeo = new THREE.CylinderGeometry(1.75, 1.5, 0.14, 48)
    const plateRimGeo = new THREE.TorusGeometry(1.72, 0.035, 12, 48)
    const t1Geo = new THREE.CylinderGeometry(1.32, 1.36, 0.72, 48)
    const t2Geo = new THREE.CylinderGeometry(0.96, 1.0, 0.62, 48)
    const t3Geo = new THREE.CylinderGeometry(0.64, 0.68, 0.52, 48)
    const creamCap1 = new THREE.CylinderGeometry(1.34, 1.34, 0.08, 48)
    const creamCap2 = new THREE.CylinderGeometry(0.98, 0.98, 0.07, 48)
    const creamCap3 = new THREE.CylinderGeometry(0.66, 0.66, 0.06, 48)
    const dripGeo = new THREE.SphereGeometry(0.068, 12, 12)
    const beadGeo = new THREE.SphereGeometry(0.055, 10, 10)
    const berryGeo = new THREE.SphereGeometry(0.09, 14, 14)
    const candleGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.52, 20)
    const stripeGeo = new THREE.TorusGeometry(0.062, 0.013, 8, 20)
    const flameGeo = createFlameShape()

    disposables.push(
      plateMat, tier1Mat, tier2Mat, tier3Mat, creamMat, goldMat, berryMat, candleMat, candleStripeMat,
      outerFlameMat, innerFlameMat, haloMat,
      plateGeo, plateRimGeo, t1Geo, t2Geo, t3Geo, creamCap1, creamCap2, creamCap3,
      dripGeo, beadGeo, berryGeo, candleGeo, stripeGeo, flameGeo,
    )

    const plate = new THREE.Mesh(plateGeo, plateMat)
    plate.position.y = -0.95
    group.add(plate)

    const plateRim = new THREE.Mesh(plateRimGeo, goldMat)
    plateRim.rotation.x = Math.PI / 2
    plateRim.position.y = -0.89
    group.add(plateRim)

    const t1 = new THREE.Mesh(t1Geo, tier1Mat)
    t1.position.y = -0.53
    group.add(t1)

    const cap1 = new THREE.Mesh(creamCap1, creamMat)
    cap1.position.y = -0.15
    group.add(cap1)

    const t2 = new THREE.Mesh(t2Geo, tier2Mat)
    t2.position.y = 0.18
    group.add(t2)

    const cap2 = new THREE.Mesh(creamCap2, creamMat)
    cap2.position.y = 0.51
    group.add(cap2)

    const t3 = new THREE.Mesh(t3Geo, tier3Mat)
    t3.position.y = 0.78
    group.add(t3)

    const cap3 = new THREE.Mesh(creamCap3, creamMat)
    cap3.position.y = 1.05
    group.add(cap3)

    // Smooth Scalloped Cream Collar & Soft Teardrop Icing (flush against cake wall)
    const drips = new THREE.InstancedMesh(dripGeo, creamMat, 56)
    const m = new THREE.Matrix4()
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      const stretchY = i % 2 === 0 ? 1.85 : 1.05
      m.makeScale(1.15, stretchY, 0.85)
      m.setPosition(Math.cos(a) * 1.3, -0.19 - (stretchY > 1.2 ? 0.05 : 0), Math.sin(a) * 1.3)
      drips.setMatrixAt(i, m)
    }
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2
      const stretchY = i % 2 === 0 ? 1.7 : 1.0
      m.makeScale(1.0, stretchY, 0.8)
      m.setPosition(Math.cos(a) * 0.94, 0.47 - (stretchY > 1.2 ? 0.04 : 0), Math.sin(a) * 0.94)
      drips.setMatrixAt(24 + i, m)
    }
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2
      const stretchY = i % 2 === 0 ? 1.55 : 0.95
      m.makeScale(0.9, stretchY, 0.75)
      m.setPosition(Math.cos(a) * 0.63, 1.01 - (stretchY > 1.2 ? 0.035 : 0), Math.sin(a) * 0.63)
      drips.setMatrixAt(42 + i, m)
    }
    drips.instanceMatrix.needsUpdate = true
    disposables.push(drips)
    group.add(drips)

    // Gold Pearl Border
    const pearls = new THREE.InstancedMesh(beadGeo, goldMat, 36)
    const pm = new THREE.Matrix4()
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2
      pm.setPosition(Math.cos(a) * 1.36, -0.85, Math.sin(a) * 1.36)
      pearls.setMatrixAt(i, pm)
    }
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2
      pm.setPosition(Math.cos(a) * 0.99, -0.1, Math.sin(a) * 0.99)
      pearls.setMatrixAt(22 + i, pm)
    }
    pearls.instanceMatrix.needsUpdate = true
    disposables.push(pearls)
    group.add(pearls)

    // Top Berries Ring
    const berries = new THREE.InstancedMesh(berryGeo, berryMat, 6)
    const bm = new THREE.Matrix4()
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      bm.setPosition(Math.cos(a) * 0.42, 1.13, Math.sin(a) * 0.42)
      berries.setMatrixAt(i, bm)
    }
    berries.instanceMatrix.needsUpdate = true
    disposables.push(berries)
    group.add(berries)

    // Striped Candle
    const candle = new THREE.Mesh(candleGeo, candleMat)
    candle.position.y = 1.34
    group.add(candle)
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(stripeGeo, candleStripeMat)
      ring.rotation.x = Math.PI / 2 + 0.18
      ring.position.y = 1.18 + i * 0.14
      group.add(ring)
    }

    // Layered Teardrop Flame + Halo Sprite
    outerFlameMesh = new THREE.Mesh(flameGeo, outerFlameMat)
    outerFlameMesh.position.y = 1.63
    outerFlameMesh.scale.set(0.01, 0.01, 0.01)
    outerFlameMesh.visible = false
    group.add(outerFlameMesh)

    innerFlameMesh = new THREE.Mesh(flameGeo, innerFlameMat)
    innerFlameMesh.position.y = 1.64
    innerFlameMesh.scale.set(0.005, 0.005, 0.005)
    innerFlameMesh.visible = false
    group.add(innerFlameMesh)

    flameHaloSprite = new THREE.Sprite(haloMat)
    flameHaloSprite.position.y = 1.78
    flameHaloSprite.scale.set(1.15, 1.15, 1)
    group.add(flameHaloSprite)

    flameLight = new THREE.PointLight(0xffb454, 0, 14, 1.4)
    flameLight.position.set(0, 1.9, 0.35)
    group.add(flameLight)

    group.position.set(0, -1.1, 0)
    group.scale.set(0.01, 0.01, 0.01)
    group.visible = false
    return group
  }

  function setChapter(chapter: ChapterId) {
    activeChapter = chapter

    if (cakeGroup && camera) {
      if (chapter === 'candle') {
        const aspect = camera.aspect || 1
        const isNarrow = aspect < 0.85
        const targetScale = isNarrow ? 0.72 : 0.82
        const targetZ = isNarrow ? 7.9 : 6.1
        cakeGroup.visible = true
        gsap.to(cakeGroup.position, { y: isNarrow ? -0.32 : -0.28, duration: 1.05, ease: 'back.out(1.25)' })
        gsap.to(cakeGroup.scale, { x: targetScale, y: targetScale, z: targetScale, duration: 1.05, ease: 'back.out(1.25)' })
        gsap.to(camera.position, { x: 0, y: 0.68, z: targetZ, duration: 1.1, ease: 'power2.out' })
      } else {
        gsap.to(cakeGroup.scale, {
          x: 0.01,
          y: 0.01,
          z: 0.01,
          duration: 0.75,
          ease: 'power2.in',
          onComplete: () => {
            if (activeChapter !== 'candle' && cakeGroup) cakeGroup.visible = false
          },
        })
        gsap.to(camera.position, { x: 0, y: 0.2, z: 6.2, duration: 1.1, ease: 'power2.out' })
      }
    }
  }

  function setHeartbeatCharge(progress0to1: number) {
    heartbeatCharge = Math.max(0, Math.min(1, progress0to1))
  }

  function setCandleLit(lit: boolean) {
    const wasLit = candleLit
    candleLit = lit
    if (!outerFlameMesh || !innerFlameMesh || !flameLight) return
    if (lit) {
      outerFlameMesh.visible = true
      innerFlameMesh.visible = true
      gsap.to(outerFlameMesh.scale, { x: 1, y: 1.12, z: 1, duration: 0.55, ease: 'back.out(1.6)' })
      gsap.to(innerFlameMesh.scale, { x: 0.58, y: 0.72, z: 0.58, duration: 0.55, ease: 'back.out(1.6)' })
      if (flameHaloSprite) {
        gsap.to(flameHaloSprite.material, { opacity: 0.65, duration: 0.6 })
      }
      gsap.to(flameLight, { intensity: 4.2, duration: 0.7, ease: 'power2.out' })
    } else {
      if (wasLit) {
        spawnSmokeWisps()
      }
      gsap.to(outerFlameMesh.scale, {
        x: 0.01,
        y: 0.01,
        z: 0.01,
        duration: 0.28,
        onComplete: () => {
          if (!candleLit && outerFlameMesh) outerFlameMesh.visible = false
        },
      })
      gsap.to(innerFlameMesh.scale, {
        x: 0.005,
        y: 0.005,
        z: 0.005,
        duration: 0.28,
        onComplete: () => {
          if (!candleLit && innerFlameMesh) innerFlameMesh.visible = false
        },
      })
      if (flameHaloSprite) {
        gsap.to(flameHaloSprite.material, { opacity: 0, duration: 0.35 })
      }
      gsap.to(flameLight, { intensity: 0, duration: 0.4 })
    }
  }

  function setWindIntensity(intensity0to1: number) {
    windIntensity = Math.max(0, Math.min(1, intensity0to1))
  }

  function setReducedMotion(reduced: boolean) {
    userReducedMotion = reduced
  }

  function syncLoopState() {
    if (!renderer || !animateFn) return
    if (document.hidden || externallyPaused) {
      renderer.setAnimationLoop(null)
    } else {
      renderer.setAnimationLoop(animateFn)
    }
  }

  function setPaused(paused: boolean) {
    externallyPaused = paused
    syncLoopState()
  }

  function launchFireworkBurst() {}
  function launchShootingStar() {}

  function mount(canvas: HTMLCanvasElement) {
    if (renderer) return
    const width = canvas.clientWidth || window.innerWidth
    const height = canvas.clientHeight || window.innerHeight

    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12

    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', 'Bầu trời sao 3D lung linh và bánh sinh nhật ánh nến')

    scene = new THREE.Scene()

    camera = new THREE.PerspectiveCamera(54, width / height, 0.1, 100)
    camera.position.set(0, 0.2, 6.2)
    camera.lookAt(0, 0, 0)

    const ambient = new THREE.AmbientLight(0xead6f5, 0.85)
    const keyLight = new THREE.DirectionalLight(0xfff0f7, 1.15)
    keyLight.position.set(3, 6, 5)
    const rimLight = new THREE.DirectionalLight(0xff8fab, 0.75)
    rimLight.position.set(-4, 2, -4)
    scene.add(ambient, keyLight, rimLight)

    const spriteTex = createGlowSpriteTexture()
    disposables.push(spriteTex)

    // Starfield
    const starCount = options?.isMobile ? 1600 : 2800
    const starGeo = new THREE.BufferGeometry()
    const starPos = new Float32Array(starCount * 3)
    const starCol = new Float32Array(starCount * 3)
    const starPalette = [
      new THREE.Color('#fff8fa'),
      new THREE.Color('#f7cf78'),
      new THREE.Color('#ff9ebb'),
      new THREE.Color('#d6bcfa'),
    ]
    for (let i = 0; i < starCount; i++) {
      const i3 = i * 3
      starPos[i3] = (Math.random() - 0.5) * 34
      starPos[i3 + 1] = (Math.random() - 0.5) * 24
      starPos[i3 + 2] = -Math.random() * 28 - 1
      const c = starPalette[i % starPalette.length]!
      starCol[i3] = c.r
      starCol[i3 + 1] = c.g
      starCol[i3 + 2] = c.b
    }
    starPosAttr = new THREE.BufferAttribute(starPos, 3)
    starGeo.setAttribute('position', starPosAttr)
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3))
    const starMat = new THREE.PointsMaterial({
      size: 0.17,
      map: spriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    starsPoints = new THREE.Points(starGeo, starMat)
    disposables.push(starGeo, starMat)
    scene.add(starsPoints)

    cakeGroup = buildCake(spriteTex)
    scene.add(cakeGroup)

    // Smoke Wisps Points
    for (let i = 0; i < SMOKE_COUNT; i++) {
      sPos[i * 3 + 1] = -999
    }
    const smokeGeo = new THREE.BufferGeometry()
    smokePosAttr = new THREE.BufferAttribute(sPos, 3)
    smokeGeo.setAttribute('position', smokePosAttr)
    const smokeMat = new THREE.PointsMaterial({
      size: 0.42,
      map: spriteTex,
      color: 0xf4ecf7,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
    smokePoints = new THREE.Points(smokeGeo, smokeMat)
    disposables.push(smokeGeo, smokeMat)
    scene.add(smokePoints)

    composer = new EffectComposer(renderer)
    composer.addPass(new RenderPass(scene, camera))
    bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.62, 0.48, 0.82)
    composer.addPass(bloomPass)
    composer.addPass(new OutputPass())

    mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    osReducedMotion = mq.matches
    onMqChange = (e) => {
      osReducedMotion = e.matches
    }
    mq.addEventListener('change', onMqChange)

    onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1
      pointer.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    resizeObserver = new ResizeObserver((entries) => {
      if (!renderer || !camera || !composer) return
      const rect = entries[0]?.contentRect
      const w = rect?.width || canvas.clientWidth || window.innerWidth
      const h = rect?.height || canvas.clientHeight || window.innerHeight
      if (w <= 0 || h <= 0) return
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
      composer.setSize(w, h)
      bloomPass?.resolution.set(w, h)
    })
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement)
    }

    timer = new THREE.Timer()
    timer.connect(document)

    const animate = (timestamp: number) => {
      if (!timer || !composer || !scene || !camera) return
      timer.update(timestamp)
      const dt = Math.min(timer.getDelta(), 0.05)
      const elapsed = timer.getElapsed()
      const reduced = isReduced()

      if (starsPoints && starPosAttr && !reduced) {
        const warpSpeed = activeChapter === 'heartbeat' ? 0.35 + heartbeatCharge * 6 : 0.35
        const arr = starPosAttr.array as Float32Array
        for (let i = 2; i < arr.length; i += 3) {
          const nextZ = (arr[i] ?? 0) + dt * warpSpeed
          arr[i] = nextZ > 2 ? -28 : nextZ
        }
        starPosAttr.needsUpdate = true
        starsPoints.rotation.y += (pointer.x * 0.08 - starsPoints.rotation.y) * 0.04
        starsPoints.rotation.x += (-pointer.y * 0.05 - starsPoints.rotation.x) * 0.04
      }

      if (cakeGroup && cakeGroup.visible) {
        if (!reduced) {
          cakeGroup.rotation.y += dt * 0.25
        }
        if (candleLit && outerFlameMesh && innerFlameMesh && flameLight) {
          const bend = -windIntensity * 0.8 + Math.sin(elapsed * 22) * (0.045 + windIntensity * 0.22)
          const stretch = Math.max(0.45, 1.12 - windIntensity * 0.42 + Math.sin(elapsed * 13) * 0.06)
          outerFlameMesh.rotation.z = bend
          innerFlameMesh.rotation.z = bend * 0.85
          outerFlameMesh.scale.y = stretch
          flameLight.intensity = 4.0 + Math.sin(elapsed * 16) * 0.35
          if (flameHaloSprite) {
            const hs = 1.12 + Math.sin(elapsed * 8) * 0.1
            flameHaloSprite.scale.set(hs, hs, 1)
          }
        }
      }

      if (smokePoints && smokePosAttr) {
        let dirty = false
        for (let i = 0; i < SMOKE_COUNT; i++) {
          const life = sLife[i] ?? 0
          if (life <= 0) continue
          dirty = true
          const i3 = i * 3
          const curl = Math.sin(elapsed * 3.5 + i) * 0.18
          sPos[i3] = (sPos[i3] ?? 0) + ((sVel[i3] ?? 0) + curl) * dt
          sPos[i3 + 1] = (sPos[i3 + 1] ?? 0) + (sVel[i3 + 1] ?? 0.7) * dt
          sPos[i3 + 2] = (sPos[i3 + 2] ?? 0) + (sVel[i3 + 2] ?? 0) * dt
          const nextLife = Math.max(0, life - 0.55 * dt)
          sLife[i] = nextLife
          if (nextLife <= 0) {
            sPos[i3 + 1] = -999
          }
        }
        if (dirty) {
          smokePosAttr.needsUpdate = true
        }
      }

      composer.render()
    }

    animateFn = animate
    onVisibility = () => {
      syncLoopState()
    }
    document.addEventListener('visibilitychange', onVisibility)

    syncLoopState()
  }

  function dispose() {
    if (cakeGroup) {
      gsap.killTweensOf(cakeGroup.position)
      gsap.killTweensOf(cakeGroup.scale)
    }
    if (camera) gsap.killTweensOf(camera.position)
    if (outerFlameMesh) gsap.killTweensOf(outerFlameMesh.scale)
    if (innerFlameMesh) gsap.killTweensOf(innerFlameMesh.scale)
    if (flameHaloSprite) gsap.killTweensOf(flameHaloSprite.material)
    if (flameLight) gsap.killTweensOf(flameLight)
    if (onVisibility) document.removeEventListener('visibilitychange', onVisibility)
    if (onPointerMove) window.removeEventListener('pointermove', onPointerMove)
    if (mq && onMqChange) mq.removeEventListener('change', onMqChange)
    resizeObserver?.disconnect()
    timer?.dispose()
    renderer?.setAnimationLoop(null)
    animateFn = null
    composer?.dispose()
    disposables.forEach(d => d.dispose())
    renderer?.dispose()
    renderer = null
    composer = null
    bloomPass = null
    scene = null
    camera = null
    cakeGroup = null
    outerFlameMesh = null
    innerFlameMesh = null
    flameHaloSprite = null
    flameLight = null
    starsPoints = null
    starPosAttr = null
    smokePoints = null
    smokePosAttr = null
  }

  return {
    mount,
    setChapter,
    setHeartbeatCharge,
    setCandleLit,
    setWindIntensity,
    setReducedMotion,
    setPaused,
    launchFireworkBurst,
    launchShootingStar,
    dispose,
  }
}
