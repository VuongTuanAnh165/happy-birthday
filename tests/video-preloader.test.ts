import { describe, it, expect, vi } from 'vitest'
import { createVideoPreloader } from '../app/composables/useVideoPreloader'

describe('createVideoPreloader', () => {
  it('preloads sequentially, prioritizes hovered video, resolves Blob URLs, and revokes on dispose', async () => {
    const order: string[] = []
    let releaseFirst: (() => void) | null = null
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = String(input)
      order.push(url)
      if (url === '/media/videos/1.mp4' && releaseFirst === null) {
        await new Promise<void>((resolve) => {
          releaseFirst = resolve
        })
      }
      return new Response(new Blob(['mp4'], { type: 'video/mp4' }), { status: 200 })
    }) as unknown as typeof fetch

    const revokeMock = vi.fn()
    let seq = 0
    const preloader = createVideoPreloader({
      fetchImpl: fetchMock,
      createObjectUrl: () => `blob:test-${++seq}`,
      revokeObjectUrl: revokeMock,
      isSaveData: () => false,
    })

    preloader.enqueue(['/media/videos/1.mp4', '/media/videos/2.mp4', '/media/videos/3.mp4'])
    // Prioritize 3.mp4 ahead of 2.mp4 while 1.mp4 is in flight
    preloader.prioritize('/media/videos/3.mp4')
    expect(preloader.resolveSrc('/media/videos/3.mp4')).toBe('/media/videos/3.mp4')

    releaseFirst?.()
    await vi.waitFor(() => {
      expect(preloader.resolveSrc('/media/videos/2.mp4')).toBe('blob:test-3')
    })

    expect(order).toEqual(['/media/videos/1.mp4', '/media/videos/3.mp4', '/media/videos/2.mp4'])
    expect(preloader.resolveSrc('/media/videos/1.mp4')).toBe('blob:test-1')
    expect(preloader.resolveSrc('/media/videos/3.mp4')).toBe('blob:test-2')

    preloader.dispose()
    expect(revokeMock).toHaveBeenCalledTimes(3)
    expect(preloader.resolveSrc('/media/videos/1.mp4')).toBe('/media/videos/1.mp4')
  })

  it('limits background queue to 1 item when Save-Data is enabled', async () => {
    const fetchMock = vi.fn(async () => new Response(new Blob(['mp4']), { status: 200 })) as unknown as typeof fetch
    const preloader = createVideoPreloader({
      fetchImpl: fetchMock,
      createObjectUrl: () => 'blob:save-data',
      revokeObjectUrl: vi.fn(),
      isSaveData: () => true,
    })

    preloader.enqueue(['/media/videos/1.mp4', '/media/videos/2.mp4'])
    await vi.waitFor(() => {
      expect(preloader.resolveSrc('/media/videos/1.mp4')).toBe('blob:save-data')
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
