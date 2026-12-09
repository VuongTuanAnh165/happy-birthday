<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import type { StoryConfig } from '#shared/types/experience'
import { useMicBlowDetector } from '~/composables/useMicBlowDetector'
import CharRevealText from '~/components/ui/CharRevealText.vue'

const props = defineProps<{
  story: StoryConfig
  isCandleLit: boolean
  isWishCountdownDone: boolean
}>()

const emit = defineEmits<{
  light: []
  wishReady: []
  wind: [intensity: number]
  blow: []
}>()

const countdown = ref(3)
const isBlowingOut = ref(false)
let wishTimer: ReturnType<typeof setInterval> | null = null

const fireflies = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 41) % 95}%`,
  top: `${20 + ((i * 29) % 70)}%`,
  delay: `${(i % 6) * 0.7}s`,
  duration: `${4 + (i % 4)}s`,
}))

const { isListening, micPermissionDenied, startListening, stopListening } = useMicBlowDetector(
  level => emit('wind', level),
  () => handleBlow(),
)

function handleLightCandle() {
  if (props.isCandleLit) return
  emit('light')
  countdown.value = 3

  wishTimer = setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0) {
      if (wishTimer) {
        clearInterval(wishTimer)
        wishTimer = null
      }
      emit('wishReady')
      startListening()
    }
  }, 1000)
}

function handleBlow() {
  if (!props.isCandleLit || !props.isWishCountdownDone || isBlowingOut.value) return
  isBlowingOut.value = true
  stopListening()
  emit('blow')
}

onBeforeUnmount(() => {
  if (wishTimer) clearInterval(wishTimer)
  stopListening()
})
</script>

<template>
  <section class="pointer-events-none relative z-20 flex h-[100dvh] w-full flex-col items-center justify-between overflow-hidden px-4 pb-8 pt-16 sm:px-6 sm:pb-10">
    <!-- Ambient Golden Fireflies -->
    <div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <span
        v-for="f in fireflies"
        :key="f.id"
        class="absolute h-1.5 w-1.5 rounded-full bg-[#ffeaa7] shadow-[0_0_14px_3px_#ffeaa7] animate-pulse"
        :style="{
          left: f.left,
          top: f.top,
          animationDelay: f.delay,
          animationDuration: f.duration,
        }"
      />
    </div>

    <!-- Airy Glowing Handwritten Header (no heavy SaaS box) -->
    <div class="pointer-events-auto relative z-10 max-w-2xl px-2 text-center">
      <template v-if="!props.isCandleLit && !isBlowingOut">
        <h2 class="font-display wish-glow text-[clamp(1.9rem,4.8vw,3.3rem)] font-bold leading-snug text-white">
          <CharRevealText text="Chúc mừng sinh nhật bé yêu của anh!" :step-ms="36" />
        </h2>
        <p class="mt-2 text-sm font-medium text-[var(--text-secondary)] sm:text-base">
          Chạm vào nút bên dưới để tự tay thắp sáng ngọn nến nhé
        </p>
      </template>

      <template v-else-if="props.isCandleLit && !props.isWishCountdownDone">
        <h2 class="font-display wish-glow text-[clamp(2.1rem,5vw,3.4rem)] font-bold leading-snug text-[var(--accent-gold)]">
          Nhắm mắt ước một điều thật đẹp nhé... ({{ countdown }}s)
        </h2>
        <p class="mt-2 text-sm font-medium text-[var(--text-secondary)] sm:text-base">
          {{ props.story.candleWishPrompt }}
        </p>
      </template>

      <template v-else-if="!isBlowingOut">
        <h2 class="font-display wish-glow text-[clamp(2.1rem,5vw,3.4rem)] font-bold leading-snug text-white">
          Giờ hãy thổi tắt ngọn nến nha!
        </h2>
        <p class="mt-2 text-sm font-medium text-[var(--text-secondary)] sm:text-base">
          {{
            isListening
              ? 'Thổi nhẹ vào micro trên điện thoại để ngọn lửa tắt dần...'
              : micPermissionDenied
                ? 'Chạm vào nút bên dưới để thổi nến và đón điều kỳ diệu nhé'
                : 'Đang chuẩn bị lắng nghe hơi thở của em...'
          }}
        </p>
      </template>

      <template v-else>
        <h2 class="font-display wish-glow text-[clamp(2.1rem,5vw,3.4rem)] font-bold leading-snug text-[var(--accent-rose-soft)]">
          Điều ước đã bay lên bầu trời...
        </h2>
      </template>
    </div>

    <!-- Bottom Interactive Action -->
    <div class="pointer-events-auto relative z-10 mb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col items-center">
      <button
        v-if="!props.isCandleLit && !isBlowingOut"
        type="button"
        class="inline-flex min-h-[52px] items-center gap-2.5 rounded-full bg-gradient-to-r from-[#f7cf78] to-[#ff7b9c] px-7 py-3.5 text-base font-bold text-[#140a1d] shadow-[var(--shadow-glow-gold)] transition hover:scale-[1.03] active:scale-95"
        @click="handleLightCandle"
      >
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2c.7 3.2 4 5.4 4 9.2A4 4 0 0 1 8 11.2c0-2.5 1.4-4.5 2.5-6.2.4 1.3 1.2 2 1.5 2-.1-1.6 0-3.4 0-5z" />
        </svg>
        <span>Thắp nến lên nhé</span>
      </button>

      <button
        v-else-if="props.isCandleLit && props.isWishCountdownDone && !isBlowingOut"
        type="button"
        class="glass-pill-btn inline-flex items-center gap-2.5 rounded-full border-[var(--border-glass-gold)] px-7 py-3.5 text-base font-bold text-[var(--accent-gold)] shadow-[var(--shadow-glow-gold)]"
        @click="handleBlow"
      >
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2" />
        </svg>
        <span>Thổi nến hoặc bấm vào đây</span>
      </button>
    </div>
  </section>
</template>
