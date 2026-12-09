import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createStageDirector } from '../app/composables/useStageDirector'

describe('createStageDirector', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('enforces 5-chapter state transitions, blow-candle guards, and 3-memory letter unlock threshold', async () => {
    const telemetryCalls: string[] = []
    const director = createStageDirector({
      sendTelemetry: async (milestone) => {
        telemetryCalls.push(milestone)
      },
    })

    expect(director.currentChapter.value).toBe('heartbeat')

    // Guard: cannot blow out candle before unlocking or lighting or finishing wish countdown
    await director.blowOutCandle()
    expect(director.currentChapter.value).toBe('heartbeat')

    // Transitions must NOT block waiting on slow telemetry
    const pendingTelemetry = new Promise<void>(() => {})
    const nonBlockingDirector = createStageDirector({
      sendTelemetry: () => pendingTelemetry,
    })
    const unlockPromise = nonBlockingDirector.completeHeartbeatUnlock()
    expect(nonBlockingDirector.currentChapter.value).toBe('candle')
    await unlockPromise

    await director.completeHeartbeatUnlock()
    expect(director.currentChapter.value).toBe('candle')
    expect(telemetryCalls).toContain('unlocked')

    await director.lightCandle()
    expect(director.isCandleLit.value).toBe(true)
    expect(telemetryCalls).toContain('candle_lit')

    // Still guarded until wish countdown finishes
    await director.blowOutCandle()
    expect(director.currentChapter.value).toBe('candle')

    director.completeWishCountdown()
    expect(director.isWishCountdownDone.value).toBe(true)

    const blowPromise = director.blowOutCandle()
    expect(director.isCandleLit.value).toBe(false)
    await vi.advanceTimersByTimeAsync(1500)
    await blowPromise

    expect(director.currentChapter.value).toBe('memories')
    expect(telemetryCalls).toContain('candle_blown')

    // Needs 3 unique memories viewed before letter unlocks
    director.recordMemoryViewed('img-1')
    director.recordMemoryViewed('img-1')
    director.recordMemoryViewed('img-2')
    expect(director.viewedMemoryCount.value).toBe(2)
    expect(director.canRevealLetter.value).toBe(false)

    director.recordMemoryViewed('vid-1')
    expect(director.viewedMemoryCount.value).toBe(3)
    expect(director.canRevealLetter.value).toBe(true)

    await director.openLoveLetter()
    expect(director.currentChapter.value).toBe('letter')
    expect(telemetryCalls).toContain('letter_opened')

    director.proceedToShootingStar()
    expect(director.currentChapter.value).toBe('star')
  })
})
