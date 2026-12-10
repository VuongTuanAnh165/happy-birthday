import { ref, type Ref } from 'vue'

export interface VideoPreloaderOptions {
  fetchImpl?: typeof fetch
  createObjectUrl?: (blob: Blob) => string
  revokeObjectUrl?: (url: string) => void
  isSaveData?: () => boolean
}

export interface VideoPreloaderController {
  preloadedUrls: Ref<Record<string, string>>
  resolveSrc: (src: string) => string
  enqueue: (srcs: string[]) => void
  prioritize: (src: string) => void
  dispose: () => void
}

export function createVideoPreloader(options?: VideoPreloaderOptions): VideoPreloaderController {
  const preloadedUrls = ref<Record<string, string>>({})
  const queue: string[] = []
  let isWorking = false
  let disposed = false

  const fetchFn = options?.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch : undefined)
  const makeUrl =
    options?.createObjectUrl ??
    (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' ? URL.createObjectURL.bind(URL) : undefined)
  const freeUrl =
    options?.revokeObjectUrl ??
    (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function' ? URL.revokeObjectURL.bind(URL) : undefined)

  const checkSaveData =
    options?.isSaveData ??
    (() => {
      if (typeof navigator === 'undefined') return false
      const conn = (navigator as unknown as { connection?: { saveData?: boolean } }).connection
      return Boolean(conn?.saveData)
    })

  async function runWorker() {
    if (isWorking || disposed || !fetchFn || !makeUrl) return
    isWorking = true
    try {
      while (queue.length > 0 && !disposed) {
        const src = queue.shift()
        if (!src || preloadedUrls.value[src]) continue
        try {
          const res = await fetchFn(src)
          if (!res.ok) continue
          const rawBlob = await res.blob()
          if (disposed) break
          const typedBlob = rawBlob.type ? rawBlob : new Blob([rawBlob], { type: 'video/mp4' })
          const objectUrl = makeUrl(typedBlob)
          preloadedUrls.value = { ...preloadedUrls.value, [src]: objectUrl }
        } catch {
          // Ignore single preload failure so remaining videos still cache
        }
      }
    } finally {
      isWorking = false
    }
  }

  function enqueue(srcs: string[]) {
    if (disposed) return
    const limit = checkSaveData() ? 1 : srcs.length
    let added = 0
    for (const src of srcs) {
      if (!src || preloadedUrls.value[src] || queue.includes(src)) continue
      queue.push(src)
      added++
      if (added >= limit) break
    }
    void runWorker()
  }

  function prioritize(src: string) {
    if (disposed || !src || preloadedUrls.value[src]) return
    const idx = queue.indexOf(src)
    if (idx > 0) {
      queue.splice(idx, 1)
    }
    if (idx !== 0) {
      queue.unshift(src)
    }
    void runWorker()
  }

  function resolveSrc(src: string): string {
    return preloadedUrls.value[src] || src
  }

  function dispose() {
    disposed = true
    queue.length = 0
    if (freeUrl) {
      for (const url of Object.values(preloadedUrls.value)) {
        try {
          freeUrl(url)
        } catch {
          // Ignore revoke errors
        }
      }
    }
    preloadedUrls.value = {}
    if (sharedPreloader) {
      sharedPreloader = null
    }
  }

  return {
    preloadedUrls,
    resolveSrc,
    enqueue,
    prioritize,
    dispose,
  }
}

let sharedPreloader: VideoPreloaderController | null = null

export function useVideoPreloader(): VideoPreloaderController {
  if (!sharedPreloader) {
    sharedPreloader = createVideoPreloader()
  }
  return sharedPreloader
}
