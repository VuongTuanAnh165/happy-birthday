<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { MemoryItem } from '#shared/types/experience'
import { useVideoPool } from '~/composables/useVideoPool'
import { useVideoPreloader } from '~/composables/useVideoPreloader'

const props = defineProps<{
  item: MemoryItem
  thumbnailSrc?: string
  active?: boolean
  focused?: boolean
  flipped?: boolean
}>()

const emit = defineEmits<{
  select: [item: MemoryItem]
  toggleFlip: []
}>()

const videoRef = ref<HTMLVideoElement | null>(null)
const glareStyle = ref<Record<string, string>>({})
const needsTapToPlay = ref(false)
const mutedFallback = ref(false)
const isBuffering = ref(false)
const videoPool = useVideoPool()
const videoPreloader = useVideoPreloader()

const resolvedPoster = computed(() => props.thumbnailSrc || props.item.poster || '')

function warmVideo() {
  if (props.item.kind === 'video') {
    videoPreloader.prioritize(props.item.src)
  }
}

watch(
  () => [props.active, props.focused, videoRef.value] as const,
  async ([isActive, isFocused, el]) => {
    if (props.item.kind !== 'video' || !el) return
    if (isFocused) {
      isBuffering.value = el.readyState < 3
      const src = videoPreloader.resolveSrc(props.item.src)
      const res = await videoPool.acquire(`focus-${props.item.id}`, el, src, { unmuted: true })
      needsTapToPlay.value = res.needsTapToPlay
      mutedFallback.value = res.mutedFallback
      if (!res.needsTapToPlay && el.readyState >= 3) {
        isBuffering.value = false
      }
    } else if (isActive) {
      isBuffering.value = el.readyState < 3
      const src = videoPreloader.resolveSrc(props.item.src)
      const res = await videoPool.acquire(`sky-${props.item.id}`, el, src, { unmuted: false })
      needsTapToPlay.value = res.needsTapToPlay
      mutedFallback.value = false
      if (!res.needsTapToPlay && el.readyState >= 3) {
        isBuffering.value = false
      }
    } else {
      needsTapToPlay.value = false
      mutedFallback.value = false
      isBuffering.value = false
      videoPool.release(`sky-${props.item.id}`)
      videoPool.release(`focus-${props.item.id}`)
    }
  },
  { immediate: true },
)

async function resumeVideoWithGesture() {
  if (!videoRef.value) return
  const src = videoPreloader.resolveSrc(props.item.src)
  const res = await videoPool.acquire(
    props.focused ? `focus-${props.item.id}` : `sky-${props.item.id}`,
    videoRef.value,
    src,
    { unmuted: Boolean(props.focused) },
  )
  needsTapToPlay.value = res.needsTapToPlay
  mutedFallback.value = res.mutedFallback
}

function handleFrontActivation() {
  if (props.focused) {
    emit('toggleFlip')
  } else {
    warmVideo()
    emit('select', props.item)
  }
}

onBeforeUnmount(() => {
  if (props.item.kind === 'video') {
    videoPool.release(`sky-${props.item.id}`)
    videoPool.release(`focus-${props.item.id}`)
  }
})

function onPointerMove(e: PointerEvent) {
  const target = e.currentTarget as HTMLElement | null
  if (!target) return
  const rect = target.getBoundingClientRect()
  const x = ((e.clientX - rect.left) / rect.width) * 100
  const y = ((e.clientY - rect.top) / rect.height) * 100
  glareStyle.value = {
    background: `radial-gradient(circle at ${x}% ${y}%, rgba(255,255,255,0.28), transparent 65%)`,
  }
}

function onPointerLeave() {
  glareStyle.value = {}
}
</script>

