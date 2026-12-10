<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { DEFAULT_STORY } from '#shared/default-story'
import type { ExperiencePayload, MemoryItem, TelemetryRecord, WishRecord } from '#shared/types/experience'

definePageMeta({
  title: 'Gift Studio — Quản trị Thiệp Sinh Nhật',
})

const isAuthenticated = ref(false)
const secretInput = ref('')
const authError = ref('')
const activeTab = ref<'story' | 'media' | 'inbox'>('story')
const statusBanner = ref('')
const isSaving = ref(false)
const aiBusyId = ref<string | null>(null)

const storyForm = reactive({
  recipientNickname: DEFAULT_STORY.recipientNickname,
  passcode: DEFAULT_STORY.passcode || '',
  greetingWhisper: DEFAULT_STORY.greetingWhisper,
  candleWishPrompt: DEFAULT_STORY.candleWishPrompt,
  letterTitle: DEFAULT_STORY.letterTitle,
  letterParagraphsText: DEFAULT_STORY.letterParagraphs.join('\n\n'),
  letterSignature: DEFAULT_STORY.letterSignature,
  voiceNoteUrl: DEFAULT_STORY.voiceNoteUrl || '',
})

const memories = ref<MemoryItem[]>([])
const mediaEdits = reactive<Record<string, { caption: string; backNote: string; dateLabel: string }>>({})
const initialMediaEdits: Record<string, { caption: string; backNote: string; dateLabel: string }> = {}
const inbox = ref<{ wishes: WishRecord[]; events: TelemetryRecord[] }>({ wishes: [], events: [] })
const persistenceWarning = ref('')

async function loadStudioData() {
  const [exp, box] = await Promise.all([
    $fetch<ExperiencePayload>('/api/experience'),
    $fetch<{ wishes: WishRecord[]; events: TelemetryRecord[] }>('/api/admin/inbox'),
  ])

  storyForm.recipientNickname = exp.story.recipientNickname
  storyForm.passcode = exp.story.passcode || ''
  storyForm.greetingWhisper = exp.story.greetingWhisper
  storyForm.candleWishPrompt = exp.story.candleWishPrompt
  storyForm.letterTitle = exp.story.letterTitle
  storyForm.letterParagraphsText = exp.story.letterParagraphs.join('\n\n')
  storyForm.letterSignature = exp.story.letterSignature
  storyForm.voiceNoteUrl = exp.story.voiceNoteUrl || ''

  memories.value = exp.memories
  for (const m of exp.memories) {
    const snapshot = {
      caption: m.caption,
      backNote: m.backNote,
      dateLabel: m.dateLabel || '',
    }
    mediaEdits[m.id] = { ...snapshot }
    initialMediaEdits[m.id] = { ...snapshot }
  }
  inbox.value = box
}

onMounted(async () => {
  try {
    await loadStudioData()
    isAuthenticated.value = true
  } catch {
    isAuthenticated.value = false
  }
})

async function login() {
  authError.value = ''
  try {
    await $fetch('/api/admin/session', {
      method: 'POST',
      body: { secret: secretInput.value },
    })
    await loadStudioData()
    isAuthenticated.value = true
  } catch {
    authError.value = 'Mật khẩu quản trị không đúng.'
  }
}

async function saveStory() {
  isSaving.value = true
  statusBanner.value = ''
  persistenceWarning.value = ''
  try {
    const paragraphs = storyForm.letterParagraphsText
      .split(/\n{2,}/)
      .map(s => s.trim())
      .filter(Boolean)

    const res = await $fetch<{ ok: boolean; persisted: boolean; storage: string }>('/api/admin/story', {
      method: 'PUT',
      body: {
        story: {
          recipientNickname: storyForm.recipientNickname,
          passcode: storyForm.passcode,
          greetingWhisper: storyForm.greetingWhisper,
          candleWishPrompt: storyForm.candleWishPrompt,
          letterTitle: storyForm.letterTitle,
          letterParagraphs: paragraphs.length ? paragraphs : DEFAULT_STORY.letterParagraphs,
          letterSignature: storyForm.letterSignature,
          voiceNoteUrl: storyForm.voiceNoteUrl,
        },
      },
    })
    if (!res.persisted) {
      persistenceWarning.value =
        'Cảnh báo: Firestore chưa kết nối hoặc hết hạn chờ — thay đổi chỉ được lưu tạm trong bộ nhớ phiên và sẽ mất khi Vercel khởi động lại container.'
    } else {
      statusBanner.value = 'Đã lưu kịch bản & bức thư lên Firestore thành công!'
    }
  } catch {
    statusBanner.value = 'Lỗi khi lưu kịch bản.'
  } finally {
    isSaving.value = false
  }
}

