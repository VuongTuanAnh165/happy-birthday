import { describe, it, expect, vi } from 'vitest'
import type { H3Event } from 'h3'
import {
  mergeExperiencePayload,
  wishInputSchema,
  telemetryInputSchema,
  storyPatchSchema,
  requireAdminSession,
} from '../server/utils/experienceSchemas'
import { getExperienceStore } from '../server/utils/firebaseAdmin'
import { MEDIA_MANIFEST } from '../shared/generated/media-manifest'
import { DEFAULT_STORY } from '../shared/default-story'

describe('mergeExperiencePayload', () => {
  it('merges 33 manifest items, interleaves photos & videos by default, and applies Firestore overrides', () => {
    const merged = mergeExperiencePayload(
      DEFAULT_STORY,
      { recipientNickname: 'Công chúa nhỏ' },
      MEDIA_MANIFEST,
      {
        'img-1': {
          caption: 'Chuyến đi Đà Lạt đầu tiên',
          backNote: 'Lạnh teo nhưng ôm em ấm lắm',
          dateLabel: '14/02/2026',
          order: 0,
        },
      },
    )

    expect(merged.story.recipientNickname).toBe('Công chúa nhỏ')
    expect(merged.story.letterParagraphs).toEqual(DEFAULT_STORY.letterParagraphs)
    expect(merged.memories).toHaveLength(MEDIA_MANIFEST.length)
    expect(merged.memories[0]!.id).toBe('img-1')
    expect(merged.memories[0]!.caption).toBe('Chuyến đi Đà Lạt đầu tiên')
    // Default interleaved order includes both image and video inside first batch of 8
    const firstBatchKinds = new Set(merged.memories.slice(0, 8).map(m => m.kind))
    expect(firstBatchKinds.has('image')).toBe(true)
    expect(firstBatchKinds.has('video')).toBe(true)
  })

  it('gives every manifest memory a distinct AI-personalized backNote when overrides are empty', () => {
    const merged = mergeExperiencePayload(DEFAULT_STORY, null, MEDIA_MANIFEST, {})
    expect(merged.memories).toHaveLength(MEDIA_MANIFEST.length)
    const uniqueBackNotes = new Set(merged.memories.map(m => m.backNote.trim()).filter(Boolean))
    expect(uniqueBackNotes.size).toBe(MEDIA_MANIFEST.length)
    expect(merged.story.recipientNickname).toBe('Bé yêu của anh')
  })
})

describe('admin persistence & auth guard', () => {
  it('reports persisted: false when Firestore is unavailable instead of claiming cloud save', async () => {
    const store = getExperienceStore()
    const res = await store.saveStoryOverrides({ recipientNickname: 'Test' })
    expect(res).toEqual({ persisted: false, storage: 'memory' })
  })

  it('rejects missing admin session cookie with HTTP 401', () => {
    const fakeEvent = { node: { req: { headers: {} } } } as unknown as H3Event
    expect(() => requireAdminSession(fakeEvent, 'secret')).toThrow()
  })
})

describe('API Zod schemas', () => {
  it('validates wish text bounds and telemetry milestones strictly', () => {
    expect(wishInputSchema.safeParse({ wishText: '' }).success).toBe(false)
    expect(wishInputSchema.safeParse({ wishText: 'a'.repeat(601) }).success).toBe(false)
    expect(wishInputSchema.safeParse({ wishText: 'Mong hai đứa mãi vui', reaction: 'Yêu anh ❤️' }).success).toBe(true)

    expect(telemetryInputSchema.safeParse({ milestone: 'candle_blown' }).success).toBe(true)
    expect(telemetryInputSchema.safeParse({ milestone: 'unknown_step' }).success).toBe(false)

    expect(
      storyPatchSchema.safeParse({
        story: { recipientNickname: 'Bé Mèo', letterParagraphs: ['Đoạn 1', 'Đoạn 2'] },
      }).success,
    ).toBe(true)
  })
})
