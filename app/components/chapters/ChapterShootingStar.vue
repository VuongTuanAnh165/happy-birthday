<script setup lang="ts">
import { ref } from 'vue'
import type { StoryConfig } from '#shared/types/experience'

const props = defineProps<{
  story: StoryConfig
}>()

const emit = defineEmits<{
  shootingStar: []
  replayMemories: []
}>()

const QUICK_REACTIONS = [
  'Em xúc động muốn khóc luôn 🥺',
  'Yêu anh nhiều lắm ❤️',
  'Món quà tuyệt nhất tuổi mới ✨',
] as const

const wishText = ref('')
const selectedReaction = ref<string>(QUICK_REACTIONS[1])
const isSubmitting = ref(false)
const submitError = ref('')
const oracleBlessing = ref('')
const isSubmitted = ref(false)

async function submitWish() {
  if (!wishText.value.trim() || isSubmitting.value) return
  submitError.value = ''
  isSubmitting.value = true
  emit('shootingStar')

  try {
    const res = await $fetch<{ ok: boolean; blessing: string }>('/api/wish', {
      method: 'POST',
      body: {
        wishText: wishText.value.trim(),
        reaction: selectedReaction.value,
      },
    })
    oracleBlessing.value = res.blessing
    isSubmitted.value = true
  } catch {
    submitError.value = 'Mạng hơi chập chờn một chút, em bấm gửi lại nhé!'
  } finally {
    isSubmitting.value = false
  }
}

async function downloadKeepsake() {
  const canvas = document.createElement('canvas')
  canvas.width = 900
  canvas.height = 1140
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height)
  grad.addColorStop(0, '#3b1c4c')
  grad.addColorStop(0.55, '#1b1033')
  grad.addColorStop(1, '#080716')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.fillStyle = 'rgba(247, 207, 120, 0.58)'
  for (let i = 0; i < 65; i++) {
    const x = (Math.sin(i * 19.3) * 0.5 + 0.5) * canvas.width
    const y = (Math.cos(i * 31.7) * 0.5 + 0.5) * canvas.height
    ctx.beginPath()
    ctx.arc(x, y, (i % 3) + 1, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.strokeStyle = 'rgba(247, 207, 120, 0.55)'
  ctx.lineWidth = 3
  ctx.strokeRect(48, 48, canvas.width - 96, canvas.height - 96)

  ctx.fillStyle = '#f7cf78'
  ctx.font = '600 28px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.fillText('HAPPY BIRTHDAY KEEPSAKE', canvas.width / 2, 130)

  ctx.fillStyle = '#fff8fb'
  ctx.font = 'bold 54px Georgia, serif'
  ctx.fillText(props.story.recipientNickname, canvas.width / 2, 210)

  ctx.fillStyle = '#f2e2f7'
  ctx.font = '24px sans-serif'
  ctx.fillText(new Date().toLocaleDateString('vi-VN'), canvas.width / 2, 260)

  const maxBodyY = canvas.height - 190
  const wrapText = (text: string, startY: number, color: string, font: string) => {
    ctx.fillStyle = color
    ctx.font = font
    let y = startY
    for (const para of text.split(/\r?\n/)) {
      const words = para.split(' ')
      let line = ''
      for (const w of words) {
        if (y > maxBodyY) return y
        const test = line ? `${line} ${w}` : w
        if (ctx.measureText(test).width > 720) {
          ctx.fillText(line, canvas.width / 2, y)
          line = w
          y += 40
        } else {
          line = test
        }
      }
      if (line && y <= maxBodyY) {
        ctx.fillText(line, canvas.width / 2, y)
        y += 44
      }
    }
    return y
  }

  let cursorY = 365
  cursorY = wrapText(`“${wishText.value.trim()}”`, cursorY, '#ff9ebb', 'italic 30px Georgia, serif')
  cursorY += 28
  wrapText(oracleBlessing.value, cursorY, '#fff8fb', '26px sans-serif')

  ctx.fillStyle = '#f7cf78'
  ctx.font = 'italic 34px Georgia, serif'
  ctx.fillText(props.story.letterSignature, canvas.width / 2, canvas.height - 110)

  canvas.toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.download = `happy-birthday-${Date.now()}.png`
    link.href = url
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
  }, 'image/png')

  $fetch('/api/telemetry', {
    method: 'POST',
    body: { milestone: 'keepsake_saved' },
  }).catch(() => {})
}
</script>