async function saveAllMedia() {
  isSaving.value = true
  statusBanner.value = ''
  persistenceWarning.value = ''
  try {
    const dirtyOverrides: Record<string, { caption: string; backNote: string; dateLabel: string }> = {}
    for (const [id, curr] of Object.entries(mediaEdits)) {
      const init = initialMediaEdits[id]
      if (!init || curr.caption !== init.caption || curr.backNote !== init.backNote || curr.dateLabel !== init.dateLabel) {
        dirtyOverrides[id] = { ...curr }
      }
    }

    if (Object.keys(dirtyOverrides).length === 0) {
      statusBanner.value = 'Không có thay đổi nào cần lưu.'
      return
    }

    const res = await $fetch<{ ok: boolean; persisted: boolean; storage: string }>('/api/admin/story', {
      method: 'PUT',
      body: { mediaOverrides: dirtyOverrides },
    })

    for (const [id, curr] of Object.entries(dirtyOverrides)) {
      initialMediaEdits[id] = { ...curr }
    }

    if (!res.persisted) {
      persistenceWarning.value =
        'Cảnh báo: Firestore chưa kết nối — lời nhắn kỷ niệm chỉ đang lưu tạm trong bộ nhớ phiên.'
    } else {
      statusBanner.value = `Đã lưu ${Object.keys(dirtyOverrides).length} kỷ niệm được chỉnh sửa lên Firestore!`
    }
  } catch {
    statusBanner.value = 'Lỗi khi lưu danh sách kỷ niệm.'
  } finally {
    isSaving.value = false
  }
}

async function suggestCaption(item: MemoryItem) {
  aiBusyId.value = item.id
  try {
    const res = await $fetch<{ caption: string; backNote: string }>('/api/admin/ai-caption', {
      method: 'POST',
      body: {
        filename: item.filename,
        hint: mediaEdits[item.id]?.caption || item.filename,
      },
    })
    if (mediaEdits[item.id]) {
      mediaEdits[item.id]!.caption = res.caption
      mediaEdits[item.id]!.backNote = res.backNote
    }
  } finally {
    aiBusyId.value = null
  }
}

async function refreshInbox() {
  inbox.value = await $fetch<{ wishes: WishRecord[]; events: TelemetryRecord[] }>('/api/admin/inbox')
}
</script>

