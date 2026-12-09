import { createHmac, timingSafeEqual } from 'node:crypto'

export function verifyAdminPassword(input: string, adminSecret: string): boolean {
  if (!input || !adminSecret) return false
  const a = Buffer.from(input, 'utf8')
  const b = Buffer.from(adminSecret, 'utf8')
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

export function signAdminSession(hmacSecret: string, expiresAtMs: number): string {
  const payload = String(expiresAtMs)
  const sig = createHmac('sha256', hmacSecret).update(payload).digest('hex')
  return `${payload}.${sig}`
}

export function verifyAdminSession(
  token: string | undefined,
  hmacSecret: string,
  nowMs: number = Date.now(),
): boolean {
  if (!token || !hmacSecret) return false
  const parts = token.split('.')
  if (parts.length !== 2) return false
  const [payload, sig] = parts
  if (!payload || !sig) return false

  const expiresAt = Number(payload)
  if (!Number.isFinite(expiresAt) || expiresAt < nowMs) return false

  const expectedSig = createHmac('sha256', hmacSecret).update(payload).digest('hex')
  const a = Buffer.from(sig, 'utf8')
  const b = Buffer.from(expectedSig, 'utf8')
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}
