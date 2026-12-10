export interface VideoPoolAcquireOptions {
  unmuted?: boolean
}

export interface VideoPoolAcquireResult {
  needsTapToPlay: boolean
  mutedFallback: boolean
}

export interface VideoPoolController {
  acquire: (
    id: string,
    el: HTMLVideoElement,
    src: string,
    options?: VideoPoolAcquireOptions,
  ) => Promise<VideoPoolAcquireResult>
  release: (id: string) => void
  releaseAll: () => void
  activeIds: () => string[]
}

interface PoolEntry {
  id: string
  el: HTMLVideoElement
  src: string
  cleanupGuards: () => void
}

function attachFullscreenGuards(el: HTMLVideoElement): () => void {
  const onBeginFullscreen = (e: Event) => {
    e.preventDefault()
    try {
      ;(el as unknown as { webkitExitFullscreen?: () => void }).webkitExitFullscreen?.()
    } catch {
      // Ignore WebKit errors
    }
  }

  const onPresentationMode = () => {
    const vid = el as unknown as {
      webkitPresentationMode?: string
      webkitSetPresentationMode?: (mode: string) => void
    }
    if (vid.webkitPresentationMode === 'fullscreen') {
      try {
        vid.webkitSetPresentationMode?.('inline')
      } catch {
        // Ignore
      }
    }
  }

  el.addEventListener('webkitbeginfullscreen', onBeginFullscreen)
  el.addEventListener('webkitpresentationmodechanged', onPresentationMode)

  return () => {
    el.removeEventListener('webkitbeginfullscreen', onBeginFullscreen)
    el.removeEventListener('webkitpresentationmodechanged', onPresentationMode)
  }
}

function configureSafeInlineAttrs(el: HTMLVideoElement, unmuted: boolean) {
  el.loop = true
  el.controls = false
  el.playsInline = true
  el.preload = 'auto'
  el.defaultMuted = !unmuted
  el.muted = !unmuted
  el.setAttribute('playsinline', '')
  el.setAttribute('webkit-playsinline', '')
  el.setAttribute('disablePictureInPicture', '')
  el.setAttribute('disableRemotePlayback', '')
  el.setAttribute('x-webkit-airplay', 'deny')
  if (!unmuted) {
    el.setAttribute('muted', '')
  } else {
    el.removeAttribute('muted')
  }
}

function detachVideo(entry: PoolEntry) {
  entry.cleanupGuards()
  try {
    entry.el.pause()
    entry.el.removeAttribute('src')
    entry.el.load()
  } catch {
    // Safe guard for detached DOM nodes
  }
}

export function createVideoPool(maxConcurrent = 2): VideoPoolController {
  const entries: PoolEntry[] = []

  function release(id: string) {
    const idx = entries.findIndex(e => e.id === id)
    if (idx === -1) return
    const [removed] = entries.splice(idx, 1)
    if (removed) {
      detachVideo(removed)
    }
  }

  function releaseAll() {
    while (entries.length > 0) {
      const item = entries.shift()
      if (item) detachVideo(item)
    }
  }

  async function acquire(
    id: string,
    el: HTMLVideoElement,
    src: string,
    options?: VideoPoolAcquireOptions,
  ): Promise<VideoPoolAcquireResult> {
    const unmuted = Boolean(options?.unmuted)
    const existingIdx = entries.findIndex(e => e.id === id)
    if (existingIdx !== -1) {
      const [existing] = entries.splice(existingIdx, 1)
      if (existing) {
        if (existing.el !== el) {
          existing.cleanupGuards()
          existing.el = el
          existing.cleanupGuards = attachFullscreenGuards(el)
        }
        entries.push(existing)
      }
    } else {
      while (entries.length >= maxConcurrent) {
        const oldest = entries.shift()
        if (oldest) detachVideo(oldest)
      }
      entries.push({
        id,
        el,
        src,
        cleanupGuards: attachFullscreenGuards(el),
      })
    }

    configureSafeInlineAttrs(el, unmuted)
    if (el.getAttribute('src') !== src) {
      el.setAttribute('src', src)
      el.src = src
    }

    try {
      await el.play()
      return { needsTapToPlay: false, mutedFallback: false }
    } catch {
      if (unmuted) {
        // Mobile Safari / WebViews often block unmuted autoplay after async transitions;
        // fall back to muted playback immediately so the video starts moving with zero freeze.
        configureSafeInlineAttrs(el, false)
        try {
          await el.play()
          return { needsTapToPlay: false, mutedFallback: true }
        } catch {
          return { needsTapToPlay: true, mutedFallback: false }
        }
      }
      return { needsTapToPlay: true, mutedFallback: false }
    }
  }

  return {
    acquire,
    release,
    releaseAll,
    activeIds: () => entries.map(e => e.id),
  }
}

let sharedPool: VideoPoolController | null = null

export function useVideoPool(): VideoPoolController {
  if (!sharedPool) {
    sharedPool = createVideoPool(2)
  }
  return sharedPool
}