<template>
  <div
    class="perspective-1200 relative select-none"
    :class="
      props.focused
        ? 'h-[410px] w-[290px] sm:h-[480px] sm:w-[335px]'
        : 'h-[138px] w-[106px] sm:h-[188px] sm:w-[144px] md:h-[206px] md:w-[158px]'
    "
    @pointerenter="warmVideo"
    @touchstart.passive="warmVideo"
    @pointermove="onPointerMove"
    @pointerleave="onPointerLeave"
  >
    <div
      class="preserve-3d relative h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
      :class="props.flipped ? 'rotate-y-180' : ''"
    >
      <!-- FRONT FACE -->
      <div
        role="button"
        tabindex="0"
        class="backface-hidden group relative flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-[6px] bg-[var(--surface-paper)] text-left shadow-[0_14px_34px_rgba(0,0,0,0.42)]"
        :class="props.focused ? 'p-3 pb-4 rounded-xl shadow-[0_28px_70px_rgba(0,0,0,0.65)]' : 'p-1.5 pb-2 sm:p-2 sm:pb-2.5'"
        :aria-label="`Xem kỷ niệm: ${props.item.caption}`"
        @click="handleFrontActivation"
        @keydown.enter.prevent="handleFrontActivation"
        @keydown.space.prevent="handleFrontActivation"
      >
        <!-- Washi tape -->
        <span
          class="pointer-events-none absolute -top-2 left-1/2 z-20 -translate-x-1/2 -rotate-2 rounded-sm bg-[#f7cf78]/65 backdrop-blur-sm"
          :class="props.focused ? 'h-5 w-16' : 'h-3 w-10 sm:h-3.5 sm:w-12'"
          aria-hidden="true"
        />

        <!-- Media Viewport -->
        <div class="relative w-full flex-1 overflow-hidden rounded-[2px] bg-[#1a102b]">
          <img
            v-if="props.item.kind === 'image'"
            :src="props.item.src"
            :alt="props.item.caption"
            loading="lazy"
            class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          >

          <template v-else>
            <!-- Real WebP poster frame underneath while off-pool or buffering -->
            <img
              v-if="resolvedPoster"
              :src="resolvedPoster"
              :alt="props.item.caption"
              class="h-full w-full object-cover"
              :class="props.active || props.focused ? 'opacity-90' : 'opacity-100'"
            >

            <video
              v-if="props.active || props.focused"
              ref="videoRef"
              :poster="resolvedPoster || undefined"
              class="safe-inline-video absolute inset-0 h-full w-full object-cover"
              preload="auto"
              playsinline
              webkit-playsinline
              disablePictureInPicture
              loop
              @playing="isBuffering = false"
              @canplay="isBuffering = false"
              @waiting="isBuffering = true"
            />

            <div
              v-else-if="!resolvedPoster"
              class="flex h-full w-full flex-col items-center justify-center gap-1 bg-[radial-gradient(circle_at_center,_#3b1c54_0%,_#180d28_100%)] text-[var(--accent-gold)]"
            >
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            </div>

            <!-- Subtle buffering spinner only while focused & waiting for network frame -->
            <div
              v-if="props.focused && isBuffering && !needsTapToPlay"
              class="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/25"
              aria-hidden="true"
            >
              <span class="h-8 w-8 animate-spin rounded-full border-2 border-white/30 border-t-[var(--accent-gold)]" />
            </div>

            <!-- Subtle video indicator badge -->
            <span
              v-if="!props.focused"
              class="pointer-events-none absolute right-1.5 top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm"
              aria-hidden="true"
            >
              <svg class="h-2.5 w-2.5 translate-x-[0.5px]" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            </span>

            <!-- Touch shield preventing native iOS/WebView controls hijack -->
            <div class="absolute inset-0 z-10 bg-transparent" aria-hidden="true" />

            <!-- Non-blocking unmute pill when video auto-started muted due to Safari/iOS policy -->
            <button
              v-if="props.focused && mutedFallback && !needsTapToPlay"
              type="button"
              class="absolute bottom-2.5 right-2.5 z-20 inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/25 bg-black/65 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/80 active:scale-95"
              aria-label="Bật tiếng cho video"
              @click.stop="resumeVideoWithGesture"
            >
              <svg class="h-3.5 w-3.5 text-[var(--accent-gold)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
              <span>Bật tiếng</span>
            </button>

            <button
              v-if="props.focused && needsTapToPlay"
              type="button"
              class="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-black/45 text-white backdrop-blur-sm"
              aria-label="Chạm để phát video có tiếng"
              @click.stop="resumeVideoWithGesture"
            >
              <span class="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r from-[#ff5d8f] to-[#f7cf78] text-[#140a1d] shadow-lg">
                <svg class="h-6 w-6 translate-x-0.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
              </span>
              <span class="text-xs font-semibold">Chạm để phát video</span>
            </button>
          </template>

          <div class="pointer-events-none absolute inset-0 z-10 transition-opacity" :style="glareStyle" />
        </div>

        <!-- Caption (never truncated with ...) -->
        <div :class="props.focused ? 'pt-3 text-center' : 'pt-1 text-center'">
          <p
            class="font-handwriting font-bold leading-[1.15] text-[var(--text-ink)]"
            :class="props.focused ? 'line-clamp-3 text-xl sm:text-2xl' : 'text-[13px] sm:text-[15px]'"
          >
            {{ props.item.caption }}
          </p>
          <p v-if="props.focused && props.item.dateLabel" class="mt-0.5 text-[11px] font-semibold text-[var(--text-ink-muted)]">
            {{ props.item.dateLabel }}
          </p>
        </div>
      </div>

      <!-- BACK FACE (Handwritten Note) -->
      <button
        type="button"
        class="backface-hidden rotate-y-180 absolute inset-0 flex h-full w-full flex-col justify-between rounded-xl border border-[#eadcc8] bg-[var(--surface-paper-warm)] p-6 text-left shadow-[0_28px_70px_rgba(0,0,0,0.65)]"
        aria-label="Lật lại mặt trước tấm ảnh"
        @click="emit('toggleFlip')"
      >
        <div class="flex items-center justify-between text-xs font-semibold uppercase tracking-widest text-[var(--text-ink-muted)]">
          <span>{{ props.item.dateLabel || 'Kỷ niệm của tụi mình' }}</span>
          <span class="text-[#ff5d8f]">♥</span>
        </div>

        <div class="my-auto py-4">
          <p class="font-handwriting text-2xl font-bold leading-relaxed text-[var(--text-ink)] sm:text-3xl">
            “{{ props.item.backNote }}”
          </p>
        </div>

        <p class="text-center text-xs font-semibold text-[var(--text-ink-muted)]">
          Chạm nhẹ để lật lại mặt trước
        </p>
      </button>
    </div>
  </div>
</template>