<template>
  <section class="relative z-20 flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden px-4 py-14 sm:px-6">
    <div class="glass-panel max-h-[86dvh] w-full max-w-xl overflow-y-auto rounded-[2rem] p-5 sm:p-8">
      <template v-if="!isSubmitted">
        <p class="text-center text-xs font-bold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
          Điều kỳ diệu cuối cùng
        </p>
        <h2 class="font-display wish-glow mt-2 text-center text-[clamp(2rem,4.5vw,3rem)] font-bold text-white">
          Gửi điều ước lên Sao Băng
        </h2>
        <p class="mt-1.5 text-center text-sm font-medium text-[var(--text-secondary)]">
          Viết điều ước tuổi mới hoặc lời nhắn nhỏ cho anh — anh sẽ nhận được tín hiệu ngay lập tức.
        </p>

        <form class="mt-5 space-y-4" @submit.prevent="submitWish">
          <div>
            <label for="birthday-wish-input" class="mb-1.5 block text-sm font-semibold text-[var(--text-primary)]">
              Điều ước hoặc lời nhắn nhỏ của em
            </label>
            <textarea
              id="birthday-wish-input"
              v-model="wishText"
              rows="3"
              maxlength="500"
              required
              placeholder="Ví dụ: Tuổi mới chỉ mong hai đứa luôn bình an và đi thật nhiều nơi cùng nhau..."
              class="w-full rounded-2xl border border-[var(--border-glass)] bg-white/10 p-3.5 text-base font-medium text-white placeholder:text-[var(--text-muted)] focus:border-[var(--accent-gold)] focus:outline-none"
            />
          </div>

          <div>
            <p class="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Cảm xúc lúc này của em
            </p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="pill in QUICK_REACTIONS"
                :key="pill"
                type="button"
                class="min-h-[44px] rounded-full border px-4 py-1.5 text-xs font-semibold transition sm:text-sm"
                :class="
                  selectedReaction === pill
                    ? 'border-[var(--accent-gold)] bg-[var(--accent-gold)]/20 text-[var(--accent-gold)]'
                    : 'border-[var(--border-glass)] bg-white/5 text-[var(--text-secondary)] hover:bg-white/10'
                "
                @click="selectedReaction = pill"
              >
                {{ pill }}
              </button>
            </div>
          </div>

          <p v-if="submitError" class="text-sm text-[var(--accent-rose-soft)]" role="alert">
            {{ submitError }}
          </p>

          <button
            type="submit"
            :disabled="isSubmitting || !wishText.trim()"
            class="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff5d8f] to-[#f7cf78] px-6 py-3 text-base font-bold text-[#140a1d] shadow-[var(--shadow-glow-gold)] transition hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50"
          >
            <span>{{ isSubmitting ? 'Đang gửi lên bầu trời...' : 'Thả điều ước lên Sao Băng ✨' }}</span>
          </button>
        </form>
      </template>

      <template v-else>
        <div class="text-center">
          <div class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border-glass-gold)] bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]">
            <svg class="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2l2.4 7.2H22l-6 4.4 2.3 7.4L12 16.5 5.7 21 8 13.6 2 9.2h7.6L12 2z" />
            </svg>
          </div>

          <h2 class="font-display wish-glow text-[clamp(1.9rem,4.2vw,2.8rem)] font-bold text-white">
            Ngôi sao Sinh nhật đã nhận tín hiệu!
          </h2>

          <div class="mt-4 rounded-2xl border border-[var(--border-glass-gold)] bg-white/5 p-4 text-left">
            <p class="text-xs font-bold uppercase tracking-widest text-[var(--accent-gold)]">
              Lời chúc từ bầu trời đêm
            </p>
            <p class="mt-1.5 text-base font-medium leading-relaxed text-white">
              {{ oracleBlessing }}
            </p>
          </div>

          <p class="mt-3 text-xs font-medium text-[var(--text-muted)]">
            Tín hiệu và lời nhắn của em đã được gửi về hộp thư bí mật của anh rồi đó ❤️
          </p>

          <div class="mt-5 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              class="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff5d8f] to-[#f7cf78] px-5 py-3 text-sm font-bold text-[#140a1d] shadow-[var(--shadow-glow-rose)] transition active:scale-95"
              @click="downloadKeepsake"
            >
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Lưu thiệp kỷ niệm</span>
            </button>

            <button
              type="button"
              class="glass-pill-btn inline-flex flex-1 items-center justify-center rounded-full px-5 py-3 text-sm font-semibold"
              @click="emit('replayMemories')"
            >
              Ngắm lại bầu trời kỷ niệm
            </button>
          </div>
        </div>
      </template>
    </div>
  </section>
</template>
