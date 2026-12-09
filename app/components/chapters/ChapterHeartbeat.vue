<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import gsap from 'gsap'
import type { StoryConfig } from '#shared/types/experience'
import CharRevealText from '~/components/ui/CharRevealText.vue'

const props = defineProps<{
  story: StoryConfig
  reducedMotion?: boolean
}>()

const emit = defineEmits<{
  charge: [progress: number]
  beat: []
  unlock: []
}>()

const passcodeInput = ref('')
const passcodeError = ref(false)
const passcodeVerified = ref(false)
const unlockedPasscode = computed(() => !props.story.passcode || passcodeVerified.value)

const isOpening = ref(false)
const flashActive = ref(false)

const boxRef = ref<HTMLElement | null>(null)
const lidRef = ref<HTMLElement | null>(null)
const burstRef = ref<HTMLElement | null>(null)

const spotlightX = ref(0)
const glarePos = ref('-100% -100%')
const tiltTransform = ref('perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)')

const dustMotes = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${(i * 37) % 100}%`,
  top: `${(i * 53) % 100}%`,
  size: `${2 + (i % 3)}px`,
  delay: `${(i % 7) * 0.6}s`,
  duration: `${5 + (i % 5)}s`,
}))

const burstParticles = Array.from({ length: 24 }, (_, i) => {
  const angle = (i / 24) * Math.PI * 2
  const dist = 95 + (i % 4) * 35
  return {
    id: i,
    tx: Math.cos(angle) * dist,
    ty: Math.sin(angle) * dist - 45,
    color: i % 3 === 0 ? '#f7cf78' : i % 2 === 0 ? '#ff5d8f' : '#fff8fb',
    size: 6 + (i % 4) * 2,
  }
})

let timers: ReturnType<typeof setTimeout>[] = []

function checkPasscode() {
  if (!props.story.passcode) {
    passcodeVerified.value = true
    return
  }
  if (passcodeInput.value.trim().toLowerCase() === props.story.passcode.trim().toLowerCase()) {
    passcodeError.value = false
    passcodeVerified.value = true
    emit('beat')
  } else {
    passcodeError.value = true
  }
}

function onStagePointerMove(e: PointerEvent) {
  if (isOpening.value || props.reducedMotion) return
  spotlightX.value = ((e.clientX / Math.max(window.innerWidth, 1)) - 0.5) * 44
  if (!boxRef.value) return
  const rect = boxRef.value.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  if (x >= -40 && x <= rect.width + 40 && y >= -40 && y <= rect.height + 40) {
    const cx = rect.width / 2
    const cy = rect.height / 2
    const rx = ((y - cy) / cy) * -14
    const ry = ((cx - x) / cx) * -14
    tiltTransform.value = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(1.07)`
    glarePos.value = `${(x / rect.width) * 100}% ${(y / rect.height) * 100}%`
  } else {
    tiltTransform.value = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)'
    glarePos.value = '-100% -100%'
  }
}

function openGift() {
  if (!unlockedPasscode.value || isOpening.value) return
  isOpening.value = true
  emit('beat')
  emit('charge', 1)

  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate([40, 70, 50])
  }

  if (props.reducedMotion) {
    emit('unlock')
    return
  }

  if (lidRef.value) {
    gsap.to(lidRef.value, {
      y: -130,
      rotate: 22,
      scale: 1.12,
      opacity: 0,
      duration: 0.75,
      ease: 'back.out(1.4)',
    })
  }

  timers.push(
    setTimeout(() => {
      if (burstRef.value) {
        gsap.fromTo(
          burstRef.value,
          { scale: 0, opacity: 0.95 },
          { scale: 1.45, opacity: 1, duration: 0.9, ease: 'power2.out' },
        )
      }
      document.querySelectorAll('.gift-burst-dot').forEach((el, idx) => {
        const p = burstParticles[idx]
        if (!p) return
        gsap.fromTo(
          el,
          { x: 0, y: 0, scale: 1, opacity: 1 },
          { x: p.tx, y: p.ty, scale: 0.2, opacity: 0, duration: 0.95, ease: 'power2.out' },
        )
      })
    }, 150),
  )

  timers.push(
    setTimeout(() => {
      flashActive.value = true
    }, 820),
  )

  timers.push(
    setTimeout(() => {
      emit('unlock')
    }, 1080),
  )
}

