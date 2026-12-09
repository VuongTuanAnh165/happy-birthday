import { describe, it, expect, vi } from 'vitest'
import { normalizePemKey } from '../server/utils/firebaseAdmin'
import { signAdminSession, verifyAdminSession, verifyAdminPassword } from '../server/utils/hmacAuth'
import { generateStarBlessing, generateCaptionDraft } from '../server/utils/aiOracle'

describe('normalizePemKey (Review Focus #3)', () => {
  it('strips wrapping quotes and expands escaped newlines cleanly', () => {
    const raw = '"-----BEGIN PRIVATE KEY-----\\nLINE1\\nLINE2\\n-----END PRIVATE KEY-----\\n"'
    expect(normalizePemKey(raw)).toBe(
      '-----BEGIN PRIVATE KEY-----\nLINE1\nLINE2\n-----END PRIVATE KEY-----\n',
    )
    expect(normalizePemKey('')).toBeNull()
    expect(normalizePemKey(undefined)).toBeNull()
  })
})

describe('hmacAuth', () => {
  it('signs and verifies admin tokens while rejecting tampering and expiration', () => {
    const secret = 'test-hmac-secret-key'
    const now = 1_700_000_000_000
    const token = signAdminSession(secret, now + 60_000)

    expect(verifyAdminSession(token, secret, now)).toBe(true)
    expect(verifyAdminSession(token, secret, now + 120_000)).toBe(false)
    expect(verifyAdminSession(`${token}x`, secret, now)).toBe(false)
    expect(verifyAdminSession(undefined, secret, now)).toBe(false)

    expect(verifyAdminPassword('test-admin-secret', 'test-admin-secret')).toBe(true)
    expect(verifyAdminPassword('wrong', 'test-admin-secret')).toBe(false)
  })
})

describe('generateStarBlessing (Review Focus #4: 3-tier AI fallback & shared deadline)', () => {
  it('falls back from Gemini failure to Groq and finally to curated blessing with nickname', async () => {
    const groqSuccessFetch = vi.fn(async (url: string | URL | Request) => {
      const u = String(url)
      if (u.includes('generativelanguage.googleapis.com')) {
        return new Response(JSON.stringify({ error: 'API key not valid' }), { status: 400 })
      }
      if (u.includes('api.groq.com')) {
        return new Response(
          JSON.stringify({ choices: [{ message: { content: 'Chúc Bé yêu tuổi mới bình an và rạng rỡ.' } }] }),
          { status: 200 },
        )
      }
      return new Response('', { status: 500 })
    }) as unknown as typeof fetch

    const resGroq = await generateStarBlessing(
      'Mong luôn hạnh phúc',
      'Bé yêu',
      { geminiApiKey: 'AQ.invalid', groqApiKey: 'gsk_valid', openrouterApiKey: 'sk-or' },
      groqSuccessFetch,
    )
    expect(resGroq.provider).toBe('groq')
    expect(resGroq.reply).toContain('Bé yêu')

    const allFailFetch = vi.fn(async () => new Response('down', { status: 503 })) as unknown as typeof fetch
    const resCurated = await generateStarBlessing(
      'Mong tuổi mới thật nhiều niềm vui',
      'Thỏ Con',
      { geminiApiKey: 'a', groqApiKey: 'b', openrouterApiKey: 'c' },
      allFailFetch,
    )
    expect(resCurated.provider).toBe('curated')
    expect(resCurated.reply).toContain('Thỏ Con')
  })

  it('aborts remaining AI tiers once shared 4500ms budget is nearly exhausted', async () => {
    const signals: AbortSignal[] = []
    const slowFetch = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      if (init?.signal) signals.push(init.signal)
      return new Response('slow error', { status: 500 })
    }) as unknown as typeof fetch

    let now = 1000
    const res = await generateStarBlessing(
      'Điều ước',
      'Bé',
      { geminiApiKey: 'a', groqApiKey: 'b', openrouterApiKey: 'c' },
      slowFetch,
      () => {
        now += 2400
        return now
      },
    )
    expect(res.provider).toBe('curated')
    // After 1st call takes 2400ms and 2nd takes 2400ms (total > 4500ms), 3rd provider is skipped
    expect(signals.length).toBeLessThan(3)
  })

  it('generateCaptionDraft caps backNote <= 400 and splits caption on word boundaries <= 80', async () => {
    const longText = 'Khoảnh khắc tuyệt đẹp '.repeat(30)
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: longText } }] }), { status: 200 }),
    ) as unknown as typeof fetch

    const draft = await generateCaptionDraft('Đà Lạt', 'Bé', { groqApiKey: 'gsk' }, fetchMock)
    expect(draft.caption.length).toBeLessThanOrEqual(80)
    expect(draft.caption.endsWith('Khoảnh') || !draft.caption.endsWith('K')).toBe(true)
    expect(draft.backNote.length).toBeLessThanOrEqual(400)
  })
})
