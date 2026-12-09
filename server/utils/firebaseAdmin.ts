import { cert, getApp, getApps, initializeApp } from 'firebase-admin/app'
import { getFirestore, type Firestore } from 'firebase-admin/firestore'
import type { MemoryItem, StoryConfig, TelemetryRecord, WishRecord } from '../../shared/types/experience'

export function normalizePemKey(raw?: string): string | null {
  if (!raw) return null
  const trimmed = raw.trim().replace(/^"([\s\S]*)"$/, '$1').replace(/^'([\s\S]*)'$/, '$1')
  if (!trimmed) return null
  return trimmed.replace(/\\n/g, '\n')
}

export interface PersistenceResult {
  persisted: boolean
  storage: 'firestore' | 'memory'
}

export interface ExperienceStore {
  getStoryOverrides(timeoutMs?: number): Promise<Partial<StoryConfig> | null>
  saveStoryOverrides(patch: Partial<StoryConfig>): Promise<PersistenceResult>
  getMediaOverrides(timeoutMs?: number): Promise<Record<string, Partial<MemoryItem>>>
  saveMediaOverrides(overrides: Record<string, Partial<MemoryItem>>): Promise<PersistenceResult>
  appendWish(entry: WishRecord): Promise<void>
  appendTelemetry(event: TelemetryRecord): Promise<void>
  getAdminInbox(): Promise<{ wishes: WishRecord[]; events: TelemetryRecord[] }>
}

const memoryFallback = {
  story: null as Partial<StoryConfig> | null,
  media: {} as Record<string, Partial<MemoryItem>>,
  wishes: [] as WishRecord[],
  events: [] as TelemetryRecord[],
}

function withTimeout<T>(promise: Promise<T>, ms = 2500): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Firestore timeout')), ms)
    promise
      .then((val) => {
        clearTimeout(timer)
        resolve(val)
      })
      .catch((err) => {
        clearTimeout(timer)
        reject(err)
      })
  })
}

let cachedDb: Firestore | null | undefined

function getFirestoreClient(): Firestore | null {
  if (cachedDb !== undefined) return cachedDb
  try {
    const projectId = process.env.NUXT_PUBLIC_FIREBASE_PROJECT_ID || ''
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL || ''
    const privateKey = normalizePemKey(process.env.FIREBASE_PRIVATE_KEY)

    if (!projectId || !clientEmail || !privateKey) {
      cachedDb = null
      return null
    }

    const app = getApps().length
      ? getApp()
      : initializeApp({
          credential: cert({
            projectId,
            clientEmail,
            privateKey,
          }),
        })

    cachedDb = getFirestore(app)
    return cachedDb
  } catch {
    cachedDb = null
    return null
  }
}

export function getExperienceStore(): ExperienceStore {
  return {
    async getStoryOverrides(timeoutMs = 2500) {
      const db = getFirestoreClient()
      if (!db) return memoryFallback.story
      try {
        const snap = await withTimeout(db.collection('birthday_config').doc('story').get(), timeoutMs)
        if (!snap.exists) return memoryFallback.story
        return snap.data() as Partial<StoryConfig>
      } catch {
        return memoryFallback.story
      }
    },

    async saveStoryOverrides(patch) {
      memoryFallback.story = { ...(memoryFallback.story || {}), ...patch }
      const db = getFirestoreClient()
      if (!db) return { persisted: false, storage: 'memory' }
      try {
        await withTimeout(db.collection('birthday_config').doc('story').set(patch, { merge: true }))
        return { persisted: true, storage: 'firestore' }
      } catch {
        return { persisted: false, storage: 'memory' }
      }
    },

    async getMediaOverrides(timeoutMs = 2500) {
      const db = getFirestoreClient()
      if (!db) return memoryFallback.media
      try {
        const snap = await withTimeout(db.collection('birthday_config').doc('media_overrides').get(), timeoutMs)
        if (!snap.exists) return memoryFallback.media
        return (snap.data()?.items as Record<string, Partial<MemoryItem>>) || {}
      } catch {
        return memoryFallback.media
      }
    },

    async saveMediaOverrides(overrides) {
      memoryFallback.media = { ...memoryFallback.media, ...overrides }
      const db = getFirestoreClient()
      if (!db) return { persisted: false, storage: 'memory' }
      try {
        await withTimeout(
          db.collection('birthday_config').doc('media_overrides').set({ items: memoryFallback.media }, { merge: true }),
        )
        return { persisted: true, storage: 'firestore' }
      } catch {
        return { persisted: false, storage: 'memory' }
      }
    },

    async appendWish(entry) {
      memoryFallback.wishes.unshift(entry)
      if (memoryFallback.wishes.length > 100) memoryFallback.wishes.length = 100
      const db = getFirestoreClient()
      if (!db) return
      try {
        await withTimeout(db.collection('birthday_wishes').add(entry), 2000)
      } catch {
        // Keep in-memory copy
      }
    },

    async appendTelemetry(event) {
      memoryFallback.events.unshift(event)
      if (memoryFallback.events.length > 100) memoryFallback.events.length = 100
      const db = getFirestoreClient()
      if (!db) return
      try {
        await withTimeout(db.collection('birthday_events').add(event), 2000)
      } catch {
        // Keep in-memory copy
      }
    },

    async getAdminInbox() {
      const db = getFirestoreClient()
      if (!db) {
        return {
          wishes: memoryFallback.wishes,
          events: memoryFallback.events,
        }
      }
      try {
        const [wishSnap, eventSnap] = await withTimeout(
          Promise.all([
            db.collection('birthday_wishes').orderBy('createdAt', 'desc').limit(50).get(),
            db.collection('birthday_events').orderBy('createdAt', 'desc').limit(50).get(),
          ]),
        )
        return {
          wishes: wishSnap.docs.map(d => ({ id: d.id, ...(d.data() as WishRecord) })),
          events: eventSnap.docs.map(d => ({ id: d.id, ...(d.data() as TelemetryRecord) })),
        }
      } catch {
        return {
          wishes: memoryFallback.wishes,
          events: memoryFallback.events,
        }
      }
    },
  }
}
