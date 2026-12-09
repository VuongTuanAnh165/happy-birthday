# Vũ Trụ Của Riêng Em — Nuxt 4 Cinematic Birthday Experience Design Spec

**Date:** 2026-12-09
**Target Recipient:** Beloved girlfriend ("bé người yêu siêu đáng yêu")
**Deployment Target:** Vercel (`nitro.preset: 'vercel'`, Edge CDN static media + Nitro Serverless API)

---

## 1. Intent & Emotional Goal

Transform the current 2-scene vanilla HTML/CSS/JS birthday card into an intimate, tear-jerking, 5-chapter interactive short film (**2.5–3.5 minutes**) built on **Nuxt 4 (`nuxt@latest`)**. The experience must take her through a deliberate emotional arc:

1. **Suspense & Exclusivity** (*"Nhịp Đập Nửa Đêm"* — biometric-style thumb hold & heartbeat haptics)
2. **Warmth & Ritual** (*"Thắp Lửa & Điều Ước"* — dragging a spark to light an artisanal 3D cake, 3-second eye-close wish countdown, real-time mic blow detection)
3. **Awe & Joy** (*"Pháo Hoa Chạng Vạng & Dải Ngân Hà Ký Ức"* — Three.js HDR bloom fireworks over deep twilight + interactive 3D Memory Orbit & Scrapbook Grid for 18+ photos and 15+ videos with 180° flip-to-read handwritten notes and smooth audio ducking)
4. **Deep Emotion** (*"Phong Thư Cuối Cùng"* — wax-sealed golden envelope unfolding a paragraph-by-paragraph handwritten love letter, with optional voice note track)
5. **Two-Way Connection** (*"Sao Băng Điều Ước & Hồi Âm Bí Mật"* — shooting star wish blessed by AI oracle + real-time reaction/message sent straight to Firebase Firestore so the boyfriend sees her reaction live in `/admin`)

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Latest Nuxt 4 Architecture:** Scaffolded via `npm create nuxt@latest` using Nuxt 4 `app/` directory conventions (`app/pages`, `app/components`, `app/composables`, `server/api`, `shared/types`).
- **Zero-Config Media Extensibility on Vercel:** Auto-discover all `.webp/.jpg/.png` and `.mp4/.webm` files dropped into `assets/{images,videos}` or `public/media/{images,videos}` at dev/build time via a manifest generator, AND merge live metadata/uploads from Firebase Firestore & Storage.
- **60fps Mobile-First Performance on 4G:** First interactive paint < 1.8s. Never preload 38MB of `.mp4` upfront; cap concurrent active `<video>` decoders to `<= 2` to prevent iOS Safari hardware decoder blackout.
- **Battle-Tested Mobile WebView Armor:** Preserve and upgrade Zalo/TikTok/Instagram WebView detection, Android Chrome `intent://` deep-link breakout, and multi-layer inline video anti-fullscreen shielding.
- **Live `/admin` Gift Studio:** Password-protected by `ADMIN_SECRET_KEY` + stateless HMAC cookie (`HMAC_SECRET_KEY`) allowing live editing of love letter copy, nickname, Polaroid back-captions (with Gemini/Groq AI caption assistant), and viewing her real-time birthday wishes/replies.

### Non-Goals
- Multi-tenant SaaS user registration (this is a bespoke luxury gift tailored for one couple, with one private `/admin` studio).
- Heavy external `.glb` 3D room models (>5MB) that force a long loading bar on mobile 4G.

