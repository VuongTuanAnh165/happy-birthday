import { computed, ref } from 'vue'
import type { ChapterId, TelemetryRecord } from '#shared/types/experience'

export interface StageDirectorOptions {
  sendTelemetry?: (milestone: TelemetryRecord['milestone']) => Promise<void>
}

async function defaultSendTelemetry(milestone: TelemetryRecord['milestone']) {
  try {
    await $fetch('/api/telemetry', {
      method: 'POST',
      body: { milestone },
    })
  } catch {
    // Non-blocking telemetry
  }
}

export function createStageDirector(options?: StageDirectorOptions) {
  const sendTelemetry = options?.sendTelemetry ?? defaultSendTelemetry

  const currentChapter = ref<ChapterId>('heartbeat')
  const isCandleLit = ref(false)
  const isWishCountdownDone = ref(false)
  const viewedIds = ref<Set<string>>(new Set())

  const viewedMemoryCount = computed(() => viewedIds.value.size)
  const canRevealLetter = computed(() => viewedMemoryCount.value >= 3)

  async function completeHeartbeatUnlock() {
    if (currentChapter.value !== 'heartbeat') return
    currentChapter.value = 'candle'
    void sendTelemetry('unlocked')
  }

  async function lightCandle() {
    if (currentChapter.value !== 'candle' || isCandleLit.value) return
    isCandleLit.value = true
    isWishCountdownDone.value = false
    void sendTelemetry('candle_lit')
  }

  function completeWishCountdown() {
    if (!isCandleLit.value) return
    isWishCountdownDone.value = true
  }

  async function blowOutCandle() {
    if (currentChapter.value !== 'candle') return
    if (!isCandleLit.value || !isWishCountdownDone.value) return
    isCandleLit.value = false
    void sendTelemetry('candle_blown')
    await new Promise<void>(resolve => setTimeout(resolve, 1500))
    currentChapter.value = 'memories'
  }

  function recordMemoryViewed(id: string) {
    if (!id) return
    if (!viewedIds.value.has(id)) {
      const next = new Set(viewedIds.value)
      next.add(id)
      viewedIds.value = next
    }
  }

  async function openLoveLetter() {
    currentChapter.value = 'letter'
    void sendTelemetry('letter_opened')
  }

  function proceedToShootingStar() {
    currentChapter.value = 'star'
  }

  function returnToMemories() {
    currentChapter.value = 'memories'
  }

  return {
    currentChapter,
    isCandleLit,
    isWishCountdownDone,
    viewedMemoryCount,
    canRevealLetter,
    completeHeartbeatUnlock,
    lightCandle,
    completeWishCountdown,
    blowOutCandle,
    recordMemoryViewed,
    openLoveLetter,
    proceedToShootingStar,
    returnToMemories,
  }
}

export type StageDirector = ReturnType<typeof createStageDirector>
