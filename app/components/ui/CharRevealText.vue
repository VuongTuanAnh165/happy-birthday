<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    text: string
    stepMs?: number
    baseDelayMs?: number
  }>(),
  {
    stepMs: 42,
    baseDelayMs: 120,
  },
)

const wordTokens = computed(() => {
  const words = props.text.trim().split(/\s+/).filter(Boolean)
  let charIndex = 0
  return words.map((word) => {
    const chars = Array.from(word).map((ch) => {
      const delay = props.baseDelayMs + charIndex * props.stepMs
      charIndex++
      return { ch, delay }
    })
    return chars
  })
})
</script>

<template>
  <span class="inline-block">
    <span
      v-for="(word, wIdx) in wordTokens"
      :key="wIdx"
      class="mr-[0.26em] inline-block whitespace-nowrap last:mr-0"
    >
      <span
        v-for="(item, cIdx) in word"
        :key="cIdx"
        class="char-reveal"
        :style="{ animationDelay: `${item.delay}ms` }"
      >{{ item.ch }}</span>
    </span>
  </span>
</template>
