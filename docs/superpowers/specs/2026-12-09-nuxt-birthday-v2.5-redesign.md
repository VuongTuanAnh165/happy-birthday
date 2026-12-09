# Vũ Trụ Của Riêng Em v2.5 — Dreamy Full-Viewport Redesign Spec

**Date:** 2026-12-09
**Goal:** Combine the beloved warmth, glowing handwritten typography (`Dancing Script` + `Quicksand`), interactive 3D gift-box unboxing, smoke-rising candle blow, and full-screen zero-gravity floating Polaroids of `legacy-v1` with Nuxt 4 + Three.js + GSAP + Howler.js + real video poster thumbnails + Firebase/AI two-way emotional finale — **strictly locked to 100% single viewport (`100dvh`, zero page scroll)**.

---

## 1. Visual & Typographic Direction ("Ngọt Ngào Mộng Mơ & Phép Màu Toàn Màn Hình")

### Viewport Lock (Zero Page Scroll)
- Main birthday experience (`app/pages/index.vue`): `fixed inset-0 h-[100dvh] w-screen max-h-[100dvh] overflow-hidden` on `html`, `body`, `#__nuxt`, and `<main>` (while `/admin` remains independently scrollable).
- Every chapter uses fluid `clamp()` sizing so desktop (`1280×720`, `1440×900`) and mobile (`375×667`, `390×844`) fit inside `100dvh` with **zero browser scrollbars**.

### Typography Pairing (Restored & Elevated from `legacy-v1`)
- **Primary Emotional Display / Headlines / Birthday Wish:** `Dancing Script` (600, 700), fluid scale `clamp(2.3rem, 5vw, 4.2rem)`, luminous rose-gold halo (`text-shadow: 0 0 24px rgba(255, 130, 175, 0.55), 0 2px 12px rgba(0,0,0,0.35)`).
- **Body, Prompts & Controls:** `Quicksand` (400, 500, 600, 700) — soft, rounded, youthful, warm Vietnamese readability.
- **Character Reveal Animation (`CharRevealText.vue`):** Staggered per-character Apple-style blur-in (`blur(12px) translateY(18px) opacity(0)` → sharp glowing characters) for hero whispers and birthday wishes.
- **Zero SaaS Chrome:** Remove `"Chương 1/5 · ..."` header badge. Top-right keeps only minimal floating frosted icon pills (Sound mute/unmute + subtle constellation dots).

### Atmospheric Color Progression
1. **Màn 1 (Hộp Quà 3D):** Starry Midnight (`#080716 → #180f30`) with interactive mouse/touch spotlight beam, parallax stars, and golden fairy dust.
2. **Màn 2 (Bánh Kem & Thắp/Thổi Nến):** Cozy Romantic Dusk (`#1b1033 → #381a4d`) illuminated by warm golden candlelight halo, drifting fireflies, and falling pastel sprinkles.
3. **Màn 3–5 (Pháo Hoa, 33 Kỷ Niệm, Phong Thư & Sao Băng):** After a `1.3s` pitch-dark dramatic breath → **Dreamy Twilight Aurora** (`#1a0f2e → #3f1d4f → #5c2756`) layered with slow-drifting rose/lavender/champagne aurora blobs — dark enough for glowing fireworks to blaze vividly while feeling warm, rosy, and dreamy.

---

## 2. Upgraded 5-Act Emotional Flow & Visual Craft

### Act 1 — Hộp Quà 3D Phép Màu (`ChapterGiftBox.vue`)
- **Visual:** Tactile 3D velvet-crimson & champagne-gold ribbon gift box with pointer-driven 3D perspective tilt + hologram glare + interactive spotlight beam + drifting stardust. (Supports optional secret passcode from `/admin` if set.)
- **Interaction & Cinematic Transition (GSAP Timeline):**
  1. Tap gift box or glowing frosted pill button (*"Chạm để mở quà nhé bé yêu (nhớ bật tiếng nha)"*) → `song.mp3` fades in smoothly.
  2. Lid springs upward & spins away; golden-rose volumetric light bursts from inside the box with 28 sparkling particles.
  3. Silky warm-white screen flash (`0.28s` peak → instant hidden swap to Act 2 → `0.7s` velvet fade-out).

