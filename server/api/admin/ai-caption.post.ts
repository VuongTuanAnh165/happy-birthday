import { createError, defineEventHandler, readBody } from 'h3'
import { z } from 'zod'
import { DEFAULT_STORY } from '../../../shared/default-story'
import { generateCaptionDraft } from '../../utils/aiOracle'
import { getExperienceStore } from '../../utils/firebaseAdmin'
import { requireAdminSession } from '../../utils/experienceSchemas'

const captionSchema = z.object({
  filename: z.string().trim().min(1).max(160),
  hint: z.string().trim().max(240).optional(),
})

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  requireAdminSession(event, config.hmacSecretKey || config.adminSecretKey)

  const raw = await readBody(event)
  const parsed = captionSchema.safeParse(raw)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid caption request' })
  }

  const store = getExperienceStore()
  const storyOverrides = await store.getStoryOverrides()
  const nickname = storyOverrides?.recipientNickname || DEFAULT_STORY.recipientNickname

  const draft = await generateCaptionDraft(
    parsed.data.hint || `Kỷ niệm ${parsed.data.filename}`,
    nickname,
    {
      geminiApiKey: config.geminiApiKey,
      geminiModel: config.geminiModel,
      groqApiKey: config.groqApiKey,
      openrouterApiKey: config.openrouterApiKey,
    },
  )

  return draft
})
