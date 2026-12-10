<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { MemoryItem } from '#shared/types/experience'
import PolaroidCard from '~/components/memories/PolaroidCard.vue'
import CharRevealText from '~/components/ui/CharRevealText.vue'
import {
  createPolaroidBody,
  stepPolaroidBodies,
  type PolaroidBody,
} from '~/composables/useZeroGravityPolaroids'
import { useVideoPreloader } from '~/composables/useVideoPreloader'

const props = defineProps<{
  memories: MemoryItem[]
  thumbnails: Record<string, string>
  viewedMemoryCount: number
  canRevealLetter: boolean
  nickname: string
  reducedMotion?: boolean
}>()

const emit = defineEmits<{
  viewed: [id: string]
  duckAudio: [duck: boolean]
  firework: []
  openLetter: []
  focusChange: [focused: boolean]
}>()

const videoPreloader = useVideoPreloader()

interface SkyEntry {
  item: MemoryItem
  body: PolaroidBody
  visible: boolean
}

const skyEntries = ref<SkyEntry[]>([])
const batchCursor = ref(0)
const activeVideoId = ref<string | null>(null)
const focusedItem = ref<MemoryItem | null>(null)
const isFlipped = ref(false)
const showAlbumDrawer = ref(false)
const showSkyCards = ref(false)

let rafId: number | null = null
let lastFrameMs = 0
let startMs = 0
let staggerTimers: ReturnType<typeof setTimeout>[] = []

const batchSize = computed(() => {
  if (typeof window === 'undefined') return 9
  return window.innerWidth <= 640 ? 9 : 12
})

function spawnSkyBatch() {
  staggerTimers.forEach(clearTimeout)
  staggerTimers = []

  const total = props.memories.length
  if (total === 0) return

  const count = Math.min(batchSize.value, total)
  const items: MemoryItem[] = []
  for (let i = 0; i < count; i++) {
    const item = props.memories[(batchCursor.value + i) % total]
    if (item) items.push(item)
  }
  batchCursor.value = (batchCursor.value + count) % total

  const w = typeof window !== 'undefined' ? window.innerWidth : 390
  const h = typeof window !== 'undefined' ? window.innerHeight : 844
  const isMobile = w <= 640
  const startX = w / 2
  const startY = h * 0.48
  const bounds = {
    width: w,
    height: h,
    topSafe: isMobile ? 124 : 128,
    bottomSafe: isMobile ? 128 : 108,
    cardHalfW: isMobile ? 53 : 79,
    cardHalfH: isMobile ? 69 : 103,
  }

  const firstVid = items.find(m => m.kind === 'video')
  activeVideoId.value = firstVid?.id ?? null

  skyEntries.value = items.map((item, idx) => {
    const body = createPolaroidBody(idx, items.length, startX, startY, bounds)
    if (props.reducedMotion) {
      const cols = isMobile ? 3 : 4
      const col = idx % cols
      const row = Math.floor(idx / cols)
      body.x = ((col + 0.5) / cols) * (w - 40) + 20
      body.y = bounds.topSafe + row * ((h - bounds.topSafe - bounds.bottomSafe) / Math.ceil(items.length / cols)) + 50
      body.vx = 0
      body.vy = 0
    }
    return { item, body, visible: false }
  })

  skyEntries.value.forEach((_, idx) => {
    staggerTimers.push(
      setTimeout(() => {
        const entry = skyEntries.value[idx]
        if (entry) entry.visible = true
      }, idx * 85),
    )
  })

  if (!props.reducedMotion) {
    startPhysicsLoop()
  }
}

function startPhysicsLoop() {
  if (rafId !== null || focusedItem.value) return
  lastFrameMs = performance.now()
  startMs = lastFrameMs

  const loop = (now: number) => {
    if (document.hidden || props.reducedMotion || focusedItem.value) {
      rafId = null
      return
    }
    const dt = Math.min((now - lastFrameMs) / 1000, 0.05)
    lastFrameMs = now
    const elapsed = (now - startMs) / 1000
    const w = window.innerWidth
    const h = window.innerHeight
    const isMobile = w <= 640

    stepPolaroidBodies(
      skyEntries.value.filter(e => e.visible).map(e => e.body),
      {
        width: w,
        height: h,
        topSafe: isMobile ? 124 : 128,
        bottomSafe: isMobile ? 128 : 108,
        cardHalfW: isMobile ? 53 : 79,
        cardHalfH: isMobile ? 69 : 103,
      },
      dt,
      elapsed,
    )
    rafId = requestAnimationFrame(loop)
  }

  rafId = requestAnimationFrame(loop)
}

function stopPhysicsLoop() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
}

function dealMoreMagic() {
  emit('firework')
  spawnSkyBatch()
}