### Act 2 — Bánh Kem 3D Kem Chảy, Lời Chúc Từng Nét & Khói Nến (`ChapterCandleRitual.vue` + `useCosmicStage.ts`)
- **Upgraded 3D Cake:** 3 pastel-rose & vanilla tiers + **scalloped white dripping cream icing**, **gold pearls**, **glossy strawberry/berry toppers**, **striped candle**, **layered flickering teardrop flame + glowing radial aura sprite**, floating fireflies, and pastel sprinkles.
- **Flow:**
  1. Glowing `Dancing Script` wish reveals letter-by-letter (`CharRevealText.vue`) above the cake.
  2. Tap *"Thắp nến lên nhé"* → spark ignites flame + warm golden `PointLight` swells across the cake.
  3. 3-second gentle wish ritual (*"Nhắm mắt ước một điều thật đẹp cho tuổi mới nhé... 3... 2... 1..."*).
  4. Real-time Mic Wind FFT blow detection bends the flame dynamically (with 1-tap fallback button) → flame extinguishes with **14 drifting blurred smoke wisps** rising into the air → `1.3s` Moment of Darkness → cake glides away → Fireworks!

### Act 3 — Pháo Hoa Vệt Sáng Rực Rỡ & Bầu Trời 33 Kỷ Niệm Toàn Màn Hình (`FireworksCanvas.client.vue` + `ChapterMemoryGalaxy.vue` + `useVideoThumbnails.ts`)
- **Dual-Layer High-FPS Fireworks (`FireworksCanvas.client.vue`):** Real launching rockets with glowing ascent trails exploding into dense rose/gold/lavender/champagne chrysanthemum & willow bursts with silky **`moveTo/lineTo` additive light tails** and twinkling glitter sparks (plus subtle sky glow pulse).
- **Real Video Poster Thumbnails (`useVideoThumbnails.ts`):** Background sequential 1-decoder capture (`#t=0.35` → offscreen `240×300` canvas JPEG data URL) runs during Acts 1–2 so **all 15 `.mp4` videos display real smiling video frames** (zero blank purple boxes!) while keeping live hardware `<video>` decoders capped at `<= 2` via `useVideoPool.ts`.
- **Full-Viewport Zero-Gravity Floating Polaroid Sky:**
  - After 2.5s of solo fireworks, **12 (mobile) to 16 (desktop) Polaroids** (interleaved photos + videos) bloom radially from center and float effortlessly across the full `100vw × 100dvh` sky with gentle sinusoidal drift & soft wall bounce (kept clear of the compact top wish banner and bottom floating dock).
  - **Focus & 180° Flip:** Hovering (desktop) or tapping (mobile) glides the card smoothly to center screen zoomed large & upright with 3D glare, dims the rest of the sky into dreamy bokeh, plays video inline with sound while smoothly ducking BGM (`0.85 → 0.15`), and lets her flip **180°** to read the handwritten date & sweet note on the back!
  - **Bottom Floating Glass Dock:**
    - *"Thêm chút phép màu"* — dissolves current cards into golden sparkles, bursts fresh fireworks, and deals the next unseen batch from all 33+ memories.
    - *"Kho kỷ niệm (33)"* — glass grid overlay showing all 18 photos + 15 videos with real captured poster thumbnails.
    - **Floating Golden Envelope CTA** — pulses gently to enter Act 4 whenever she's ready (highlighted after viewing 3 memories, still accessible anytime).

### Act 4 — Phong Thư Sáp Vàng Mở Nắp GSAP (`ChapterLoveLetter.vue`)
- **True Choreographed Envelope Animation (GSAP):** Tapping the glowing heart wax seal pulses & dissolves the seal → triangular envelope flap hinges open in 3D (`rotateX(-180deg)`) → cream archival letter slides smoothly upward out of the pocket and expands to center screen (constrained within `max-h-[82dvh]` with gentle internal scroll only if text is long — never scrolling the main page).
- Warm `Dancing Script` title & signature + soft `Quicksand` body paragraphs revealing smoothly without empty spacing jumps, plus optional voice note player.

### Act 5 — Sao Băng Xẹt Ngang Trời & Hồi Âm Bí Mật (`ChapterShootingStar.vue`)
- **True Animated Shooting Star Comet:** Clicking *"Thả điều ước lên Sao Băng"* launches a real diagonal glowing comet head across `FireworksCanvas.client.vue` leaving a sparkling, slowly fading stardust trail.
- Compact, zero-scroll romantic card in `Dancing Script + Quicksand`, AI 3-tier star blessing (`<= 4.5s` budget) + Firebase real-time inbox sync + upgraded Keepsake PNG download (`toBlob` + `createObjectURL` for iOS Safari, word-wrapping respecting `\n` line breaks).

---

## 3. Preserved Backend, Security & Vercel Strengths
- Keep Nuxt 4 (`4.7.1`), `scripts/sync-media-manifest.mjs`, Vercel Edge CDN static media serving, `/admin` Gift Studio with Firestore persistence check, stateless HMAC auth, 3-tier AI oracle (`Gemini -> Groq -> OpenRouter -> Curated`), and mobile Zalo/TikTok WebView guard intact.
