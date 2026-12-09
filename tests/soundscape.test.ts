import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockHowlInstance = {
  playing: vi.fn(() => false),
  play: vi.fn(),
  pause: vi.fn(),
  fade: vi.fn(),
  volume: vi.fn(() => 0.85),
  mute: vi.fn(),
}

vi.mock('howler', () => ({
  Howl: vi.fn(() => mockHowlInstance),
  Howler: { mute: vi.fn() },
}))

import { createSoundscape } from '../app/composables/useSoundscape'

describe('createSoundscape', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockHowlInstance.playing.mockReturnValue(false)
  })

  it('fades BGM in on startBgm, ducks smoothly on duckBgm, and toggles mute safely', () => {
    const soundscape = createSoundscape()
    soundscape.startBgm()
    expect(mockHowlInstance.play).toHaveBeenCalledTimes(1)
    expect(mockHowlInstance.fade).toHaveBeenCalledWith(0, 0.85, 2000)

    mockHowlInstance.playing.mockReturnValue(true)
    mockHowlInstance.volume.mockReturnValue(0.85)
    soundscape.duckBgm(true)
    expect(soundscape.isDucking.value).toBe(true)
    expect(mockHowlInstance.fade).toHaveBeenLastCalledWith(0.85, 0.15, 500)

    mockHowlInstance.volume.mockReturnValue(0.15)
    soundscape.duckBgm(false)
    expect(soundscape.isDucking.value).toBe(false)
    expect(mockHowlInstance.fade).toHaveBeenLastCalledWith(0.15, 0.85, 500)

    // Even when paused/buffering, duckBgm applies volume immediately so playback never resumes loud
    mockHowlInstance.playing.mockReturnValue(false)
    soundscape.duckBgm(true)
    expect(mockHowlInstance.volume).toHaveBeenCalledWith(0.15)

    soundscape.toggleMute()
    expect(soundscape.isMuted.value).toBe(true)
    expect(mockHowlInstance.mute).toHaveBeenCalledWith(true)

    expect(() => soundscape.playSfx('chime')).not.toThrow()
  })
})
