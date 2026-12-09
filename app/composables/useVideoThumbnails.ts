import { ref, type Ref } from 'vue'

export interface VideoThumbInput {
  id: string
  src: string
}

export interface ThumbnailExtractorOptions {
  captureFrame?: (src: string) => Promise<string>
}

async function captureBrowserVideoFrame(src: string): Promise<string> {
  if (typeof document === 'undefined') return ''

  return await new Promise<string>((resolve, reject) => {
    const video = document.createElement('video')
    video.muted = true
    video.defaultMuted = true
    video.playsInline = true
    video.preload = 'auto'
    video.crossOrigin = 'anonymous'
    video.setAttribute('muted', '')
    video.setAttribute('playsinline', '')
    video.setAttribute('webkit-playsinline', '')

    let done = false
    const cleanup = () => {
      try {
        video.pause()
        video.removeAttribute('src')
        video.load()
      } catch {
        // Ignore cleanup errors
      }
    }

    const finish = (ok: boolean, dataUrl = '') => {
      if (done) return
      done = true
      clearTimeout(timer)
      cleanup()
      if (ok && dataUrl) resolve(dataUrl)
      else reject(new Error('Thumbnail capture failed'))
    }

    const timer = setTimeout(() => finish(false), 2500)

    const drawFrame = () => {
      try {
        if (!video.videoWidth || !video.videoHeight) {
          finish(false)
          return
        }
        const targetW = 240
        const targetH = Math.max(140, Math.round((video.videoHeight / video.videoWidth) * targetW))
        const canvas = document.createElement('canvas')
        canvas.width = targetW
        canvas.height = targetH
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          finish(false)
          return
        }
        ctx.drawImage(video, 0, 0, targetW, targetH)
        finish(true, canvas.toDataURL('image/jpeg', 0.78))
      } catch {
        finish(false)
      }
    }

    video.addEventListener(
      'loadeddata',
      () => {
        if (video.duration && Number.isFinite(video.duration) && video.duration > 0.45) {
          try {
            video.currentTime = Math.min(0.35, video.duration * 0.15)
            return
          } catch {
            // Draw current frame below
          }
        }
        drawFrame()
      },
      { once: true },
    )

    video.addEventListener('seeked', drawFrame, { once: true })
    video.addEventListener('error', () => finish(false), { once: true })
    video.src = src
    video.load()
  })
}

export function createThumbnailExtractor(options?: ThumbnailExtractorOptions): {
  thumbnails: Ref<Record<string, string>>
  extractAll: (videos: VideoThumbInput[]) => Promise<void>
} {
  const thumbnails = ref<Record<string, string>>({})
  const captureFn = options?.captureFrame ?? captureBrowserVideoFrame
  let isRunning = false

  async function extractAll(videos: VideoThumbInput[]) {
    if (isRunning) return
    isRunning = true
    try {
      for (const item of videos) {
        if (thumbnails.value[item.id]) continue
        try {
          const dataUrl = await captureFn(item.src)
          if (dataUrl) {
            thumbnails.value = { ...thumbnails.value, [item.id]: dataUrl }
          }
        } catch {
          // Gracefully skip undecodable video so queue continues cleanly
        }
      }
    } finally {
      isRunning = false
    }
  }

  return {
    thumbnails,
    extractAll,
  }
}

let sharedExtractor: ReturnType<typeof createThumbnailExtractor> | null = null

export function useVideoThumbnails() {
  if (!sharedExtractor) {
    sharedExtractor = createThumbnailExtractor()
  }
  return sharedExtractor
}
