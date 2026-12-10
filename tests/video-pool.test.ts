import { describe, it, expect, vi } from 'vitest'
import { createVideoPool } from '../app/composables/useVideoPool'

function mockVideoEl() {
  const attrs: Record<string, string> = {}
  return {
    src: '',
    muted: true,
    defaultMuted: true,
    playsInline: true,
    controls: false,
    loop: true,
    setAttribute: vi.fn((k: string, v: string) => { attrs[k] = v }),
    getAttribute: vi.fn((k: string) => attrs[k] ?? null),
    removeAttribute: vi.fn(function (this: { src: string }, k: string) {
      delete attrs[k]
      if (k === 'src') this.src = ''
    }),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    pause: vi.fn(),
    load: vi.fn(),
    play: vi.fn().mockResolvedValue(undefined),
  } as unknown as HTMLVideoElement
}

describe('createVideoPool (Review Focus #5: iOS max-2 hardware video decoders)', () => {
  it('evicts and detaches the oldest video decoder when a 3rd video is acquired, and guards fullscreen', async () => {
    const pool = createVideoPool(2)
    const v1 = mockVideoEl()
    const v2 = mockVideoEl()
    const v3 = mockVideoEl()

    await pool.acquire('vid-1', v1, '/media/videos/1.mp4')
    expect(v1.setAttribute).toHaveBeenCalledWith('disableRemotePlayback', '')
    expect(v1.addEventListener).toHaveBeenCalledWith('webkitbeginfullscreen', expect.any(Function))
    await pool.acquire('vid-2', v2, '/media/videos/2.mp4')
    expect(pool.activeIds()).toEqual(['vid-1', 'vid-2'])

    await pool.acquire('vid-3', v3, '/media/videos/3.mp4', { unmuted: true })
    expect(pool.activeIds()).toEqual(['vid-2', 'vid-3'])
    expect(v1.pause).toHaveBeenCalled()
    expect(v1.removeAttribute).toHaveBeenCalledWith('src')
    expect(v1.load).toHaveBeenCalled()
    expect(v3.muted).toBe(false)

    pool.releaseAll()
    expect(pool.activeIds()).toEqual([])
  })

  it('falls back to muted playback immediately when unmuted autoplay is blocked', async () => {
    const pool = createVideoPool(2)
    const v = mockVideoEl()
    let callCount = 0
    v.play = vi.fn().mockImplementation(async () => {
      callCount++
      if (callCount === 1) throw new Error('NotAllowedError')
    })

    const res = await pool.acquire('focus-vid-1', v, '/media/videos/1.mp4', { unmuted: true })
    expect(res).toEqual({ needsTapToPlay: false, mutedFallback: true })
    expect(v.muted).toBe(true)
    expect(v.play).toHaveBeenCalledTimes(2)
  })
})
