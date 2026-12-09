import { createError, defineEventHandler, readBody } from 'h3'
import { DEFAULT_STORY } from '../../shared/default-story'
import { generateStarBlessing } from '../utils/aiOracle'
import { getExperienceStore } from '../utils/firebaseAdmin'
import { wishInputSchema } from '../utils/experienceSchemas'

export default defineEventHandler(async (event) => {
  const raw = await readBody(event)
  const parsed = wishInputSchema.safeParse(raw)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid wish payload' })
  }

  const config = useRuntimeConfig(event)
  const store = getExperienceStore()
  const storyOverrides = await store.getStoryOverrides(1200)
  const nickname = storyOverrides?.recipientNickname || DEFAULT_STORY.recipientNickname

  const aiResult = await generateStarBlessing(parsed.data.wishText, nickname, {
    geminiApiKey: config.geminiApiKey,
    geminiModel: config.geminiModel,
    groqApiKey: config.groqApiKey,
    openrouterApiKey: config.openrouterApiKey,
  })

  await store.appendWish({
    wishText: parsed.data.wishText,
    reaction: parsed.data.reaction,
    oracleReply: aiResult.reply,
    provider: aiResult.provider,
    createdAt: new Date().toISOString(),
  })

  return {
    ok: true,
    blessing: aiResult.reply,
    provider: aiResult.provider,
  }
})
