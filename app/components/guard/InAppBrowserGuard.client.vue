<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { detectWebViewEnvironment, type WebViewStatus } from '#shared/utils/webview-detect'

const status = ref<WebViewStatus | null>(null)
const copied = ref(false)
const dismissed = ref(false)

onMounted(() => {
  const ua = navigator.userAgent || ''
  const touchPoints = navigator.maxTouchPoints || 0
  status.value = detectWebViewEnvironment(ua, touchPoints, window.location.href)
})

async function copyCurrentUrl() {
  try {
    await navigator.clipboard.writeText(window.location.href)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 2400)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <div
    v-if="status?.isBlockedWebView && !dismissed"
    role="dialog"
    aria-modal="true"
    aria-labelledby="webview-guard-title"
    class="fixed inset-0 z-[9999] flex items-center justify-center bg-[#070711]/95 px-5 backdrop-blur-xl"
  >
    <div class="glass-panel w-full max-w-md rounded-3xl p-7 text-center">
      <div class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[var(--border-glass-gold)] bg-white/5 text-[var(--accent-gold)]">
        <svg class="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 3l1.9 5.8L20 10.7l-4.5 3.6L17.2 20 12 16.6 6.8 20l1.7-5.7L4 10.7l6.1-1.9L12 3z" />
        </svg>
      </div>

      <h2 id="webview-guard-title" class="font-display text-2xl font-semibold text-white">
        Mở bằng trình duyệt để xem trọn vẹn nhé
      </h2>
      <p class="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
        Ứng dụng hiện tại có thể chặn hiệu ứng 3D, thổi nến bằng micro và âm thanh của món quà.
      </p>

      <div class="mt-5 rounded-2xl border border-[var(--border-glass-gold)] bg-white/5 p-4 text-left text-sm leading-relaxed text-[var(--text-primary)]">
        <p>1. Nhấn vào biểu tượng <strong>⋯</strong> hoặc <strong>Chia sẻ</strong> ở góc màn hình.</p>
        <p class="mt-1">2. Chọn <strong>“Mở bằng Safari / Chrome”</strong> (Open in Browser).</p>
      </div>

      <div class="mt-6 flex flex-col gap-3">
        <a
          v-if="status.chromeIntentUrl"
          :href="status.chromeIntentUrl"
          class="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff5d8f] to-[#f5c469] px-5 py-3 font-semibold text-[#070711] shadow-lg transition active:scale-[0.98]"
        >
          Mở ngay bằng Chrome
        </a>

        <button
          type="button"
          class="glass-pill-btn inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 font-medium"
          @click="copyCurrentUrl"
        >
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
          <span>{{ copied ? 'Đã sao chép đường link!' : 'Sao chép đường link' }}</span>
        </button>

        <button
          type="button"
          class="min-h-[44px] text-xs text-[var(--text-muted)] underline-offset-4 hover:underline"
          @click="dismissed = true"
        >
          Vẫn tiếp tục xem tại đây
        </button>
      </div>
    </div>
  </div>
</template>
