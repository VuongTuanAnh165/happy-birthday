<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { DEFAULT_STORY } from '#shared/default-story'
import type { ExperiencePayload } from '#shared/types/experience'
import CosmicCanvas from '~/components/stage/CosmicCanvas.vue'
import FireworksCanvas from '~/components/stage/FireworksCanvas.vue'
import HudControls from '~/components/stage/HudControls.vue'
import ChapterHeartbeat from '~/components/chapters/ChapterHeartbeat.vue'
import ChapterCandleRitual from '~/components/chapters/ChapterCandleRitual.vue'
import ChapterMemoryGalaxy from '~/components/chapters/ChapterMemoryGalaxy.vue'
import ChapterLoveLetter from '~/components/chapters/ChapterLoveLetter.vue'
import ChapterShootingStar from '~/components/chapters/ChapterShootingStar.vue'
import { createStageDirector } from '~/composables/useStageDirector'
import { useSoundscape } from '~/composables/useSoundscape'
import { useVideoThumbnails } from '~/composables/useVideoThumbnails'
import { useVideoPreloader } from '~/composables/useVideoPreloader'

const { data: experience } = await useFetch<ExperiencePayload>('/api/experience', {
  default: () => ({
    story: DEFAULT_STORY,
    memories: [],
  }),
})

const cosmicRef = ref<InstanceType<typeof CosmicCanvas> | null>(null)
const fireworksRef = ref<InstanceType<typeof FireworksCanvas> | null>(null)
const reducedMotion = ref(false)
const isDimmed = ref(false)

const director = createStageDirector()
const soundscape = useSoundscape()
const { thumbnails, extractAll } = useVideoThumbnails()
const videoPreloader = useVideoPreloader()

let bgWarmTimer: ReturnType<typeof setTimeout> | null = null

onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  soundscape.preloadBgm()

  // Warm videos sequentially in background during Acts 1-2 so playback in Act 3 is instant.
  // Only fall back to client thumbnail extraction for videos lacking a pre-built static poster.
  bgWarmTimer = setTimeout(() => {
    const videos = experience.value.memories.filter(m => m.kind === 'video')
    if (videos.length > 0) {
      videoPreloader.enqueue(videos.map(v => v.src))
    }
    const missingPosters = videos
      .filter(v => !v.poster)
      .map(v => ({ id: v.id, src: v.src }))
    if (missingPosters.length > 0) {
      void extractAll(missingPosters)
    }
  }, 800)
})

onBeforeUnmount(() => {
  if (bgWarmTimer) clearTimeout(bgWarmTimer)
  videoPreloader.dispose()
  soundscape.dispose()
})

watch(director.currentChapter, (ch) => {
  cosmicRef.value?.setChapter(ch)
  if (ch === 'memories') {
    isDimmed.value = false
    soundscape.playSfx('firework')
    fireworksRef.value?.startCelebration()
  } else {
    fireworksRef.value?.stopCelebration()
    if (ch === 'star') {
      fireworksRef.value?.launchShootingStar()
    }
  }
})

function toggleReducedMotion() {
  reducedMotion.value = !reducedMotion.value
  cosmicRef.value?.setReducedMotion(reducedMotion.value)
}

async function onHeartbeatUnlock() {
  soundscape.playSfx('chime')
  soundscape.startBgm()
  await director.completeHeartbeatUnlock()
}

async function onLightCandle() {
  soundscape.playSfx('spark')
  soundscape.startBgm()
  cosmicRef.value?.setCandleLit(true)
  await director.lightCandle()
}

async function onBlowCandle() {
  cosmicRef.value?.setWindIntensity(0)
  cosmicRef.value?.setCandleLit(false)
  setTimeout(() => {
    if (director.currentChapter.value === 'candle') {
      isDimmed.value = true
    }
  }, 350)
  await director.blowOutCandle()
}

function onShootingStar() {
  soundscape.playSfx('star')
  fireworksRef.value?.launchShootingStar()
}
</script>

<template>
  <main class="experience-viewport">
    <CosmicCanvas
      ref="cosmicRef"
      :chapter="director.currentChapter.value"
      :dimmed="isDimmed"
      :reduced-motion="reducedMotion"
    />

    <FireworksCanvas ref="fireworksRef" :reduced-motion="reducedMotion" />

    <HudControls
      :current-chapter="director.currentChapter.value"
      :is-muted="soundscape.isMuted.value"
      :reduced-motion="reducedMotion"
      @toggle-mute="soundscape.toggleMute()"
      @toggle-reduced-motion="toggleReducedMotion"
    />

    <Transition name="chapter-fade" mode="out-in">
      <ChapterHeartbeat
        v-if="director.currentChapter.value === 'heartbeat'"
        key="heartbeat"
        :story="experience.story"
        :reduced-motion="reducedMotion"
        @charge="p => cosmicRef?.setHeartbeatCharge(p)"
        @beat="soundscape.playSfx('heartbeat')"
        @unlock="onHeartbeatUnlock"
      />

      <ChapterCandleRitual
        v-else-if="director.currentChapter.value === 'candle'"
        key="candle"
        :story="experience.story"
        :is-candle-lit="director.isCandleLit.value"
        :is-wish-countdown-done="director.isWishCountdownDone.value"
        @light="onLightCandle"
        @wish-ready="director.completeWishCountdown()"
        @wind="v => cosmicRef?.setWindIntensity(v)"
        @blow="onBlowCandle"
      />

      <ChapterMemoryGalaxy
        v-else-if="director.currentChapter.value === 'memories'"
        key="memories"
        :memories="experience.memories"
        :thumbnails="thumbnails"
        :viewed-memory-count="director.viewedMemoryCount.value"
        :can-reveal-letter="director.canRevealLetter.value"
        :nickname="experience.story.recipientNickname"
        :reduced-motion="reducedMotion"
        @viewed="id => director.recordMemoryViewed(id)"
        @duck-audio="duck => soundscape.duckBgm(duck)"
        @focus-change="focused => cosmicRef?.setPaused(focused)"
        @firework="() => { soundscape.playSfx('firework'); fireworksRef?.burst(0.5, 0.32) }"
        @open-letter="director.openLoveLetter()"
      />

      <ChapterLoveLetter
        v-else-if="director.currentChapter.value === 'letter'"
        key="letter"
        :story="experience.story"
        :reduced-motion="reducedMotion"
        @paper-sfx="soundscape.playSfx('paper')"
        @duck-audio="duck => soundscape.duckBgm(duck)"
        @back-to-memories="director.returnToMemories()"
        @next="director.proceedToShootingStar()"
      />

      <ChapterShootingStar
        v-else
        key="star"
        :story="experience.story"
        @shooting-star="onShootingStar"
        @replay-memories="director.returnToMemories()"
      />
    </Transition>
  </main>
</template>

<style scoped>
.chapter-fade-enter-active,
.chapter-fade-leave-active {
  transition: opacity 0.55s ease, transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}

.chapter-fade-enter-from {
  opacity: 0;
  transform: translateY(14px) scale(0.985);
}

.chapter-fade-leave-to {
  opacity: 0;
  transform: translateY(-10px) scale(0.985);
}
</style>
