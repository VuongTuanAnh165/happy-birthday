import { createError, defineEventHandler, readBody } from 'h3'
import { getExperienceStore } from '../utils/firebaseAdmin'
import { telemetryInputSchema } from '../utils/experienceSchemas'

export default defineEventHandler(async (event) => {
  const raw = await readBody(event)
  const parsed = telemetryInputSchema.safeParse(raw)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid telemetry payload' })
  }

  const store = getExperienceStore()
  await store.appendTelemetry({
    milestone: parsed.data.milestone,
    meta: parsed.data.meta,
    createdAt: new Date().toISOString(),
  })

  return { ok: true }
})
