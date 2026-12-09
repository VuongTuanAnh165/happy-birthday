<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import gsap from 'gsap'
import type { StoryConfig } from '#shared/types/experience'

const props = defineProps<{
  story: StoryConfig
  reducedMotion?: boolean
}>()

const emit = defineEmits<{
  paperSfx: []
  duckAudio: [duck: boolean]
  next: []
  backToMemories: []
}>()

const isOpening = ref(false)
const isOpened = ref(false)
const revealedCount = ref(0)

const sealRef = ref<HTMLElement | null>(null)
const flapRef = ref<HTMLElement | null>(null)
const letterCardRef = ref<HTMLElement | null>(null)

let revealTimer: ReturnType<typeof setInterval> | null = null
let openTimer: ReturnType<typeof setTimeout> | null = null

function finishOpenEnvelope() {
  isOpened.value = true
  if (props.reducedMotion) {
    revealedCount.value = props.story.letterParagraphs.length
    return
  }

  revealedCount.value = 1
  revealTimer = setInterval(() => {
    if (revealedCount.value < props.story.letterParagraphs.length) {
      revealedCount.value += 1
    } else if (revealTimer) {
      clearInterval(revealTimer)
      revealTimer = null
    }
  }, 1500)

  requestAnimationFrame(() => {
    if (letterCardRef.value) {
      gsap.fromTo(
        letterCardRef.value,
        { opacity: 0, y: 55, scale: 0.92 },
        { opacity: 1, y: 0, scale: 1, duration: 0.9, ease: 'power3.out' },
      )
    }
  })
}

function openEnvelope() {
  if (isOpened.value || isOpening.value) return
  isOpening.value = true
  emit('paperSfx')

  if (props.reducedMotion) {
    finishOpenEnvelope()
    return
  }

  const tl = gsap.timeline()
  if (sealRef.value) {
    tl.to(sealRef.value, { scale: 1.3, opacity: 0, duration: 0.35, ease: 'power2.out' })
  }
  if (flapRef.value) {
    tl.to(flapRef.value, { rotateX: -175, duration: 0.6, ease: 'power2.inOut' }, '-=0.1')
  }

  openTimer = setTimeout(finishOpenEnvelope, 820)
}

function showAllParagraphs() {
  if (revealTimer) {
    clearInterval(revealTimer)
    revealTimer = null
  }
  revealedCount.value = props.story.letterParagraphs.length
}

onBeforeUnmount(() => {
  if (revealTimer) clearInterval(revealTimer)
  if (openTimer) clearTimeout(openTimer)
  emit('duckAudio', false)
})
</script>

