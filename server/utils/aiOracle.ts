export interface AiProviderKeys {
  geminiApiKey?: string
  geminiModel?: string
  groqApiKey?: string
  openrouterApiKey?: string
}

const TOTAL_AI_BUDGET_MS = 4500
const PER_PROVIDER_CAP_MS = 2000

function safeTrim(text: unknown): string {
  return typeof text === 'string' ? text.trim() : ''
}

function trimOnWordBoundary(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= maxLen) return clean
  const slice = clean.slice(0, maxLen)
  const lastSpace = slice.lastIndexOf(' ')
  return (lastSpace > 20 ? slice.slice(0, lastSpace) : slice).trim()
}

async function callGemini(
  systemPrompt: string,
  userPrompt: string,
  keys: AiProviderKeys,
  timeoutMs: number,
  fetchImpl: typeof fetch,
): Promise<string | null> {
  if (!keys.geminiApiKey || timeoutMs < 350) return null
  const model = keys.geminiModel || 'gemini-2.5-flash'
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(keys.geminiApiKey)}`

  const res = await fetchImpl(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: { temperature: 0.85, maxOutputTokens: 160 },
    }),
  })
  if (!res.ok) return null
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
  }
  const text = safeTrim(data.candidates?.[0]?.content?.parts?.[0]?.text)
  return text || null
}

async function callOpenAiCompatible(
  url: string,
  apiKey: string | undefined,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs: number,
  fetchImpl: typeof fetch,
): Promise<string | null> {
  if (!apiKey || timeoutMs < 350) return null
  const res = await fetchImpl(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      model,
      temperature: 0.85,
      max_tokens: 160,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  })
  if (!res.ok) return null
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  const text = safeTrim(data.choices?.[0]?.message?.content)
  return text || null
}

async function runWithSharedDeadline(
  systemPrompt: string,
  userPrompt: string,
  keys: AiProviderKeys,
  fetchImpl: typeof fetch,
  nowFn: () => number,
): Promise<{ text: string; provider: 'gemini' | 'groq' | 'openrouter' } | null> {
  const deadline = nowFn() + TOTAL_AI_BUDGET_MS

  const tiers: Array<{
    name: 'gemini' | 'groq' | 'openrouter'
    call: (budgetMs: number) => Promise<string | null>
  }> = [
    {
      name: 'gemini',
      call: budgetMs => callGemini(systemPrompt, userPrompt, keys, budgetMs, fetchImpl),
    },
    {
      name: 'groq',
      call: budgetMs =>
        callOpenAiCompatible(
          'https://api.groq.com/openai/v1/chat/completions',
          keys.groqApiKey,
          'qwen/qwen3.8-27b',
          systemPrompt,
          userPrompt,
          budgetMs,
          fetchImpl,
        ),
    },
    {
      name: 'openrouter',
      call: budgetMs =>
        callOpenAiCompatible(
          'https://openrouter.ai/api/v1/chat/completions',
          keys.openrouterApiKey,
          'nvidia/nemotron-3.5-lightning:free',
          systemPrompt,
          userPrompt,
          budgetMs,
          fetchImpl,
        ),
    },
  ]

  for (const tier of tiers) {
    const remaining = deadline - nowFn()
    if (remaining < 400) break
    const budget = Math.min(PER_PROVIDER_CAP_MS, remaining)
    try {
      const result = await tier.call(budget)
      if (result) return { text: result, provider: tier.name }
    } catch {
      // Fall through to next provider within remaining budget
    }
  }

  return null
}

export async function generateStarBlessing(
  wishText: string,
  nickname: string,
  keys: AiProviderKeys,
  fetchImpl: typeof fetch = fetch,
  nowFn: () => number = () => Date.now(),
): Promise<{ reply: string; provider: 'gemini' | 'groq' | 'openrouter' | 'curated' }> {
  const safeNick = nickname.trim() || 'bé yêu'
  const systemPrompt =
    'Bạn là Ngôi sao Sinh nhật dịu dàng và lãng mạn. Cô gái sắp đón sinh nhật tuổi 20 rất dễ thương, hay cười, hay làm nũng và hay đỏ mặt. Hãy hồi đáp điều ước của cô ấy bằng đúng 2 câu tiếng Việt ngọt ngào, tinh tế, gọi thân mật là "em", chúc em luôn vui, luôn là chính mình và thật hạnh phúc (không lặp lại ngày tháng năm hay tên riêng một cách gượng gạo).'
  const userPrompt = `Lời xưng hô thân mật: "${safeNick}". Điều ước sinh nhật của cô ấy: "${wishText}".`

  const res = await runWithSharedDeadline(systemPrompt, userPrompt, keys, fetchImpl, nowFn)
  if (res) {
    return { reply: res.text, provider: res.provider }
  }

  const addressee =
    !safeNick || safeNick.toLowerCase() === 'bé yêu của anh' ? 'em' : safeNick

  return {
    reply: `Ngôi sao băng đã giữ trọn điều ước nhỏ của ${addressee} vào bầu trời đêm nay rồi. Tuổi mới chúc ${addressee} luôn vui vẻ, luôn được sống là chính mình và mãi thật hạnh phúc bên người thương em.`,
    provider: 'curated',
  }
}

export async function generateCaptionDraft(
  hint: string,
  nickname: string,
  keys: AiProviderKeys,
  fetchImpl: typeof fetch = fetch,
  nowFn: () => number = () => Date.now(),
): Promise<{ caption: string; backNote: string }> {
  const safeNick = nickname.trim() || 'em'
  const systemPrompt =
    'Bạn là người bạn trai tinh tế viết lời nhắn ngắn gọn (1-2 câu tiếng Việt, tối đa 35 từ) lên mặt sau tấm ảnh Polaroid tặng bạn gái.'
  const userPrompt = `Tên thân mật: "${safeNick}". Gợi ý bối cảnh ảnh/video: "${hint || 'Khoảnh khắc đáng yêu của hai đứa'}".`

  const res = await runWithSharedDeadline(systemPrompt, userPrompt, keys, fetchImpl, nowFn)
  const raw =
    res?.text || `Nhìn tấm này lại nhớ nụ cười siêu cưng của ${safeNick}, thương nhiều lắm luôn 💖`

  const backNote = trimOnWordBoundary(raw, 400)
  const firstSentence = backNote.split(/(?<=[.!?])\s+/)[0] || backNote
  const caption = trimOnWordBoundary(firstSentence, 80)

  return { caption, backNote }
}