function openFocus(item: MemoryItem) {
  if (item.kind === 'video') {
    videoPreloader.prioritize(item.src)
  }
  focusedItem.value = item
  isFlipped.value = false
  showAlbumDrawer.value = false
  stopPhysicsLoop()
  emit('focusChange', true)
  skyEntries.value.forEach((e) => {
    if (e.item.id === item.id) e.body.paused = true
  })
  emit('viewed', item.id)
  if (item.kind === 'video') {
    emit('duckAudio', true)
  }
}

function closeFocus() {
  if (focusedItem.value?.kind === 'video') {
    emit('duckAudio', false)
  }
  skyEntries.value.forEach((e) => {
    e.body.paused = false
  })
  focusedItem.value = null
  isFlipped.value = false
  emit('focusChange', false)
  if (!props.reducedMotion) {
    startPhysicsLoop()
  }
}

const onKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    if (focusedItem.value) closeFocus()
    else if (showAlbumDrawer.value) showAlbumDrawer.value = false
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
  // Let solo fireworks bloom for 1.8s before raining down memories
  staggerTimers.push(
    setTimeout(() => {
      showSkyCards.value = true
      spawnSkyBatch()
    }, 1800),
  )
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown)
  staggerTimers.forEach(clearTimeout)
  stopPhysicsLoop()
  if (focusedItem.value) {
    emit('focusChange', false)
  }
  if (focusedItem.value?.kind === 'video') {
    emit('duckAudio', false)
  }
})
</script>

