# Vũ Trụ Của Riêng Em (Nuxt 4) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a 5-chapter cinematic, 3D-enhanced interactive birthday web experience for the user's girlfriend on latest Nuxt 4 (`nuxt@latest`), featuring auto-discovered photo/video memories, real-time Firebase two-way wish/reaction sync, multi-provider AI wish blessings, a private `/admin` Gift Studio, and zero-config Vercel deployment.

**Architecture:** A single persistent Three.js WebGL background stage (`CosmicCanvas.client.vue`) renders stars, a procedural 3D cake with dynamic candlelight, HDR bloom fireworks, and shooting stars behind accessible, glassmorphic Vue 3 chapter overlays driven by a central state machine (`useStageDirector`). Static media in `assets/` and `public/media/` are indexed at dev/build time into a typed manifest for Vercel Edge CDN streaming, while Nuxt Nitro serverless endpoints (`server/api/*`) merge live metadata/wishes from Firebase Firestore and orchestrate a 3-tier AI fallback (`Gemini -> Groq -> OpenRouter -> Curated Fallback`).

**Tech Stack:** Nuxt 4 (`nuxt@latest`), Vue 3.5+, TypeScript, Tailwind CSS (`@nuxtjs/tailwindcss`), Three.js (`three` + `three/addons` postprocessing), GSAP (`gsap`), Howler.js (`howler`), Firebase (`firebase` + `firebase-admin`), Zod (`zod`), Vitest (`vitest`), Vercel (`nitro.preset: 'vercel'`).

**Spec:** `docs/superpowers/specs/2026-12-09-nuxt-cinematic-birthday-design.md`

## Global Constraints

