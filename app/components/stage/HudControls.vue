<script setup lang="ts">
import type { ChapterId } from '#shared/types/experience'

const props = defineProps<{
  currentChapter: ChapterId
  isMuted: boolean
  reducedMotion: boolean
}>()

const emit = defineEmits<{
  toggleMute: []
  toggleReducedMotion: []
}>()

const CHAPTER_ORDER: ChapterId[] = ['heartbeat', 'candle', 'memories', 'letter', 'star']
</script>

<template>
  <header class="pointer-events-none fixed inset-x-0 top-0 z-40 flex h-12 items-center justify-between px-4 pt-[env(safe-area-inset-top)] sm:h-14 sm:px-6">
    <!-- Subtle Star Constellation Progress (no SaaS text badge) -->
    <div
      class="flex items-center gap-2 rounded-full px-1 py-1"
      aria-label="Tiến trình hành trình sinh nhật"
    >
      <span
        v-for="(ch, idx) in CHAPTER_ORDER"
        :key="ch"
        class="rounded-full transition-all duration-500"
        :class="
          ch === props.currentChapter
            ? 'h-2.5 w-2.5 bg-[var(--accent-gold)] shadow-[0_0_12px_var(--accent-gold)] scale-110'
            : idx < CHAPTER_ORDER.indexOf(props.currentChapter)
              ? 'h-1.5 w-1.5 bg-[var(--accent-rose-soft)]/85'
              : 'h-1.5 w-1.5 bg-white/25'
        "
      />
    </div>

    <div class="pointer-events-auto flex items-center gap-1.5">
      <button
        type="button"
        class="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full"
        :aria-pressed="props.reducedMotion"
        :aria-label="props.reducedMotion ? 'Bật lại chuyển động nền 3D' : 'Giảm chuyển động nền 3D'"
        title="Giảm chuyển động"
        @click="emit('toggleReducedMotion')"
      >
        <span class="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20">
          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path v-if="props.reducedMotion" d="M9 9h6v6H9z" />
            <path v-else d="M12 7v5l3 2" />
          </svg>
        </span>
      </button>

      <button
        type="button"
        class="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full"
        :aria-pressed="props.isMuted"
        :aria-label="props.isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'"
        @click="emit('toggleMute')"
      >
        <span class="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 backdrop-blur-md transition hover:bg-white/20">
          <svg v-if="props.isMuted" class="h-4 w-4 text-[var(--accent-rose-soft)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            <line x1="23" y1="9" x2="17" y2="15" />
            <line x1="17" y1="9" x2="23" y2="15" />
          </svg>
          <svg v-else class="h-4 w-4 text-[var(--accent-gold)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </svg>
        </span>
      </button>
    </div>
  </header>
</template>