### Anti-Goals (Failure Conditions Even If Code Works)
- **Washed-out bright pastel backgrounds during fireworks/candlelight:** Never put additive fireworks or warm candlelight over bright `#ffdde1` pink; maintain Deep Twilight Velvet (`#070711` → `#160F29`) so HDR bloom glows cinematically.
- **Robotic AI text pretending to be the boyfriend during her live flow:** The love letter and memory notes must come from his curated config/Firestore; AI during her flow is strictly framed as a whimsical *"Ngôi sao Sinh nhật hồi đáp điều ước"* in Chapter 5, while AI caption drafting lives in `/admin` as his creative assistant.
- **Hard failure when external cloud APIs fail:** If Firebase or Gemini/Groq/OpenRouter keys hit quota or timeout, the experience must degrade gracefully to bundled defaults/curated blessings with zero 500 errors.
- **Secret leakage:** Never expose private API keys (`GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `FIREBASE_PRIVATE_KEY`, `HMAC_SECRET_KEY`, `ADMIN_SECRET_KEY`) in client bundles, `runtimeConfig.public`, or git-tracked files.

---

## 3. Architectural Approaches Considered

| Approach | Summary | Trade-offs | Decision |
| :--- | :--- | :--- | :--- |
| **A. Nuxt 4 + Pure Three.js (`.client.vue`) + GSAP + Howler.js + Nitro Serverless** | Single persistent `WebGLRenderer` canvas behind reactive Vue/Tailwind glass UI overlays; Nitro API routes wrap Firebase Admin & multi-provider AI fallback; build-time manifest indexes static media for Vercel CDN. | Requires writing ~250 lines of clean Three.js buffer/light code instead of declarative `<TresMesh>` tags, **but eliminates 100% of Nuxt 4 peer-dependency conflicts** and ensures strict single-context GPU lifecycle control on mobile. | **PICKED** |
| **B. Nuxt 4 + TresJS Wrapper Ecosystem (`@tresjs/core` + `@tresjs/post-processing`)** | Declarative Vue components for Three.js meshes and bloom post-processing. | `@tresjs/post-processing` frequently lags behind `nuxt@latest` (Nuxt 4) and latest `three` releases, causing `ERESOLVE` build failures on Vercel and harder GPU memory disposal. | Rejected |
| **C. Pure 2D CSS/Canvas Nuxt App (No WebGL)** | CSS gradients + 2D canvas fireworks + DOM transforms. | Fast to build, but lacks authentic 3D spatial depth, volumetric candle point-lighting, and 3D orbital perspective for the 33-memory galaxy. | Rejected |

---

## 4. Visual & Audio Design System ("Midnight Velvet & Warm Candlelight")

### Semantic Color Tokens (`app/assets/css/tokens.css`)
- `--bg-cosmos-deep: #070711` (Midnight core background)
- `--bg-cosmos-twilight: #140E26` (Twilight gradient mid-tone)
- `--bg-glass: rgba(22, 16, 40, 0.58)` with `backdrop-filter: blur(20px)`
- `--border-glass: rgba(255, 240, 245, 0.16)`
- `--accent-rose: #FF5D8F` (Primary romantic highlight)
- `--accent-gold: #F5C469` (Candlelight, wax seal, shooting star, HDR embers)
- `--accent-lavender: #C4B5FD` (Secondary nebula glow)
- `--text-primary: #FFF8FA` (Contrast > 14:1 on cosmos dark)
- `--text-secondary: #E2D4F0` (Contrast > 9:1 on glass)
- `--surface-paper: #FFFDF9` with `--text-ink: #2B1E28` (Warm archival paper for Polaroid frames & Chapter 4 Love Letter, contrast > 13:1)

### Typography Pairing
- **Display / Chapter Titles:** `Playfair Display` (600, 700, Italic — full Vietnamese glyph support)
- **UI & Narrative Prompts:** `Be Vietnam Pro` (400, 500, 600 — 16px minimum body size, `1.6` line-height)
- **Handwritten Notes & Letter Signature:** `Dancing Script` (600, 700)

### Multi-Layer Audio Architecture (`useSoundscape.ts` via Howler.js)
- **BGM Track:** `/media/audio/song.mp3` (looped, warm fade-in on candle light `0 -> 0.85` over 2s; smooth ducking `0.85 -> 0.15` over 500ms whenever a video memory is inspected or voice note plays).
- **Synthesized / Lightweight Web Audio SFX (`useProceduralSfx.ts`):** Zero extra `.mp3` downloads needed — pure Web Audio API soft music-box chime (Chapter 1), heartbeat thump, spark crackle (Chapter 2), firework distant boom/shimmer (Chapter 3), and paper unfold rustle (Chapter 4), plus global mute/unmute pill (`44x44px` touch target).

---

## 5. Technical Architecture & Vercel Compatibility

### Directory & Data Flow
1. **Static Media Sync & Manifest (`scripts/sync-media-manifest.mjs`):**
   - Runs automatically on `postinstall` / `dev:prepare` / `build:before` Nuxt hook.
   - Copies/syncs any files in `assets/{images,videos,audio}` into `public/media/{images,videos,audio}` (so dropping new files in either folder works) and writes `shared/generated/media-manifest.ts` with deterministic IDs (`img-1`..`img-18`, `vid-1`..`vid-15`), media types, and CDN paths.
   - Guarantees **100% Vercel Serverless compatibility** without runtime `fs.readdir` calls against `public/`.
2. **Server API Layer (`server/api/*`):**
   - `GET /api/experience`: Merges `media-manifest.ts` with custom captions, ordering, nickname, and love letter stored in **Firebase Firestore** (`collection: 'birthday_config'`), falling back cleanly to `shared/default-story.ts` if Firestore is unreachable.
   - `POST /api/telemetry`: Records milestone events (`unlocked`, `candle_lit`, `candle_blown`, `letter_opened`) to Firestore (`collection: 'birthday_events'`).
   - `POST /api/wish`: Saves her shooting-star wish / secret reply to Firestore (`collection: 'birthday_wishes'`) and invokes the 3-tier AI blessing chain (`Gemini -> Groq -> OpenRouter -> Curated Fallback`, max 5s timeout).
   - `POST /api/admin/login`, `PUT /api/admin/story`, `POST /api/admin/ai-caption`, `GET /api/admin/inbox`: Protected by stateless HMAC-SHA256 session cookie (`HMAC_SECRET_KEY`) verifying `ADMIN_SECRET_KEY`.
3. **Environment & Security Contract (`.env` -> `nuxt.config.ts`):**
   - `runtimeConfig` (Server-only): `geminiApiKey`, `geminiModel`, `groqApiKey`, `openrouterApiKey`, `firebaseClientEmail`, `firebasePrivateKey` (normalized via `.replace(/\\n/g, '\n')`), `hmacSecretKey`, `adminSecretKey`.
   - `runtimeConfig.public` (Client-safe): `siteUrl`, `gtagId`, `firebaseApiKey`, `firebaseAuthDomain`, `firebaseProjectId`, `firebaseStorageBucket`, `firebaseMessagingSenderId`, `firebaseAppId`.
   - `.gitignore` must strictly ignore `.env`, `.env.*` (except `.env.example`), `.nuxt/`, `.output/`, `node_modules/`.
