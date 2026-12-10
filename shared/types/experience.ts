export type ChapterId = 'heartbeat' | 'candle' | 'memories' | 'letter' | 'star'
export type MediaKind = 'image' | 'video'

export interface ManifestMediaEntry {
  id: string
  kind: MediaKind
  src: string
  filename: string
  poster?: string
}

export interface MemoryItem extends ManifestMediaEntry {
  caption: string
  backNote: string
  dateLabel?: string
  featured?: boolean
  order: number
}

export interface StoryConfig {
  recipientNickname: string
  passcode?: string
  greetingWhisper: string
  candleWishPrompt: string
  letterTitle: string
  letterParagraphs: string[]
  letterSignature: string
  voiceNoteUrl?: string
}

export interface ExperiencePayload {
  story: StoryConfig
  memories: MemoryItem[]
}

export interface WishRecord {
  id?: string
  wishText: string
  reaction?: string
  oracleReply: string
  provider: 'gemini' | 'groq' | 'openrouter' | 'curated'
  createdAt: string
}

export interface TelemetryRecord {
  id?: string
  milestone: 'unlocked' | 'candle_lit' | 'candle_blown' | 'letter_opened' | 'keepsake_saved'
  meta?: Record<string, unknown>
  createdAt: string
}