<template>
  <section class="relative z-20 h-[100dvh] w-full overflow-hidden">
    <!-- Top Compact Glowing Birthday Banner (cleared well below 48px HUD strip) -->
    <header
      class="pointer-events-none relative z-30 flex flex-col items-center px-4 pt-14 text-center transition-all duration-700 sm:pt-16"
      :class="focusedItem ? 'blur-md opacity-40' : 'opacity-100'"
    >
      <h2 class="font-display wish-glow text-[clamp(1.6rem,3.8vw,2.75rem)] font-bold leading-tight text-white">
        <CharRevealText text="Sinh nhật hạnh phúc nhé, bé yêu của anh!" :step-ms="28" />
      </h2>
      <p class="mt-0.5 text-xs font-medium text-[var(--text-secondary)] sm:text-sm">
        Chạm vào từng tấm kỷ niệm đang bay để phóng to & lật đọc lời nhắn
        <span class="ml-1 inline-block rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-bold text-[var(--accent-gold)]">
          {{ props.viewedMemoryCount }}/{{ props.memories.length }}
        </span>
      </p>
    </header>

    <!-- Full-Screen Zero-Gravity Floating Polaroid Sky -->
    <div
      v-if="showSkyCards"
      class="pointer-events-none fixed inset-0 z-20 overflow-hidden transition-all duration-500"
      :class="focusedItem ? 'blur-sm brightness-50' : ''"
    >
      <div
        v-for="entry in skyEntries"
        :key="`${entry.item.id}-${entry.body.index}`"
        class="pointer-events-auto absolute left-0 top-0 transition-opacity duration-500 will-change-transform"
        :class="entry.visible ? 'opacity-100' : 'opacity-0'"
        :style="{
          transform: `translate3d(${entry.body.x}px, ${entry.body.y}px, 0) translate(-50%, -50%) rotate(${entry.body.rotation.toFixed(2)}deg)`,
          zIndex: String(10 + (entry.body.index % 8)),
        }"
      >
        <PolaroidCard
          :item="entry.item"
          :thumbnail-src="entry.item.poster || props.thumbnails[entry.item.id]"
          :active="entry.item.id === activeVideoId && !focusedItem"
          @select="openFocus"
        />
      </div>
    </div>

    <!-- Bottom Floating Glass Dock -->
    <footer
      class="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 px-4 pb-[max(0.85rem,env(safe-area-inset-bottom))] transition-all duration-500"
      :class="focusedItem ? 'opacity-0 pointer-events-none' : 'opacity-100'"
    >
      <div class="pointer-events-auto flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        <button
          type="button"
          class="glass-pill-btn inline-flex items-center gap-2 rounded-full px-4 text-xs font-semibold sm:px-5 sm:text-sm"
          @click="dealMoreMagic"
        >
          <svg class="h-4 w-4 text-[var(--accent-gold)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="16 3 21 3 21 8" />
            <line x1="4" y1="20" x2="21" y2="3" />
            <polyline points="21 16 21 21 16 21" />
            <line x1="15" y1="15" x2="21" y2="21" />
          </svg>
          <span>Thêm phép màu</span>
        </button>

        <button
          type="button"
          class="glass-pill-btn inline-flex items-center gap-2 rounded-full px-4 text-xs font-semibold sm:px-5 sm:text-sm"
          @click="showAlbumDrawer = true"
        >
          <svg class="h-4 w-4 text-[var(--accent-rose-soft)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" />
            <rect x="14" y="3" width="7" height="7" />
            <rect x="14" y="14" width="7" height="7" />
            <rect x="3" y="14" width="7" height="7" />
          </svg>
          <span>Kho kỷ niệm ({{ props.memories.length }})</span>
        </button>

        <button
          type="button"
          class="inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-xs font-bold transition hover:scale-[1.03] active:scale-95 sm:text-sm"
          :class="
            props.canRevealLetter
              ? 'animate-pulse bg-gradient-to-r from-[#ff5d8f] to-[#f7cf78] text-[#140a1d] shadow-[var(--shadow-glow-gold)]'
              : 'glass-pill-btn border-[var(--border-glass-gold)] text-[var(--accent-gold)]'
          "
          @click="emit('openLetter')"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
            <polyline points="22,6 12,13 2,6" />
          </svg>
          <span>
            {{ props.canRevealLetter ? 'Mở phong thư bí mật anh viết' : `Phong thư (${props.viewedMemoryCount}/3)` }}
          </span>
        </button>
      </div>
    </footer>

    <!-- Focused Lightbox Modal with 180-degree Flip -->
    <div
      v-if="focusedItem"
      role="dialog"
      aria-modal="true"
      class="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090614]/75 px-4 backdrop-blur-md"
      @click.self="closeFocus"
    >
      <PolaroidCard
        :item="focusedItem"
        :thumbnail-src="focusedItem.poster || props.thumbnails[focusedItem.id]"
        :focused="true"
        :flipped="isFlipped"
        @toggle-flip="isFlipped = !isFlipped"
      />

      <div class="mt-5 flex items-center gap-3">
        <button
          type="button"
          class="glass-pill-btn inline-flex items-center gap-2 rounded-full border-[var(--border-glass-gold)] px-5 text-sm font-semibold text-[var(--accent-gold)]"
          @click="isFlipped = !isFlipped"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
          <span>{{ isFlipped ? 'Xem mặt trước' : 'Lật xem lời nhắn mặt sau' }}</span>
        </button>

        <button
          type="button"
          class="glass-pill-btn flex items-center justify-center rounded-full px-5 text-sm font-semibold"
          aria-label="Đóng khung ảnh"
          @click="closeFocus"
        >
          Đóng
        </button>
      </div>
    </div>

    <!-- Scrapbook Drawer Grid for all 33+ photos & videos with REAL Video Thumbnails -->
    <div
      v-if="showAlbumDrawer"
      role="dialog"
      aria-modal="true"
      aria-label="Toàn bộ album kỷ niệm"
      class="fixed inset-0 z-50 flex flex-col bg-[#0d081d]/92 backdrop-blur-xl"
    >
      <div class="flex items-center justify-between border-b border-[var(--border-glass)] px-5 py-4">
        <h3 class="font-display text-2xl font-bold text-white sm:text-3xl">
          Kho Kỷ Niệm Của Hai Đứa ({{ props.memories.length }})
        </h3>
        <button
          type="button"
          class="glass-pill-btn rounded-full px-5 text-sm font-semibold"
          @click="showAlbumDrawer = false"
        >
          Quay lại
        </button>
      </div>

      <div class="grid flex-1 grid-cols-2 gap-3 overflow-y-auto p-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        <button
          v-for="item in props.memories"
          :key="item.id"
          type="button"
          class="group relative aspect-[3/4] overflow-hidden rounded-xl border border-[var(--border-glass)] bg-[#1a102b] text-left"
          @pointerenter="item.kind === 'video' && videoPreloader.prioritize(item.src)"
          @touchstart.passive="item.kind === 'video' && videoPreloader.prioritize(item.src)"
          @click="openFocus(item)"
        >
          <img
            v-if="item.kind === 'image'"
            :src="item.src"
            :alt="item.caption"
            loading="lazy"
            class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          >
          <img
            v-else-if="item.poster || props.thumbnails[item.id]"
            :src="item.poster || props.thumbnails[item.id]"
            :alt="item.caption"
            loading="lazy"
            class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          >
          <div
            v-else
            class="flex h-full w-full flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_center,_#3b1c54_0%,_#180d28_100%)] text-[var(--accent-gold)]"
          >
            <svg class="h-8 w-8" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
          </div>

          <span
            v-if="item.kind === 'video'"
            class="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm"
            aria-hidden="true"
          >
            <svg class="h-3.5 w-3.5 translate-x-[0.5px]" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
          </span>

          <div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-2.5">
            <p class="font-handwriting line-clamp-2 text-base font-bold leading-snug text-white">
              {{ item.caption }}
            </p>
          </div>
        </button>
      </div>
    </div>
  </section>
</template>
