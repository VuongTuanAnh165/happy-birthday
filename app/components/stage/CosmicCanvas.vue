<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { ChapterId } from '#shared/types/experience'
import { createCosmicStage, type CosmicStageController } from '~/composables/useCosmicStage'

const props = defineProps<{
  chapter: ChapterId
  dimmed?: boolean
  reducedMotion?: boolean
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
let controller: CosmicStageController | null = null

const skyGradientClass = computed(() => {
  if (props.chapter === 'heartbeat') {
    return 'bg-[radial-gradient(ellipse_at_top,_#1e133b_0%,_#0d0920_52%,_#060510_100%)]'
  }
  if (props.chapter === 'candle') {
    return 'bg-[radial-gradient(ellipse_at_center,_#3b1c4c_0%,_#1e1036_58%,_#0c081a_100%)]'
  }
  return 'bg-[radial-gradient(ellipse_at_top_left,_#4d1f54_0%,_#24113d_50%,_#110922_100%)]'
})

onMounted(() => {
  if (!canvasRef.value) return
  const isMobile = window.innerWidth <= 768
  controller = createCosmicStage({
    reducedMotion: props.reducedMotion,
    isMobile,
  })
  controller.mount(canvasRef.value)
})

onBeforeUnmount(() => {
  controller?.dispose()
  controller = null
})

defineExpose({
  setChapter: (ch: Parameters<CosmicStageController['setChapter']>[0]) => controller?.setChapter(ch),
  setHeartbeatCharge: (p: number) => controller?.setHeartbeatCharge(p),
  setCandleLit: (lit: boolean) => controller?.setCandleLit(lit),
  setWindIntensity: (v: number) => controller?.setWindIntensity(v),
  setReducedMotion: (v: boolean) => controller?.setReducedMotion(v),
  setPaused: (p: boolean) => controller?.setPaused(p),
})
</script>

<template>
  <div
    class="cosmic-backdrop pointer-events-none fixed inset-0 z-0 overflow-hidden transition-all duration-1000"
    :class="[skyGradientClass, props.dimmed ? 'brightness-[0.22]' : 'brightness-100']"
  >
    <template v-if="props.chapter !== 'heartbeat'">
      <div
        class="aurora-blob -left-24 -top-24 h-[440px] w-[440px] opacity-40"
        style="background: radial-gradient(circle, rgba(255, 93, 143, 0.72) 0%, transparent 70%)"
        aria-hidden="true"
      />
      <div
        class="aurora-blob -bottom-24 -right-24 h-[460px] w-[460px] opacity-35"
        style="background: radial-gradient(circle, rgba(167, 139, 250, 0.7) 0%, transparent 70%); animation-delay: -6s"
        aria-hidden="true"
      />
      <div
        class="aurora-blob left-1/3 top-1/4 h-[380px] w-[380px] opacity-25"
        style="background: radial-gradient(circle, rgba(247, 207, 120, 0.55) 0%, transparent 70%); animation-duration: 24s"
        aria-hidden="true"
      />
    </template>

    <canvas ref="canvasRef" class="relative z-10 block h-full w-full" />
  </div>
</template>
