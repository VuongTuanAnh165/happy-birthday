import { describe, it, expect, vi } from 'vitest'
import { createThumbnailExtractor } from '../app/composables/useVideoThumbnails'

describe('createThumbnailExtractor', () => {
  it('extracts poster thumbnails sequentially with max 1 active decoder and skips failed videos', async () => {
    let activeLoaders = 0
    let maxConcurrent = 0

    const extractor = createThumbnailExtractor({
      captureFrame: async (src: string) => {
        activeLoaders++
        maxConcurrent = Math.max(maxConcurrent, activeLoaders)
        await new Promise(r => setTimeout(r, 5))
        activeLoaders--
        if (src.includes('bad.mp4')) {
          throw new Error('decode failed')
        }
        return `data:image/jpeg;base64,thumb-${src}`
      },
    })

    await extractor.extractAll([
      { id: 'vid-1', src: '/media/videos/1.mp4' },
      { id: 'vid-bad', src: '/media/videos/bad.mp4' },
      { id: 'vid-2', src: '/media/videos/2.mp4' },
    ])

    expect(maxConcurrent).toBe(1)
    expect(extractor.thumbnails.value['vid-1']).toBe('data:image/jpeg;base64,thumb-/media/videos/1.mp4')
    expect(extractor.thumbnails.value['vid-bad']).toBeUndefined()
    expect(extractor.thumbnails.value['vid-2']).toBe('data:image/jpeg;base64,thumb-/media/videos/2.mp4')
  })
})