<template>
  <section class="relative z-20 flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden px-4 py-14 sm:px-6">
    <!-- Closed Wax-Sealed Envelope with 3D GSAP Flap -->
    <div v-if="!isOpened" class="glass-panel flex w-full max-w-md flex-col items-center rounded-[2rem] p-7 text-center sm:p-9">
      <div class="perspective-1200 relative mb-6 h-40 w-64">
        <!-- Envelope Pocket -->
        <div class="absolute inset-0 overflow-hidden rounded-2xl border border-[var(--border-glass-gold)] bg-gradient-to-br from-[#351b4f] via-[#221238] to-[#140a24] shadow-[0_24px_60px_rgba(0,0,0,0.58)]">
          <svg class="absolute inset-0 h-full w-full text-[var(--accent-gold)]/25" viewBox="0 0 256 160" fill="none" aria-hidden="true">
            <path d="M0 160L128 74L256 160" stroke="currentColor" stroke-width="1.5" />
          </svg>
        </div>

        <!-- 3D Triangular Flap -->
        <div
          ref="flapRef"
          class="preserve-3d absolute inset-x-0 top-0 z-10 h-24 origin-top"
        >
          <svg class="h-full w-full drop-shadow-md" viewBox="0 0 256 96" fill="none" aria-hidden="true">
            <path d="M4 2H252L128 90L4 2Z" fill="#3e205d" stroke="rgba(247,207,120,0.45)" stroke-width="1.5" />
          </svg>
        </div>

        <!-- Golden Heart Wax Seal -->
        <button
          ref="sealRef"
          type="button"
          class="absolute left-1/2 top-[48%] z-20 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-gradient-to-br from-[#f7cf78] to-[#e07a5f] text-[#2c1e29] shadow-[0_0_32px_rgba(247,207,120,0.72)] transition hover:scale-110 active:scale-95"
          aria-label="Mở phong thư bí mật"
          @click="openEnvelope"
        >
          <svg class="h-7 w-7" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        </button>
      </div>

      <h2 class="font-display wish-glow text-3xl font-bold text-white sm:text-4xl">
        Thư tay gửi cô gái của anh
      </h2>
      <p class="mt-2 text-sm font-medium text-[var(--text-secondary)] sm:text-base">
        Có vài điều anh muốn nói thật lòng trong ngày đặc biệt này...
      </p>

      <button
        type="button"
        class="mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-gradient-to-r from-[#f7cf78] to-[#ff7b9c] px-7 py-3 font-bold text-[#140a1d] shadow-[var(--shadow-glow-gold)] transition hover:scale-[1.03] active:scale-95"
        @click="openEnvelope"
      >
        <span>Mở niêm phong lá thư</span>
      </button>
    </div>

    <!-- Unfolded Archival Stationary Letter (self-contained height, zero outer scroll) -->
    <article
      v-else
      ref="letterCardRef"
      class="flex max-h-[84dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#eadcc8] bg-[var(--surface-paper)] px-5 py-6 text-[var(--text-ink)] shadow-[0_32px_90px_rgba(0,0,0,0.65)] sm:px-9 sm:py-8"
    >
      <div class="flex shrink-0 items-center justify-between border-b border-[#eadcc8] pb-3">
        <span class="text-xs font-bold uppercase tracking-[0.2em] text-[var(--text-ink-muted)]">
          Thư tay gửi em
        </span>
        <button
          v-if="revealedCount < props.story.letterParagraphs.length"
          type="button"
          class="min-h-[44px] px-2 text-xs font-bold text-[#c23b68] underline-offset-4 hover:underline"
          @click="showAllParagraphs"
        >
          Hiện toàn bộ thư
        </button>
      </div>

      <div class="flex-1 overflow-y-auto pr-1">
        <h2 class="font-display mt-4 text-3xl font-bold leading-snug text-[#2c1e29] sm:text-4xl">
          {{ props.story.letterTitle }}
        </h2>

        <div class="mt-4 space-y-3.5 text-[15px] font-medium leading-relaxed text-[#3a2a36] sm:text-base">
          <p
            v-for="(paragraph, idx) in props.story.letterParagraphs"
            v-show="idx < revealedCount"
            :key="idx"
            class="transition-opacity duration-700"
          >
            {{ paragraph }}
          </p>
        </div>

        <div
          v-if="props.story.voiceNoteUrl && revealedCount >= props.story.letterParagraphs.length"
          class="mt-5 rounded-2xl border border-[#eadcc8] bg-[#f7efe3] p-4"
        >
          <p class="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--text-ink-muted)]">
            Lời nhắn thoại anh thu riêng cho em
          </p>
          <audio
            controls
            class="w-full"
            :src="props.story.voiceNoteUrl"
            @play="emit('duckAudio', true)"
            @pause="emit('duckAudio', false)"
            @ended="emit('duckAudio', false)"
          />
        </div>
      </div>

      <div
        v-if="revealedCount >= props.story.letterParagraphs.length"
        class="mt-5 shrink-0 border-t border-[#eadcc8] pt-4"
      >
        <p class="font-handwriting text-right text-2xl font-bold text-[#c23b68] sm:text-3xl">
          {{ props.story.letterSignature }}
        </p>

        <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            class="min-h-[44px] rounded-full border border-[#d6c2ae] px-4 py-2 text-sm font-semibold text-[var(--text-ink-muted)] transition hover:bg-[#f3e7d8]"
            @click="emit('backToMemories')"
          >
            Xem lại kỷ niệm
          </button>

          <button
            type="button"
            class="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-gradient-to-r from-[#ff5d8f] to-[#f7cf78] px-6 py-3 text-sm font-bold text-[#140a1d] shadow-[var(--shadow-glow-rose)] transition hover:scale-[1.03] active:scale-95 sm:text-base"
            @click="emit('next')"
          >
            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2l2.4 7.2H22l-6 4.4 2.3 7.4L12 16.5 5.7 21 8 13.6 2 9.2h7.6L12 2z" />
            </svg>
            <span>Gửi điều ước lên Sao Băng</span>
          </button>
        </div>
      </div>
    </article>
  </section>
</template>