- Scaffold with **Nuxt 4** directory structure (`app/`, `server/`, `shared/`, `public/`) compatible with `npm create nuxt@latest` and Node 20+/24+.
- Deploy cleanly on **Vercel** (`NITRO_PRESET=vercel`): never perform runtime `fs.readdir` on `public/` inside serverless handlers; use the build-time generated `shared/generated/media-manifest.ts`.
- Keep all private secrets (`GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `FIREBASE_PRIVATE_KEY`, `HMAC_SECRET_KEY`, `ADMIN_SECRET_KEY`) strictly in server-only `runtimeConfig` and `.env` (gitignored); never expose them in `runtimeConfig.public` or committed files.
- Maintain **Midnight Velvet & Warm Candlelight** dark palette (`#070711` → `#140E26`, `--accent-rose: #FF5D8F`, `--accent-gold: #F5C469`) with WCAG AA text contrast (`>= 4.5:1`), minimum `44x44px` mobile touch targets, and SVG icons (never raw emoji as UI control icons).
- Cap Three.js renderer to **one `WebGLRenderer` instance per page**, `pixelRatio <= 2`, `<= 3000` points on mobile, pause loop via `renderer.setAnimationLoop(null)` when `document.hidden`, and respect live `prefers-reduced-motion: reduce` changes.
- Cap active concurrent HTML5 `<video>` hardware decoders to **`<= 2`** at all times, enforcing `playsinline`, `webkit-playsinline`, `muted` (until focused), `disablePictureInPicture`, and touch-shield overlays.

## Review Focus

1. **Vercel Serverless Missing `public/` Directory at Runtime:** Dropping new `.webp` or `.mp4` files into `assets/` or `public/media/` must appear in production on Vercel without `fs.readdir` crashing inside Lambda — pinned by natural-sort & deterministic ID manifest tests in **Task 1**.
2. **Mobile In-App WebView Fullscreen Video Hijack (Zalo / TikTok / Instagram):** Opening the link inside Zalo or TikTok on iOS/Android must immediately trigger the breakout guard, while Messenger (`FB_IAB`) and Safari/Chrome pass through — pinned by UA matrix tests in **Task 2**.
3. **Vercel Escaped Newlines in `FIREBASE_PRIVATE_KEY` & Cloud Outage Resilience:** Pasting `FIREBASE_PRIVATE_KEY` with literal `\n` in Vercel dashboard or running without Firestore connectivity must normalize keys cleanly and fall back to bundled story data without 500 errors — pinned by tests in **Task 3**.
4. **AI Key Format Mismatch or Provider Timeout on Vercel Hobby (10s limit):** If `GEMINI_API_KEY` rejects or times out (>5s), the server must automatically fall through to `GROQ_API_KEY`, then `OPENROUTER_API_KEY`, then curated Vietnamese romantic copy within 5s — pinned by fallback tests in **Task 3**.
5. **iOS Safari Hardware Video Decoder Blackout Across 15+ MP4s:** Rapidly swiping or opening multiple `.mp4` Polaroids must never exceed 2 live `<video src="...">` decoders simultaneously — pinned by `useVideoPool` eviction tests in **Task 7**.

---

## Target File Structure

```text
d:/code/happy-birthday/
├── .env.example
├── .gitignore
├── nuxt.config.ts
├── package.json
├── tailwind.config.ts
├── vitest.config.ts
├── vercel.json
├── legacy-v1/                                   # Archived vanilla v1 (index.html, main.js, style.css)
├── scripts/
│   └── sync-media-manifest.mjs                  # Syncs assets/ -> public/media/ & generates typed manifest
├── public/
│   └── media/
│       ├── audio/song.mp3
│       ├── images/1.webp ... 18.webp
│       └── videos/1.mp4 ... 15.mp4
├── shared/
│   ├── types/experience.ts                      # Shared TypeScript contracts across app/ and server/
│   ├── default-story.ts                         # Fallback Vietnamese romantic script, captions & letter
│   ├── generated/media-manifest.ts              # Auto-generated list of static images/videos
│   └── utils/webview-detect.ts                  # Pure UA & touch WebView classifier
├── server/
│   ├── utils/
│   │   ├── firebaseAdmin.ts                     # Resilient Firestore/Storage singleton + memory fallback
│   │   ├── hmacAuth.ts                          # Stateless HMAC-SHA256 admin session sign/verify
│   │   └── aiOracle.ts                          # Gemini -> Groq -> OpenRouter -> Curated fallback chain
│   └── api/
│       ├── experience.get.ts                    # Merged story config + all memories (manifest + Firestore)
│       ├── telemetry.post.ts                    # Records chapter milestones (unlocked, candle_blown, etc.)
│       ├── wish.post.ts                         # Saves girlfriend's wish/reply + returns AI star blessing
│       └── admin/
│           ├── session.post.ts                  # Verifies ADMIN_SECRET_KEY & sets httpOnly HMAC cookie
│           ├── story.put.ts                     # Updates nickname, passcode, love letter & media captions
│           ├── inbox.get.ts                     # Fetches girlfriend's wishes, replies & telemetry timeline
│           └── ai-caption.post.ts               # Generates romantic Vietnamese Polaroid caption drafts
├── app/
│   ├── app.vue                                  # Root shell: SEO meta, Guard, SoundToggle, NuxtPage
│   ├── assets/css/
│   │   ├── tokens.css                           # Midnight Velvet & Candlelight semantic CSS variables
│   │   └── main.css                             # Tailwind base, typography, 3D card-flip utilities
│   ├── composables/
│   │   ├── useStageDirector.ts                  # 5-chapter state machine & telemetry dispatcher
│   │   ├── useSoundscape.ts                     # Howler BGM fade/ducking + Web Audio procedural SFX
│   │   ├── useCosmicStage.ts                    # Three.js single-renderer scene, cake, bloom fireworks
│   │   ├── useMicBlowDetector.ts                # Web Audio FFT low-frequency wind blow detector
│   │   └── useVideoPool.ts                      # LRU max-2 active HTML5 inline video decoder manager
│   ├── components/
│   │   ├── guard/InAppBrowserGuard.client.vue   # Zalo/TikTok overlay + Android Chrome intent breakout
│   │   ├── stage/
│   │   │   ├── CosmicCanvas.client.vue          # Persistent WebGL canvas bound to useCosmicStage
│   │   │   └── HudControls.vue                  # Mute button, reduced-motion toggle, chapter indicator
│   │   ├── chapters/
│   │   │   ├── ChapterHeartbeat.vue             # Ch.1: Thumb-hold biometric heart scanner + haptics
│   │   │   ├── ChapterCandleRitual.vue          # Ch.2: Spark drag-to-light + 3s wish + mic blow UI
│   │   │   ├── ChapterMemoryGalaxy.vue          # Ch.3: 3D orbital carousel + Scrapbook grid drawer
│   │   │   ├── ChapterLoveLetter.vue            # Ch.4: Wax-sealed golden envelope & handwritten letter
│   │   │   └── ChapterShootingStar.vue          # Ch.5: Shooting star wish input, AI oracle & reply pills
│   │   └── memories/
│   │       └── PolaroidCard.vue                 # Tilt glare, safe inline video shield & 180° back flip
│   └── pages/
│       ├── index.vue                            # Orchestrates the 5-chapter birthday journey
│       └── admin.vue                            # Gift Studio CMS (Story editor, Media captions, Inbox)
└── tests/
    ├── manifest.test.ts
    ├── webview-detect.test.ts
    ├── soundscape.test.ts
    ├── server-resilience.test.ts
    ├── api-routes.test.ts
    ├── stage-director.test.ts
    └── video-pool.test.ts
```

---

### Task 1: Nuxt 4 Scaffold, Legacy Archive, Design Tokens & Media Manifest Pipeline

**Files:**
- Move: `index.html`, `main.js`, `style.css` -> `legacy-v1/`
- Create: `package.json`, `nuxt.config.ts`, `tailwind.config.ts`, `vitest.config.ts`, `vercel.json`, `.gitignore`, `.env.example`
- Create: `shared/types/experience.ts`, `shared/default-story.ts`
- Create: `scripts/sync-media-manifest.mjs`, `shared/generated/media-manifest.ts`
- Create: `app/assets/css/tokens.css`, `app/assets/css/main.css`
- Test: `tests/manifest.test.ts`

**Interfaces:**
- Produces in `shared/types/experience.ts`:
  ```ts
  export type ChapterId = 'heartbeat' | 'candle' | 'memories' | 'letter' | 'star'
  export type MediaKind = 'image' | 'video'

  export interface ManifestMediaEntry {
    id: string          // e.g. 'img-1', 'vid-15'
    kind: MediaKind
    src: string         // e.g. '/media/images/1.webp'
    filename: string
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
  ```
- Produces in `scripts/sync-media-manifest.mjs`:
  `export function buildManifestEntries(files: { images: string[]; videos: string[] }): ManifestMediaEntry[]`

- [ ] **Step 1: Archive legacy v1 files and scaffold Nuxt 4 project configuration**

Move `index.html`, `main.js`, and `style.css` into `legacy-v1/`. Scaffold Nuxt 4 (`nuxt@^4.0.0`) at repo root (via `npm create nuxt@latest` or equivalent clean Nuxt 4 root setup) with dependencies: `three`, `@types/three`, `gsap`, `howler`, `@types/howler`, `firebase`, `firebase-admin`, `zod`, and devDependencies `@nuxtjs/tailwindcss`, `@nuxt/fonts`, `vitest`, `@vue/test-utils`, `happy-dom`. Configure `.gitignore` to exclude `.env`, `.env.*` (allowing `!.env.example`), `node_modules/`, `.nuxt/`, `.output/`. Populate `.env.example` with empty placeholders matching every `runtimeConfig` key in `nuxt.config.ts` (never real secrets).

- [ ] **Step 2: Write the failing media manifest test (`tests/manifest.test.ts`)**

```ts
import { describe, it, expect } from 'vitest'
import { buildManifestEntries } from '../scripts/sync-media-manifest.mjs'

describe('buildManifestEntries (Review Focus #1: Vercel static manifest)', () => {
  it('sorts numeric filenames naturally, ignores non-media files, and assigns stable IDs', () => {
    const entries = buildManifestEntries({
      images: ['10.webp', '2.webp', '1.webp', '.DS_Store', 'notes.txt'],
      videos: ['12.mp4', '3.mp4', '1.mp4', 'thumbs.db'],
    })
    expect(entries.map(e => e.id)).toEqual(['img-1', 'img-2', 'img-10', 'vid-1', 'vid-3', 'vid-12'])
    expect(entries[0]).toEqual({
      id: 'img-1',
      kind: 'image',
      src: '/media/images/1.webp',
      filename: '1.webp',
    })
    expect(entries[3].src).toBe('/media/videos/1.mp4')
  })
})
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run tests/manifest.test.ts`
Expected: FAIL (`Cannot find module '../scripts/sync-media-manifest.mjs'`)

- [ ] **Step 4: Implement `scripts/sync-media-manifest.mjs`, design tokens, and `nuxt.config.ts` build hook**

Implement `buildManifestEntries` using `Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })` filtering `.webp/.jpg/.jpeg/.png/.avif` and `.mp4/.webm`. When executed as CLI (`npm run sync:media`) or inside Nuxt's `build:before` hook in `nuxt.config.ts`, copy newer files from `assets/{images,videos,audio}` to `public/media/{images,videos,audio}` and write `shared/generated/media-manifest.ts`. Create `shared/default-story.ts` (affectionate Vietnamese girlfriend defaults) and `app/assets/css/tokens.css` + `main.css` with the Midnight Velvet color variables and `Playfair Display` / `Be Vietnam Pro` / `Dancing Script` font families.

- [ ] **Step 5: Run manifest sync & tests to verify they pass**

Run: `node scripts/sync-media-manifest.mjs ; npx vitest run tests/manifest.test.ts`
Expected: PASS, and `shared/generated/media-manifest.ts` lists all 18 images (`img-1`..`img-18`) and 15 videos (`vid-1`..`vid-15`).

- [ ] **Step 6: Commit**

```bash
git add .gitignore .env.example package.json nuxt.config.ts tailwind.config.ts vitest.config.ts vercel.json legacy-v1 scripts shared app/assets tests/manifest.test.ts
git commit -m "chore: scaffold Nuxt 4 architecture, design tokens, and Vercel media manifest"
```

---

### Task 2: Mobile WebView Guard & Multi-Layer Audio Soundscape

**Files:**
- Create: `shared/utils/webview-detect.ts`
- Create: `app/components/guard/InAppBrowserGuard.client.vue`
- Create: `app/composables/useSoundscape.ts`
- Create: `app/components/stage/HudControls.vue`
- Test: `tests/webview-detect.test.ts`, `tests/soundscape.test.ts`

**Interfaces:**
- Produces in `shared/utils/webview-detect.ts`:
  ```ts
  export interface WebViewStatus {
    isMobile: boolean
    isBlockedWebView: boolean
    isAndroid: boolean
    detectedApp: 'zalo' | 'tiktok' | 'instagram' | 'messenger' | 'generic-webview' | 'browser'
    chromeIntentUrl?: string
  }
  export function detectWebViewEnvironment(ua: string, maxTouchPoints: number, currentUrl: string): WebViewStatus
  ```
- Produces in `app/composables/useSoundscape.ts`:
  ```ts
  export function useSoundscape(): {
    isMuted: Ref<boolean>
    isDucking: Ref<boolean>
    startBgm: () => void
    duckBgm: (duck: boolean) => void
    toggleMute: () => void
    playSfx: (kind: 'chime' | 'heartbeat' | 'spark' | 'firework' | 'paper' | 'star') => void
  }
  ```

- [ ] **Step 1: Write failing tests for WebView classification and BGM ducking (`tests/webview-detect.test.ts`, `tests/soundscape.test.ts`)**

```ts
import { describe, it, expect } from 'vitest'
import { detectWebViewEnvironment } from '../shared/utils/webview-detect'

describe('detectWebViewEnvironment (Review Focus #2)', () => {
  it('blocks Zalo and TikTok on mobile and builds Android Chrome intent URL', () => {
    const zalo = detectWebViewEnvironment('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Zalo/24.0', 5, 'https://gift.vercel.app/?for=be')
    expect(zalo.isBlockedWebView).toBe(true)
    expect(zalo.detectedApp).toBe('zalo')
    expect(zalo.chromeIntentUrl).toBe('intent://gift.vercel.app/?for=be#Intent;scheme=https;package=com.android.chrome;end')
  })

  it('allows Facebook Messenger IAB and Mobile Safari', () => {
    const msg = detectWebViewEnvironment('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) FBAN/FBIOS;FB_IAB/FB4A', 5, 'https://gift.vercel.app')
    const safari = detectWebViewEnvironment('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Version/17.0 Mobile/15E148 Safari/604.1', 5, 'https://gift.vercel.app')
    expect(msg.isBlockedWebView).toBe(false)
    expect(safari.isBlockedWebView).toBe(false)
  })
})
```
In `tests/soundscape.test.ts`, mock `Howl` to assert `startBgm()` fades from `0` to `0.85`, `duckBgm(true)` fades to `0.15`, `duckBgm(false)` restores `0.85`, and `toggleMute()` mutes both BGM and procedural SFX without throwing if Web Audio is unavailable.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/webview-detect.test.ts tests/soundscape.test.ts`
Expected: FAIL (missing modules)

- [ ] **Step 3: Implement `webview-detect.ts`, `InAppBrowserGuard.client.vue`, `useSoundscape.ts`, and `HudControls.vue`**

Implement `detectWebViewEnvironment` preserving all battle-tested regexes from `legacy-v1/main.js` (`musical_ly|TikTok|BytedanceWebview|Zalo|Instagram|Snapchat|Line\/` + Android `wv)` check while allowing `FBAN|FBAV|FB_IAB` and desktop). Build `InAppBrowserGuard.client.vue` with Midnight Velvet glass styling, SVG copy-link button (`>= 44x44px`), and automatic `intent://` redirect on Android. Implement `useSoundscape.ts` wrapping `Howl({ src: ['/media/audio/song.mp3'], loop: true, html5: false })`, visibility auto-pause/resume, smooth `fade()` ducking, and Web Audio oscillator/noise synthesis for the 6 subtle SFX cues. Build `HudControls.vue` with accessible `aria-label` mute/unmute and reduced-motion buttons.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/webview-detect.test.ts tests/soundscape.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add shared/utils/webview-detect.ts app/components/guard app/composables/useSoundscape.ts app/components/stage/HudControls.vue tests/webview-detect.test.ts tests/soundscape.test.ts
git commit -m "feat: add mobile WebView guard and multi-layer audio soundscape"
```

---

### Task 3: Server Core — Resilient Firebase Admin, Stateless HMAC Auth & 3-Tier AI Oracle

**Files:**
- Create: `server/utils/firebaseAdmin.ts`
- Create: `server/utils/hmacAuth.ts`
- Create: `server/utils/aiOracle.ts`
- Test: `tests/server-resilience.test.ts`

**Interfaces:**
- Produces in `server/utils/firebaseAdmin.ts`:
  ```ts
  export function normalizePemKey(raw?: string): string | null
  export interface ExperienceStore {
    getStoryOverrides(): Promise<Partial<StoryConfig> | null>
    saveStoryOverrides(patch: Partial<StoryConfig>): Promise<void>
    getMediaOverrides(): Promise<Record<string, Partial<MemoryItem>>>
    saveMediaOverrides(overrides: Record<string, Partial<MemoryItem>>): Promise<void>
    appendWish(entry: { wishText: string; reaction?: string; oracleReply: string; createdAt: string }): Promise<void>
    appendTelemetry(event: { milestone: string; meta?: Record<string, unknown>; createdAt: string }): Promise<void>
    getAdminInbox(): Promise<{ wishes: unknown[]; events: unknown[] }>
  }
  export function getExperienceStore(): ExperienceStore
  ```
- Produces in `server/utils/hmacAuth.ts`:
  ```ts
  export function signAdminSession(hmacSecret: string, expiresAtMs: number): string
  export function verifyAdminSession(token: string | undefined, hmacSecret: string, nowMs?: number): boolean
  export function verifyAdminPassword(input: string, adminSecret: string): boolean
  ```
- Produces in `server/utils/aiOracle.ts`:
  ```ts
  export interface AiProviderKeys {
    geminiApiKey?: string
    geminiModel?: string
    groqApiKey?: string
    openrouterApiKey?: string
  }
  export async function generateStarBlessing(wishText: string, nickname: string, keys: AiProviderKeys, fetchImpl?: typeof fetch): Promise<{ reply: string; provider: 'gemini' | 'groq' | 'openrouter' | 'curated' }>
  export async function generateCaptionDraft(hint: string, nickname: string, keys: AiProviderKeys, fetchImpl?: typeof fetch): Promise<string>
  ```

- [ ] **Step 1: Write failing tests for PEM normalization, HMAC auth, and 3-tier AI fallback (`tests/server-resilience.test.ts`)**

Test cases to assert:
1. `normalizePemKey('"-----BEGIN PRIVATE KEY-----\\nABC\\n-----END PRIVATE KEY-----\\n"')` strips surrounding quotes and converts literal `\n` to real newlines; returns `null` on empty string (Review Focus #3).
2. `signAdminSession` + `verifyAdminSession` rejects tampered tokens and expired timestamps using `crypto.timingSafeEqual`.
3. `generateStarBlessing` with a mocked `fetchImpl` where Gemini returns HTTP 401/403 (e.g. `AQ.` token mismatch) immediately falls back to Groq (`https://api.groq.com/openai/v1/chat/completions`, `llama-3.3-70b-versatile`) and returns `{ provider: 'groq', reply: '...' }`; when all 3 HTTP providers fail or abort at 5000ms, returns `{ provider: 'curated', reply: expect.stringContaining(nickname) }` without throwing (Review Focus #4).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/server-resilience.test.ts`
Expected: FAIL (missing modules)