<template>
  <div class="min-h-[100dvh] bg-[#090814] px-4 py-10 text-white sm:px-8">
    <div class="mx-auto max-w-5xl">
      <div class="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="font-display text-3xl font-semibold text-white">Gift Studio CMS</h1>
          <p class="mt-1 text-sm text-[var(--text-secondary)]">
            Tùy chỉnh kịch bản, lời nhắn mặt sau 33+ kỷ niệm và xem hồi âm của bé yêu
          </p>
        </div>
        <NuxtLink
          to="/"
          class="glass-pill-btn inline-flex items-center rounded-full px-5 text-sm font-medium"
        >
          Mở xem thiệp chính
        </NuxtLink>
      </div>

      <!-- Login Gate -->
      <div v-if="!isAuthenticated" class="glass-panel mx-auto max-w-md rounded-3xl p-7">
        <h2 class="font-display text-xl font-semibold">Đăng nhập Studio</h2>
        <form class="mt-4 space-y-4" @submit.prevent="login">
          <div>
            <label for="admin-secret" class="mb-1.5 block text-sm text-[var(--text-secondary)]">
              Admin Secret Key
            </label>
            <input
              id="admin-secret"
              v-model="secretInput"
              type="password"
              required
              class="min-h-[44px] w-full rounded-xl border border-[var(--border-glass)] bg-white/10 px-4 text-white focus:border-[var(--accent-gold)] focus:outline-none"
            >
          </div>
          <p v-if="authError" class="text-sm text-[var(--accent-rose-soft)]">{{ authError }}</p>
          <button
            type="submit"
            class="min-h-[44px] w-full rounded-full bg-gradient-to-r from-[#ff5d8f] to-[#f5c469] font-semibold text-[#070711]"
          >
            Đăng nhập
          </button>
        </form>
      </div>

      <!-- Studio Tabs -->
      <div v-else class="space-y-6">
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="min-h-[44px] rounded-full px-5 text-sm font-semibold transition"
            :class="activeTab === 'story' ? 'bg-[var(--accent-gold)] text-[#070711]' : 'glass-pill-btn'"
            @click="activeTab = 'story'"
          >
            Kịch bản & Thư tình
          </button>
          <button
            type="button"
            class="min-h-[44px] rounded-full px-5 text-sm font-semibold transition"
            :class="activeTab === 'media' ? 'bg-[var(--accent-gold)] text-[#070711]' : 'glass-pill-btn'"
            @click="activeTab = 'media'"
          >
            Kho Ký Ức ({{ memories.length }})
          </button>
          <button
            type="button"
            class="min-h-[44px] rounded-full px-5 text-sm font-semibold transition"
            :class="activeTab === 'inbox' ? 'bg-[var(--accent-gold)] text-[#070711]' : 'glass-pill-btn'"
            @click="activeTab = 'inbox'; refreshInbox()"
          >
            Hộp thư của Bé ({{ inbox.wishes.length }})
          </button>
        </div>

        <div
          v-if="persistenceWarning"
          role="alert"
          class="rounded-2xl border border-[#ff5d8f]/50 bg-[#ff5d8f]/15 px-4 py-3 text-sm text-[#ff9ebb]"
        >
          {{ persistenceWarning }}
        </div>

        <div
          v-if="statusBanner"
          class="rounded-2xl border border-[var(--border-glass-gold)] bg-[var(--accent-gold)]/15 px-4 py-3 text-sm text-[var(--accent-gold)]"
        >
          {{ statusBanner }}
        </div>

        <!-- TAB 1: Story & Letter -->
        <form v-if="activeTab === 'story'" class="glass-panel space-y-5 rounded-3xl p-6 sm:p-8" @submit.prevent="saveStory">
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="mb-1.5 block text-sm text-[var(--text-secondary)]">Tên thân mật của bé</label>
              <input v-model="storyForm.recipientNickname" type="text" class="min-h-[44px] w-full rounded-xl border border-[var(--border-glass)] bg-white/10 px-4 text-white">
            </div>
            <div>
              <label class="mb-1.5 block text-sm text-[var(--text-secondary)]">Mật mã bí mật (để trống nếu không cần)</label>
              <input v-model="storyForm.passcode" type="text" placeholder="Ví dụ: 1402" class="min-h-[44px] w-full rounded-xl border border-[var(--border-glass)] bg-white/10 px-4 text-white">
            </div>
          </div>

          <div>
            <label class="mb-1.5 block text-sm text-[var(--text-secondary)]">Lời thì thầm Chương 1</label>
            <input v-model="storyForm.greetingWhisper" type="text" class="min-h-[44px] w-full rounded-xl border border-[var(--border-glass)] bg-white/10 px-4 text-white">
          </div>

          <div>
            <label class="mb-1.5 block text-sm text-[var(--text-secondary)]">Lời dẫn trước khi thổi nến Chương 2</label>
            <input v-model="storyForm.candleWishPrompt" type="text" class="min-h-[44px] w-full rounded-xl border border-[var(--border-glass)] bg-white/10 px-4 text-white">
          </div>

          <div>
            <label class="mb-1.5 block text-sm text-[var(--text-secondary)]">Tiêu đề bức thư Chương 4</label>
            <input v-model="storyForm.letterTitle" type="text" class="min-h-[44px] w-full rounded-xl border border-[var(--border-glass)] bg-white/10 px-4 text-white">
          </div>

          <div>
            <label class="mb-1.5 block text-sm text-[var(--text-secondary)]">Nội dung bức thư (cách đoạn bằng 1 dòng trống)</label>
            <textarea v-model="storyForm.letterParagraphsText" rows="7" class="w-full rounded-2xl border border-[var(--border-glass)] bg-white/10 p-4 text-white" />
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="mb-1.5 block text-sm text-[var(--text-secondary)]">Chữ ký cuối thư</label>
              <input v-model="storyForm.letterSignature" type="text" class="min-h-[44px] w-full rounded-xl border border-[var(--border-glass)] bg-white/10 px-4 text-white">
            </div>
            <div>
              <label class="mb-1.5 block text-sm text-[var(--text-secondary)]">Link Voice Note (tùy chọn)</label>
              <input v-model="storyForm.voiceNoteUrl" type="url" placeholder="https://..." class="min-h-[44px] w-full rounded-xl border border-[var(--border-glass)] bg-white/10 px-4 text-white">
            </div>
          </div>

          <button
            type="submit"
            :disabled="isSaving"
            class="min-h-[48px] rounded-full bg-gradient-to-r from-[#ff5d8f] to-[#f5c469] px-7 py-3 font-semibold text-[#070711]"
          >
            {{ isSaving ? 'Đang lưu...' : 'Lưu kịch bản & thư tình' }}
          </button>
        </form>

        <!-- TAB 2: Media Captions -->
        <div v-else-if="activeTab === 'media'" class="space-y-5">
          <div class="flex items-center justify-between">
            <p class="text-sm text-[var(--text-secondary)]">
              Ảnh & video mới thả vào `assets/images` hoặc `assets/videos` sẽ tự động xuất hiện ở đây sau khi sync/build.
            </p>
            <button
              type="button"
              :disabled="isSaving"
              class="min-h-[44px] rounded-full bg-gradient-to-r from-[#ff5d8f] to-[#f5c469] px-6 font-semibold text-[#070711]"
              @click="saveAllMedia"
            >
              {{ isSaving ? 'Đang lưu...' : 'Lưu tất cả lời nhắn' }}
            </button>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div
              v-for="item in memories"
              :key="item.id"
              class="glass-panel flex flex-col gap-3 rounded-2xl p-4"
            >
              <div class="flex items-center gap-3">
                <img
                  v-if="item.kind === 'image' || item.poster"
                  :src="item.kind === 'image' ? item.src : item.poster"
                  :alt="item.filename"
                  class="h-16 w-16 rounded-lg object-cover"
                >
                <div v-else class="flex h-16 w-16 items-center justify-center rounded-lg bg-[#1d1333] text-xs text-[var(--accent-gold)]">
                  MP4
                </div>
                <div class="min-w-0 flex-1">
                  <p class="truncate font-semibold text-white">{{ item.filename }}</p>
                  <p class="text-xs text-[var(--text-muted)]">{{ item.id }}</p>
                </div>
                <button
                  type="button"
                  :disabled="aiBusyId === item.id"
                  class="glass-pill-btn rounded-full px-3 text-xs font-semibold text-[var(--accent-gold)]"
                  @click="suggestCaption(item)"
                >
                  {{ aiBusyId === item.id ? 'Đang viết...' : 'Gợi ý AI' }}
                </button>
              </div>

              <input
                v-if="mediaEdits[item.id]"
                v-model="mediaEdits[item.id]!.caption"
                type="text"
                placeholder="Caption mặt trước..."
                class="min-h-[44px] rounded-xl border border-[var(--border-glass)] bg-white/10 px-3 text-sm text-white"
              >
              <input
                v-if="mediaEdits[item.id]"
                v-model="mediaEdits[item.id]!.dateLabel"
                type="text"
                placeholder="Ngày kỷ niệm (ví dụ: 14/02/2026)"
                class="min-h-[44px] rounded-xl border border-[var(--border-glass)] bg-white/10 px-3 text-sm text-white"
              >
              <textarea
                v-if="mediaEdits[item.id]"
                v-model="mediaEdits[item.id]!.backNote"
                rows="2"
                placeholder="Lời nhắn bí mật mặt sau..."
                class="rounded-xl border border-[var(--border-glass)] bg-white/10 p-3 text-sm text-white"
              />
            </div>
          </div>
        </div>

        <!-- TAB 3: Real-time Inbox -->
        <div v-else class="grid gap-6 lg:grid-cols-2">
          <div class="glass-panel rounded-3xl p-6">
            <div class="mb-4 flex items-center justify-between">
              <h2 class="font-display text-xl font-semibold">Điều ước & Hồi âm của Bé</h2>
              <button type="button" class="glass-pill-btn rounded-full px-4 text-xs" @click="refreshInbox">
                Làm mới
              </button>
            </div>
            <div v-if="inbox.wishes.length === 0" class="text-sm text-[var(--text-muted)]">
              Chưa có điều ước nào được gửi lên Sao Băng.
            </div>
            <div v-else class="space-y-3">
              <div v-for="(w, i) in inbox.wishes" :key="i" class="rounded-2xl border border-[var(--border-glass)] bg-white/5 p-4">
                <p class="text-xs text-[var(--accent-gold)]">{{ new Date(w.createdAt).toLocaleString('vi-VN') }} · {{ w.reaction || 'Không chọn cảm xúc' }}</p>
                <p class="mt-1.5 font-medium text-white">“{{ w.wishText }}”</p>
                <p class="mt-2 text-xs text-[var(--text-secondary)]">Ngôi sao đáp: {{ w.oracleReply }}</p>
              </div>
            </div>
          </div>

          <div class="glass-panel rounded-3xl p-6">
            <h2 class="font-display mb-4 text-xl font-semibold">Nhật ký trải nghiệm</h2>
            <div v-if="inbox.events.length === 0" class="text-sm text-[var(--text-muted)]">
              Chưa có sự kiện nào được ghi nhận.
            </div>
            <ul v-else class="space-y-2.5 text-sm">
              <li v-for="(ev, i) in inbox.events" :key="i" class="flex items-center justify-between rounded-xl bg-white/5 px-4 py-2.5">
                <span class="font-medium text-[var(--accent-rose-soft)]">{{ ev.milestone }}</span>
                <span class="text-xs text-[var(--text-muted)]">{{ new Date(ev.createdAt).toLocaleString('vi-VN') }}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
