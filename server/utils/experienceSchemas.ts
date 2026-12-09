import { z } from 'zod'
import { createError, getCookie, type H3Event } from 'h3'
import { DEFAULT_CAPTION_POOL } from '../../shared/default-story'
import { AI_PERSONALIZED_MEMORIES } from '../../shared/generated/ai-memories'
import type {
  ExperiencePayload,
  ManifestMediaEntry,
  MemoryItem,
  StoryConfig,
} from '../../shared/types/experience'
import { verifyAdminSession } from './hmacAuth'

export const ADMIN_SESSION_COOKIE = 'bday_admin_session'

export const wishInputSchema = z.object({
  wishText: z.string().trim().min(1, 'Điều ước không được để trống').max(600, 'Tối đa 600 ký tự'),
  reaction: z.string().trim().max(120).optional(),
})

export const telemetryInputSchema = z.object({
  milestone: z.enum(['unlocked', 'candle_lit', 'candle_blown', 'letter_opened', 'keepsake_saved']),
  meta: z.record(z.unknown()).optional(),
})

export const storyPatchSchema = z.object({
  story: z
    .object({
      recipientNickname: z.string().trim().min(1).max(60).optional(),
      passcode: z.string().trim().max(32).optional(),
      greetingWhisper: z.string().trim().min(1).max(260).optional(),
      candleWishPrompt: z.string().trim().min(1).max(260).optional(),
      letterTitle: z.string().trim().min(1).max(160).optional(),
      letterParagraphs: z.array(z.string().trim().min(1).max(800)).min(1).max(12).optional(),
      letterSignature: z.string().trim().min(1).max(120).optional(),
      voiceNoteUrl: z.string().trim().max(500).optional(),
    })
    .optional(),
  mediaOverrides: z
    .record(
      z.object({
        caption: z.string().trim().max(120).optional(),
        backNote: z.string().trim().max(400).optional(),
        dateLabel: z.string().trim().max(40).optional(),
        featured: z.boolean().optional(),
        order: z.number().int().min(0).max(5000).optional(),
      }),
    )
    .optional(),
})

export function interleaveManifest(manifest: readonly ManifestMediaEntry[]): ManifestMediaEntry[] {
  const images = manifest.filter(m => m.kind === 'image')
  const videos = manifest.filter(m => m.kind === 'video')
  const mixed: ManifestMediaEntry[] = []
  const maxLen = Math.max(images.length, videos.length)
  for (let i = 0; i < maxLen; i++) {
    const img = images[i]
    const vid = videos[i]
    if (img) mixed.push(img)
    if (vid) mixed.push(vid)
  }
  return mixed
}

export function mergeExperiencePayload(
  defaultStory: StoryConfig,
  storyOverrides: Partial<StoryConfig> | null,
  manifest: readonly ManifestMediaEntry[],
  mediaOverrides: Record<string, Partial<MemoryItem>>,
): ExperiencePayload {
  const story: StoryConfig = {
    ...defaultStory,
    ...(storyOverrides || {}),
    letterParagraphs:
      storyOverrides?.letterParagraphs?.length
        ? storyOverrides.letterParagraphs
        : defaultStory.letterParagraphs,
  }

  const orderedManifest = interleaveManifest(manifest)
  const memories: MemoryItem[] = orderedManifest
    .map((entry, idx) => {
      const ov = mediaOverrides[entry.id] || {}
      const aiEntry = AI_PERSONALIZED_MEMORIES[entry.id]
      const fallbackCaption =
        DEFAULT_CAPTION_POOL[idx % DEFAULT_CAPTION_POOL.length] ?? 'Một mảnh ký ức lấp lánh ✨'
      return {
        ...entry,
        caption: ov.caption?.trim() || aiEntry?.caption?.trim() || fallbackCaption,
        backNote:
          ov.backNote?.trim() ||
          aiEntry?.backNote?.trim() ||
          `Một mảnh ký ức siêu dễ thương cùng ${story.recipientNickname} — cảm ơn em vì luôn ở bên anh 💖`,
        dateLabel: ov.dateLabel?.trim() || aiEntry?.dateLabel?.trim() || '',
        featured: ov.featured ?? idx < 6,
        order: typeof ov.order === 'number' ? ov.order : idx,
      }
    })
    .sort((a, b) => a.order - b.order)

  return { story, memories }
}

export function requireAdminSession(event: H3Event, hmacSecret: string) {
  const token = getCookie(event, ADMIN_SESSION_COOKIE)
  if (!verifyAdminSession(token, hmacSecret)) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }
}
