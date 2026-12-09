import { createError, defineEventHandler, readBody } from 'h3'
import { getExperienceStore } from '../../utils/firebaseAdmin'
import { requireAdminSession, storyPatchSchema } from '../../utils/experienceSchemas'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  requireAdminSession(event, config.hmacSecretKey || config.adminSecretKey)

  const raw = await readBody(event)
  const parsed = storyPatchSchema.safeParse(raw)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid story update payload' })
  }

  const store = getExperienceStore()
  let persisted = true
  let storage: 'firestore' | 'memory' = 'firestore'

  if (parsed.data.story) {
    const r = await store.saveStoryOverrides(parsed.data.story)
    persisted = persisted && r.persisted
    storage = r.storage
  }
  if (parsed.data.mediaOverrides) {
    const r = await store.saveMediaOverrides(parsed.data.mediaOverrides)
    persisted = persisted && r.persisted
    storage = r.storage
  }

  return { ok: true, persisted, storage }
})