onBeforeUnmount(() => {
  timers.forEach(clearTimeout)
  timers = []
})
</script>

<template>
  <section
    class="relative z-20 flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden px-5 pb-8 pt-14 text-center"
    @pointermove="onStagePointerMove"
  >
    <!-- Soft Seamless Volumetric Ambient Glow (fades completely before edges) -->
    <div
      class="pointer-events-none fixed inset-0 transition-transform duration-150"
      :style="{
        transform: `translateX(${spotlightX}px)`,
        background: 'radial-gradient(circle 360px at 50% 42%, rgba(255,205,230,0.14) 0%, rgba(247,207,120,0.06) 44%, rgba(0,0,0,0) 74%)',
      }"
      aria-hidden="true"
    />

    <!-- Floating Stardust -->
    <div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <span
        v-for="m in dustMotes"
        :key="m.id"
        class="absolute rounded-full bg-white/75 animate-pulse"
        :style="{
          left: m.left,
          top: m.top,
          width: m.size,
          height: m.size,
          animationDelay: m.delay,
          animationDuration: m.duration,
        }"
      />
    </div>

    <!-- Greeting Whisper -->
    <div class="relative z-10 mb-5 max-w-2xl px-2">
      <p class="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--accent-gold)] sm:text-xs">
        Món quà nhỏ dành riêng cho em
      </p>
      <h1 class="font-display wish-glow mt-2 text-[clamp(1.75rem,4.3vw,3.1rem)] font-bold leading-snug text-white">
        <CharRevealText :text="props.story.greetingWhisper" :step-ms="24" />
      </h1>
    </div>

    <!-- Optional Passcode Gate -->
    <form
      v-if="!unlockedPasscode"
      class="glass-panel relative z-10 mt-2 w-full max-w-sm space-y-3 rounded-3xl p-6"
      @submit.prevent="checkPasscode"
    >
      <label for="secret-passcode" class="block text-sm font-medium text-[var(--text-secondary)]">
        Nhập mật mã bí mật của hai đứa để mở hộp quà nhé
      </label>
      <input
        id="secret-passcode"
        v-model="passcodeInput"
        type="text"
        autocomplete="off"
        placeholder="Nhập mật mã..."
        class="min-h-[44px] w-full rounded-full border border-[var(--border-glass)] bg-white/10 px-5 text-center text-base text-white placeholder:text-[var(--text-muted)] focus:border-[var(--accent-gold)] focus:outline-none"
      >
      <p v-if="passcodeError" class="text-sm text-[var(--accent-rose-soft)]" role="alert">
        Suýt đúng rồi đó, thử lại một chút nhé bé ơi!
      </p>
      <button
        type="submit"
        class="min-h-[46px] w-full rounded-full bg-gradient-to-r from-[#ff5d8f] to-[#f7cf78] px-6 font-bold text-[#140a1d] shadow-[var(--shadow-glow-rose)] transition active:scale-[0.98]"
      >
        Mở khóa hộp quà
      </button>
    </form>

    <!-- 3D Holographic Velvet Gift Box -->
    <div v-else class="relative z-10 mt-3 flex flex-col items-center gap-7">
      <div class="relative flex items-center justify-center">
        <!-- Volumetric Light Burst -->
        <div
          ref="burstRef"
          class="pointer-events-none absolute h-[380px] w-[380px] rounded-full opacity-0"
          style="background: radial-gradient(circle, rgba(247,207,120,0.92) 0%, rgba(255,93,143,0.45) 45%, rgba(255,93,143,0) 72%)"
          aria-hidden="true"
        />

        <!-- Burst Particles -->
        <div class="pointer-events-none absolute left-1/2 top-1/2 z-20" aria-hidden="true">
          <span
            v-for="p in burstParticles"
            :key="p.id"
            class="gift-burst-dot absolute rounded-full opacity-0"
            :style="{
              width: `${p.size}px`,
              height: `${p.size}px`,
              background: p.color,
              boxShadow: `0 0 10px ${p.color}`,
            }"
          />
        </div>

        <button
          ref="boxRef"
          type="button"
          class="preserve-3d relative h-[132px] w-[132px] cursor-pointer transition-transform duration-300 ease-out sm:h-[164px] sm:w-[164px]"
          :style="{ transform: tiltTransform }"
          aria-label="Chạm vào hộp quà để mở quà sinh nhật"
          @click="openGift"
        >
          <!-- Ambient glow behind gift -->
          <span
            class="pointer-events-none absolute -inset-6 rounded-full opacity-75 blur-xl"
            style="background: radial-gradient(circle, rgba(247,207,120,0.55), rgba(255,93,143,0.2) 60%, transparent 75%)"
            aria-hidden="true"
          />

          <!-- Gift Lid + Bow -->
          <div
            ref="lidRef"
            class="absolute -left-2 top-0 z-20 h-[36px] w-[148px] rounded-xl bg-gradient-to-br from-[#ff6d94] via-[#e62e6b] to-[#a81048] shadow-[0_10px_22px_rgba(0,0,0,0.45),inset_0_2px_6px_rgba(255,255,255,0.45)] sm:h-[44px] sm:w-[180px]"
          >
            <div class="absolute left-1/2 top-0 h-full w-6 -translate-x-1/2 bg-gradient-to-r from-[#f7cf78] via-[#ffe6a7] to-[#e5a93c]" />
            <!-- Bow Loops -->
            <div class="absolute -top-7 left-1/2 flex -translate-x-1/2 items-end gap-0.5 sm:-top-8">
              <span class="h-7 w-10 rounded-t-full rounded-bl-full bg-gradient-to-br from-[#ffe8ad] to-[#dda032] shadow-inner sm:h-8 sm:w-12" />
              <span class="h-7 w-10 rounded-t-full rounded-br-full bg-gradient-to-bl from-[#ffe8ad] to-[#dda032] shadow-inner sm:h-8 sm:w-12" />
            </div>
          </div>

          <!-- Gift Body -->
          <div class="absolute bottom-0 left-0 h-[100px] w-[132px] overflow-hidden rounded-xl bg-gradient-to-br from-[#ff4b7d] via-[#d81b5b] to-[#8f0b3c] shadow-[inset_-10px_-10px_24px_rgba(0,0,0,0.28),0_24px_45px_rgba(0,0,0,0.55)] sm:h-[124px] sm:w-[164px]">
            <div class="absolute left-1/2 top-0 h-full w-6 -translate-x-1/2 bg-gradient-to-r from-[#f7cf78] via-[#ffe6a7] to-[#e5a93c]" />
            <div
              class="pointer-events-none absolute inset-0 mix-blend-overlay"
              :style="{
                background: 'linear-gradient(105deg, transparent 20%, rgba(255,255,255,0.65) 28%, transparent 36%)',
                backgroundSize: '220% 220%',
                backgroundPosition: glarePos,
              }"
            />
          </div>
        </button>
      </div>

      <button
        type="button"
        class="glass-pill-btn animate-pulse rounded-full border-[var(--border-glass-gold)] px-6 py-3 text-sm font-semibold tracking-wide text-white shadow-[var(--shadow-glow-gold)] sm:px-7 sm:py-3.5 sm:text-base"
        @click="openGift"
      >
        Chạm để mở quà nhé (nhớ bật tiếng 🎧)
      </button>
    </div>

    <!-- Smooth Warm White Flash Overlay -->
    <div
      class="pointer-events-none fixed inset-0 z-50 bg-[#fff7fb] transition-opacity duration-300"
      :class="flashActive ? 'opacity-90' : 'opacity-0'"
      aria-hidden="true"
    />
  </section>
</template>
