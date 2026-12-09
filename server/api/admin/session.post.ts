import { createError, defineEventHandler, readBody, setCookie } from 'h3'
import { z } from 'zod'
import { ADMIN_SESSION_COOKIE } from '../../utils/experienceSchemas'
import { signAdminSession, verifyAdminPassword } from '../../utils/hmacAuth'

const loginSchema = z.object({
  secret: z.string().min(1),
})

export default defineEventHandler(async (event) => {
  const raw = await readBody(event)
  const parsed = loginSchema.safeParse(raw)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Missing secret' })
  }

  const config = useRuntimeConfig(event)
  if (!verifyAdminPassword(parsed.data.secret, config.adminSecretKey)) {
    throw createError({ statusCode: 401, statusMessage: 'Invalid admin secret' })
  }

  const maxAgeSec = 60 * 60 * 24 * 7
  const token = signAdminSession(config.hmacSecretKey || config.adminSecretKey, Date.now() + maxAgeSec * 1000)

  setCookie(event, ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSec,
  })

  return { ok: true }
})