- [ ] **Step 3: Implement `firebaseAdmin.ts`, `hmacAuth.ts`, and `aiOracle.ts`**

- In `firebaseAdmin.ts`: initialize `firebase-admin/app` once (`getApps().length ? getApp() : initializeApp(...)`) using `normalizePemKey`. Wrap every Firestore read/write in a try/catch with a 3500ms timeout that seamlessly degrades to an in-memory fallback map so local dev or transient cloud errors never throw 500s.
- In `hmacAuth.ts`: use Node `node:crypto` `createHmac('sha256', hmacSecret)` and `timingSafeEqual`.
- In `aiOracle.ts`: wrap each provider call with `AbortSignal.timeout(4500)` and affectionate Vietnamese system prompts (2 poetic, warm sentences blessing her birthday wish).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/server-resilience.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add server/utils tests/server-resilience.test.ts
git commit -m "feat: add resilient Firebase store, HMAC session auth, and 3-tier AI fallback"
```

---

### Task 4: Nitro Serverless API Endpoints (`/api/experience`, `/api/wish`, `/api/telemetry`, `/api/admin/*`)

**Files:**
- Create: `server/api/experience.get.ts`
- Create: `server/api/telemetry.post.ts`
- Create: `server/api/wish.post.ts`
- Create: `server/api/admin/session.post.ts`
- Create: `server/api/admin/story.put.ts`
- Create: `server/api/admin/inbox.get.ts`
- Create: `server/api/admin/ai-caption.post.ts`
- Test: `tests/api-routes.test.ts`

**Interfaces:**
- Consumes: `getExperienceStore`, `signAdminSession`, `verifyAdminSession`, `verifyAdminPassword`, `generateStarBlessing`, `generateCaptionDraft`, `MEDIA_MANIFEST`, `DEFAULT_STORY`
- Produces HTTP JSON contracts:
  - `GET /api/experience` -> `ExperiencePayload` (merges `DEFAULT_STORY` + Firestore story overrides, and `MEDIA_MANIFEST` + Firestore per-media `caption`/`backNote`/`dateLabel`/`order`)
  - `POST /api/wish` body `{ wishText: string; reaction?: string }` -> `{ ok: true; blessing: string; provider: string }`
  - `POST /api/telemetry` body `{ milestone: 'unlocked' | 'candle_lit' | 'candle_blown' | 'letter_opened' | 'keepsake_saved' }` -> `{ ok: true }`
  - `POST /api/admin/session` body `{ secret: string }` -> sets `httpOnly` cookie `bday_admin_session` + `{ ok: true }`
  - `PUT /api/admin/story` body `{ story?: Partial<StoryConfig>; mediaOverrides?: Record<string, Partial<MemoryItem>> }` -> `{ ok: true }` (requires valid HMAC cookie)
  - `GET /api/admin/inbox` -> `{ wishes: [...]; events: [...] }` (requires valid HMAC cookie)
  - `POST /api/admin/ai-caption` body `{ filename: string; hint?: string }` -> `{ caption: string; backNote: string }` (requires valid HMAC cookie)

- [ ] **Step 1: Write failing tests for payload merging and Zod validation (`tests/api-routes.test.ts`)**

Write unit tests exercising the pure payload-merger and request validators:
- Merging `MEDIA_MANIFEST` (33 items) with partial Firestore overrides applies custom `caption`/`backNote` while keeping default warm Vietnamese captions for newly dropped files.
- `wishSchema` rejects empty strings and strings `> 600` chars; `admin` guard throws 401 when `bday_admin_session` cookie is missing or invalid.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/api-routes.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement the 7 Nitro event handlers with Zod validation**

Export testable helper functions alongside `defineEventHandler` in `server/api/*`. Configure `cookie` attributes on `bday_admin_session` (`httpOnly: true`, `sameSite: 'lax'`, `secure: process.env.NODE_ENV === 'production'`, `maxAge: 60 * 60 * 24 * 7`).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/api-routes.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add server/api tests/api-routes.test.ts
git commit -m "feat: implement Nitro serverless API routes for experience, wishes, and admin studio"
```

---

### Task 5: Persistent Three.js WebGL Cosmic Stage (`useCosmicStage` & `CosmicCanvas.client.vue`)

**Files:**
- Create: `app/composables/useCosmicStage.ts`
- Create: `app/components/stage/CosmicCanvas.client.vue`

**Interfaces:**
- Consumes: `ChapterId` from `shared/types/experience.ts`
- Produces in `app/composables/useCosmicStage.ts`:
  ```ts
  export interface CosmicStageController {
    mount: (canvas: HTMLCanvasElement) => void
    setChapter: (chapter: ChapterId) => void
    setHeartbeatCharge: (progress0to1: number) => void
    setCandleLit: (lit: boolean) => void
    setWindIntensity: (intensity0to1: number) => void
    launchFireworkBurst: (normalizedX?: number, normalizedY?: number) => void
    launchShootingStar: () => void
    dispose: () => void
  }
  export function createCosmicStage(options?: { reducedMotion?: boolean; isMobile?: boolean }): CosmicStageController
  ```

- [ ] **Step 1: Implement `createCosmicStage` and `CosmicCanvas.client.vue` adhering to Three.js GPU budget rules**

Build `useCosmicStage.ts` using pure `three` + `EffectComposer` + `RenderPass` + `UnrealBloomPass`:
- **Single `WebGLRenderer`** (`antialias: true`, `alpha: true`, `powerPreference: 'high-performance'`), `pixelRatio = Math.min(window.devicePixelRatio, 2)`, `outputColorSpace = THREE.SRGBColorSpace`, `toneMapping = THREE.ACESFilmicToneMapping`.
- **Starfield & Nebula Dust:** Single `THREE.BufferGeometry` + `THREE.Points` (`1800` particles on mobile, `3000` on desktop) with gentle pointer/deviceorientation parallax lerp (`alpha = 0.05`) and warp-in speed multiplier driven by `setHeartbeatCharge(0..1)`.
- **Procedural 3D Artisanal Cake Group (Visible in `candle` chapter):** Shared cylinder/torus/sphere geometries with creamy `MeshStandardMaterial` frosting, gold pearl accents, dynamic warm `THREE.PointLight(0xffaa44, 0 -> 2.8, 12)` toggled via GSAP on `setCandleLit(true)`, and flame mesh bending/scaling dynamically with `setWindIntensity(0..1)`.
- **HDR Bloom Fireworks & Shooting Star (`memories` & `star` chapters):** Pre-allocated `BufferGeometry` particle pool (zero per-frame `new Geometry()` allocations!) triggered by `launchFireworkBurst` and `launchShootingStar`.
- **Lifecycle & Accessibility:** Drive via `renderer.setAnimationLoop` + `THREE.Timer`; pause on `document.hidden`; attach `ResizeObserver` to canvas container; listen live to `matchMedia('(prefers-reduced-motion: reduce)')`; add `role="img"` and Vietnamese `aria-label` on `<canvas>`; explicitly `.dispose()` every geometry, material, composer target, and renderer on unmount.

- [ ] **Step 2: Verify TypeScript compilation and SSR safety**

Run: `npx nuxi typecheck`
Expected: Exit code 0 with zero SSR `window is not defined` errors (enforced by `.client.vue` boundary).

- [ ] **Step 3: Commit**

```bash
git add app/composables/useCosmicStage.ts app/components/stage/CosmicCanvas.client.vue
git commit -m "feat: build persistent Three.js HDR bloom cosmic stage and procedural 3D cake"
```

---

### Task 6: Stage Director State Machine & Chapters 1–2 (Heartbeat Unlock & Candle Ritual)

**Files:**
- Create: `app/composables/useStageDirector.ts`
- Create: `app/composables/useMicBlowDetector.ts`
- Create: `app/components/chapters/ChapterHeartbeat.vue`
- Create: `app/components/chapters/ChapterCandleRitual.vue`
- Test: `tests/stage-director.test.ts`

**Interfaces:**
- Produces in `app/composables/useStageDirector.ts`:
  ```ts
  export function useStageDirector(): {
    currentChapter: Ref<ChapterId>
    isCandleLit: Ref<boolean>
    isWishCountdownDone: Ref<boolean>
    viewedMemoryCount: Ref<number>
    canRevealLetter: ComputedRef<boolean>
    completeHeartbeatUnlock: () => Promise<void>
    lightCandle: () => Promise<void>
    completeWishCountdown: () => void
    blowOutCandle: () => Promise<void>
    recordMemoryViewed: (id: string) => void
    openLoveLetter: () => Promise<void>
    proceedToShootingStar: () => void
  }
  ```
- Produces in `app/composables/useMicBlowDetector.ts`:
  ```ts
  export function useMicBlowDetector(onWindLevel: (level0to1: number) => void, onBlowComplete: () => void): {
    isListening: Ref<boolean>
    micPermissionDenied: Ref<boolean>
    startListening: () => Promise<void>
    stopListening: () => void
  }
  ```

- [ ] **Step 1: Write failing state-transition tests (`tests/stage-director.test.ts`)**

Assert exact chapter flow and guards:
- Starts in `'heartbeat'`; `completeHeartbeatUnlock()` transitions to `'candle'` and dispatches `unlocked` telemetry.
- `blowOutCandle()` is a no-op until `isCandleLit.value === true` AND `isWishCountdownDone.value === true`; once both hold, calling `blowOutCandle()` transitions to `'memories'` after the 1500ms moment-of-darkness delay.
- `canRevealLetter` becomes `true` once `viewedMemoryCount >= 3` (unique memory IDs).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/stage-director.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement `useStageDirector.ts`, `useMicBlowDetector.ts`, `ChapterHeartbeat.vue`, and `ChapterCandleRitual.vue`**

- **`ChapterHeartbeat.vue` (Chapter 1):** Personal whispered greeting addressing `story.recipientNickname`, optional playful passcode input if `story.passcode` is non-empty, and a tactile glowing Heart Seal button (`pointerdown` / `touchstart` hold for `2400ms`). Updates `setHeartbeatCharge(p)`, plays heartbeat SFX + mobile `navigator.vibrate?.([35, 90, 35])` every 650ms while held, and supports keyboard `Space`/`Enter` hold accessibility.
- **`ChapterCandleRitual.vue` (Chapter 2):**
  1. *Unlit state:* Draggable/tappable golden match spark ("Chạm hoặc kéo tia sáng vào ngọn nến để thắp lửa ✨") -> calls `lightCandle()` + `soundscape.startBgm()`.
  2. *3-second Wish Ritual:* Soft breathing golden ring ("Nhắm mắt ước một điều thật đẹp cho tuổi mới của em nhé... 3... 2... 1...") -> unlocks blow detection.
  3. *Blow state:* Starts `useMicBlowDetector` (FFT low-band energy mapped to `0..1` flame bend; sustained `> 0.65` for 15 frames triggers `blowOutCandle()`) alongside an explicit glass CTA button ("Thổi vào mic hoặc chạm nhẹ để tắt nến 🌬️") so denied mic permissions never block her.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/stage-director.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/composables/useStageDirector.ts app/composables/useMicBlowDetector.ts app/components/chapters/ChapterHeartbeat.vue app/components/chapters/ChapterCandleRitual.vue tests/stage-director.test.ts
git commit -m "feat: implement stage director, heartbeat unlock, and interactive candle ritual"
```

---

### Task 7: Chapter 3 — 3D Memory Constellation, Flip Polaroids & Safe Video Decoder Pool

**Files:**
- Create: `app/composables/useVideoPool.ts`
- Create: `app/components/memories/PolaroidCard.vue`
- Create: `app/components/chapters/ChapterMemoryGalaxy.vue`
- Test: `tests/video-pool.test.ts`

**Interfaces:**
- Consumes: `MemoryItem` from `shared/types/experience.ts`, `useSoundscape`, `useStageDirector`
- Produces in `app/composables/useVideoPool.ts`:
  ```ts
  export function createVideoPool(maxConcurrent = 2): {
    acquire: (id: string, el: HTMLVideoElement, src: string, options?: { unmuted?: boolean }) => Promise<void>
    release: (id: string) => void
    releaseAll: () => void
    activeIds: () => string[]
  }
  ```

- [ ] **Step 1: Write failing LRU video decoder pool test (`tests/video-pool.test.ts`)**

```ts
import { describe, it, expect, vi } from 'vitest'
import { createVideoPool } from '../app/composables/useVideoPool'

function mockVideoEl() {
  return {
    src: '',
    muted: true,
    pause: vi.fn(),
    load: vi.fn(),
    removeAttribute: vi.fn(function (this: any) { this.src = '' }),
    play: vi.fn().mockResolvedValue(undefined),
  } as unknown as HTMLVideoElement
}

describe('createVideoPool (Review Focus #5: iOS max-2 hardware video decoders)', () => {
  it('evicts and detaches the oldest video decoder when a 3rd video is acquired', async () => {
    const pool = createVideoPool(2)
    const v1 = mockVideoEl()
    const v2 = mockVideoEl()
    const v3 = mockVideoEl()

    await pool.acquire('vid-1', v1, '/media/videos/1.mp4')
    await pool.acquire('vid-2', v2, '/media/videos/2.mp4')
    expect(pool.activeIds()).toEqual(['vid-1', 'vid-2'])

    await pool.acquire('vid-3', v3, '/media/videos/3.mp4', { unmuted: true })
    expect(pool.activeIds()).toEqual(['vid-2', 'vid-3'])
    expect(v1.pause).toHaveBeenCalled()
    expect(v1.removeAttribute).toHaveBeenCalledWith('src')
    expect(v1.load).toHaveBeenCalled()
    expect(v3.muted).toBe(false)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/video-pool.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement `useVideoPool.ts`, `PolaroidCard.vue`, and `ChapterMemoryGalaxy.vue`**

- **`useVideoPool.ts`:** Enforces `maxConcurrent = 2`, attaches all anti-fullscreen attributes (`playsinline`, `webkit-playsinline`, `disablePictureInPicture`, `x-webkit-airplay="deny"`, `webkitbeginfullscreen` prevention), and cleanly detaches `src` + calls `.load()` on evicted elements to free mobile VRAM immediately.
- **`PolaroidCard.vue`:** Warm archival Polaroid card (`--surface-paper`) with subtle washi-tape accent, dynamic specular glare on pointer tilt, transparent `.video-touch-shield` over `<video>`, and smooth 3D CSS `rotateY(180deg)` flip revealing handwritten `dateLabel` + `backNote` on the back face.
- **`ChapterMemoryGalaxy.vue`:**
  - **Orbit Mode (Default):** Displays batches of 8–10 memories in a curved 3D perspective arc draggable horizontally with momentum inertia, plus a *"✨ Tráo thêm kỷ niệm"* button that dissolves into golden sparkles, fires `cosmicStage.launchFireworkBurst()`, and deals the next unseen batch from all 33+ items.
  - **Scrapbook Drawer Mode:** Toggle button *"Xem toàn bộ album (33)"* opens a smooth glass sheet grid with lazy-loaded thumbnails so she can browse every single photo and video at her own pace.
  - **Focused Lightbox State:** Tapping any card glides it to center screen, calls `recordMemoryViewed(item.id)`, acquires unmuted playback from `videoPool` + calls `soundscape.duckBgm(true)` if `item.kind === 'video'`, and exposes the *"Lật xem lời nhắn mặt sau 💌"* button. Once `canRevealLetter` is true, floats a glowing Golden Wax-Sealed Envelope CTA (*"Có một bức thư anh viết riêng cho em..."*) at the bottom center.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/video-pool.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/composables/useVideoPool.ts app/components/memories/PolaroidCard.vue app/components/chapters/ChapterMemoryGalaxy.vue tests/video-pool.test.ts
git commit -m "feat: add 3D memory constellation, flippable polaroids, and safe max-2 video pool"
```

---

### Task 8: Chapters 4 & 5 — Wax-Sealed Love Letter, Shooting Star Oracle & Two-Way Reply

**Files:**
- Create: `app/components/chapters/ChapterLoveLetter.vue`
- Create: `app/components/chapters/ChapterShootingStar.vue`

**Interfaces:**
- Consumes: `StoryConfig` (`letterTitle`, `letterParagraphs`, `letterSignature`, `voiceNoteUrl`, `recipientNickname`), `POST /api/wish`, `useSoundscape`, `CosmicStageController.launchShootingStar`

- [ ] **Step 1: Implement `ChapterLoveLetter.vue` (Chapter 4)**

Render a tactile golden wax-sealed envelope (`--accent-gold`). On tap:
- Play `soundscape.playSfx('paper')`, break seal animation with GSAP timeline, unfold warm cream stationary card (`--surface-paper`, `--text-ink`), and reveal `story.letterParagraphs` sequentially with soft ink-blur easing (respecting `prefers-reduced-motion` with instant reveal + manual "Đọc tiếp / Hiện toàn bộ" skip control).
- If `story.voiceNoteUrl` is configured, show an inline mini waveform voice-note player that automatically ducks BGM via `soundscape.duckBgm(true)`.
- Conclude with `story.letterSignature` in `Dancing Script` and CTA *"Gửi điều ước lên Sao Băng cùng anh 🌟"* -> calls `proceedToShootingStar()`.

- [ ] **Step 2: Implement `ChapterShootingStar.vue` (Chapter 5)**

- **Shooting Star Wish Form:** Textarea (`maxlength="500"`, visible Vietnamese label) + quick reaction pills (*"Em xúc động muốn khóc luôn 🥺"*, *"Yêu anh nhiều lắm ❤️"*, *"Món quà tuyệt nhất tuổi mới ✨"*).
- **On Submit:** Calls `cosmicStage.launchShootingStar()` + `soundscape.playSfx('star')`, posts `{ wishText, reaction }` via `$fetch('/api/wish', { method: 'POST' })`, and displays the returned 2-sentence poetic *Ngôi sao Sinh nhật* blessing inside a shimmering starlight glass card.
- **Keepsake Card & Replay:** Renders a *"Lưu thiệp kỷ niệm 📸"* button (draws an offscreen HTML5 Canvas Polaroid keepsake with her nickname, date, and blessing for 1-tap PNG download) and a *"Ngắm lại bầu trời kỷ niệm ✨"* button returning cleanly to Chapter 3.

- [ ] **Step 3: Run Nuxt typecheck**

Run: `npx nuxi typecheck`
Expected: Exit code 0

- [ ] **Step 4: Commit**

```bash
git add app/components/chapters/ChapterLoveLetter.vue app/components/chapters/ChapterShootingStar.vue
git commit -m "feat: add wax-sealed love letter, shooting star AI wish blessing, and keepsake card"
```

---

### Task 9: Main Stage Assembly (`index.vue`), `/admin` Gift Studio (`admin.vue`) & Vercel Build Verification

**Files:**
- Create: `app/app.vue`
- Create: `app/pages/index.vue`
- Create: `app/pages/admin.vue`

**Interfaces:**
- Consumes: All chapter components, `CosmicCanvas.client.vue`, `InAppBrowserGuard.client.vue`, `HudControls.vue`, `/api/experience`, `/api/admin/*`

- [ ] **Step 1: Assemble `app/app.vue` and `app/pages/index.vue`**

- In `app/app.vue`: configure romantic Vietnamese SEO & OpenGraph tags via `useSeoMeta` (so pasting the Vercel link in Messenger/iMessage previews a lovely custom title & description), conditionally load Google Analytics 4 via `useHead` when `useRuntimeConfig().public.gtagId` is set, mount `<InAppBrowserGuard />`, and render `<NuxtPage />`.
- In `app/pages/index.vue`: fetch `const { data: experience } = await useFetch('/api/experience')`, mount `<CosmicCanvas ref="cosmicRef" />` + `<HudControls />`, and transition smoothly between `ChapterHeartbeat`, `ChapterCandleRitual`, `ChapterMemoryGalaxy`, `ChapterLoveLetter`, and `ChapterShootingStar` wired to `cosmicRef` methods (`setChapter`, `setCandleLit`, `setWindIntensity`, `launchFireworkBurst`, `launchShootingStar`).

- [ ] **Step 2: Build `/admin` Gift Studio (`app/pages/admin.vue`)**

Implement a clean 3-tab dark studio interface:
1. **Login Gate:** Password input posting to `POST /api/admin/session` (`ADMIN_SECRET_KEY`).
2. **Tab 1 — Kịch bản & Thư tình:** Live form editing `recipientNickname`, optional `passcode`, `greetingWhisper`, `candleWishPrompt`, `letterTitle`, `letterParagraphs`, and `letterSignature` -> saves via `PUT /api/admin/story` with live preview.
3. **Tab 2 — Kho Ký Ức (33+ Ảnh & Video):** Grid displaying every item from `/api/experience` (auto-discovered local files + overrides), inline inputs for `caption`, `backNote`, `dateLabel`, and a *"✨ Gợi ý lời nhắn AI"* button calling `POST /api/admin/ai-caption`.
4. **Tab 3 — Hộp Thư Của Bé (Real-time Inbox):** Polls/refreshes `GET /api/admin/inbox` displaying her exact unlock/candle timestamps, her birthday wish on the shooting star, and her reaction/message!

- [ ] **Step 3: Run full test suite, typecheck, and Vercel production build**

Run:
```powershell
npm run sync:media
npx vitest run
npx nuxi typecheck
$env:NITRO_PRESET="vercel"; npm run build
```
Expected:
- All Vitest suites PASS (`7/7` test files green)
- `nuxi typecheck` exits `0`
- `npm run build` with `NITRO_PRESET=vercel` succeeds and emits `.vercel/output/static/media/images/1.webp..18.webp`, `.vercel/output/static/media/videos/1.mp4..15.mp4`, and `.vercel/output/functions/__nitro.func` with zero errors.

- [ ] **Step 4: Local runtime smoke test**

Start preview server and verify HTTP 200 on `/` and `/api/experience` returning all 33 media items (`18` images + `15` videos) and default story payload.

- [ ] **Step 5: Commit**

```bash
git add app/app.vue app/pages
git commit -m "feat: wire 5-chapter birthday stage, admin gift studio, and verify Vercel build"
```
