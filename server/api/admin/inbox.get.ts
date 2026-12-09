import { defineEventHandler } from 'h3'
import { getExperienceStore } from '../../utils/firebaseAdmin'
import { requireAdminSession } from '../../utils/experienceSchemas'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  requireAdminSession(event, config.hmacSecretKey || config.adminSecretKey)

  const store = getExperienceStore()
  return await store.getAdminInbox()
})
