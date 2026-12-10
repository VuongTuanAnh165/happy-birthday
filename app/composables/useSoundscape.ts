import { ref, type Ref } from 'vue'
import { Howl, Howler } from 'howler'

export type SfxKind = 'chime' | 'heartbeat' | 'spark' | 'firework' | 'paper' | 'star'

export interface SoundscapeController {
  isMuted: Ref<boolean>
  isDucking: Ref<boolean>
  preloadBgm: () => void
  startBgm: () => void
  duckBgm: (duck: boolean) => void
  toggleMute: () => void
  playSfx: (kind: SfxKind) => void
  dispose: () => void
}

const FULL_VOL = 0.85
const DUCK_VOL = 0.15

function synthCue(ctx: AudioContext, kind: SfxKind) {
  const now = ctx.currentTime
  if (kind === 'heartbeat') {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(62, now)
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.14)
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.22, now + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.19)
    return
  }

  if (kind === 'chime' || kind === 'star') {
    const freqs = kind === 'star' ? [659.25, 880, 1174.66] : [523.25, 659.25, 783.99]
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      const t = now + idx * 0.08
      osc.frequency.setValueAtTime(f, t)
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.11, t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.55)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.56)
    })
    return
  }

  if (kind === 'spark' || kind === 'paper' || kind === 'firework') {
    const duration = kind === 'firework' ? 0.55 : kind === 'paper' ? 0.28 : 0.18
    const bufferSize = Math.floor(ctx.sampleRate * duration)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35))
    }
    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = kind === 'firework' ? 'lowpass' : 'bandpass'
    filter.frequency.setValueAtTime(kind === 'firework' ? 280 : kind === 'paper' ? 1200 : 2400, now)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(kind === 'firework' ? 0.25 : 0.12, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
    noise.connect(filter).connect(gain).connect(ctx.destination)
    noise.start(now)
  }
}

export function createSoundscape(): SoundscapeController {
  const isMuted = ref(false)
  const isDucking = ref(false)
  let bgm: Howl | null = null
  let sfxCtx: AudioContext | null = null
  let wasPlayingBeforeHide = false
  let bgmPrefetched = false

  function ensureBgm(): Howl {
    if (!bgm) {
      bgm = new Howl({
        src: ['/media/audio/song.mp3'],
        loop: true,
        volume: 0,
        html5: false,
      })
    }
    return bgm
  }

  function preloadBgm() {
    if (bgmPrefetched || typeof fetch === 'undefined') return
    bgmPrefetched = true
    fetch('/media/audio/song.mp3').catch(() => {})
  }

  function startBgm() {
    const track = ensureBgm()
    if (track.playing()) return
    track.play()
    const target = isDucking.value ? DUCK_VOL : FULL_VOL
    track.fade(0, target, 2000)
  }

  function duckBgm(duck: boolean) {
    isDucking.value = duck
    if (!bgm) return
    const target = duck ? DUCK_VOL : FULL_VOL
    if (!bgm.playing()) {
      bgm.volume(target)
      return
    }
    const current = Number(bgm.volume() ?? FULL_VOL)
    bgm.fade(current, target, 500)
  }

  function toggleMute() {
    isMuted.value = !isMuted.value
    Howler.mute(isMuted.value)
    if (bgm) {
      bgm.mute(isMuted.value)
    }
  }

  function playSfx(kind: SfxKind) {
    if (isMuted.value || typeof window === 'undefined') return
    try {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtor) return
      if (!sfxCtx) {
        sfxCtx = new AudioCtor()
      }
      if (sfxCtx.state === 'suspended') {
        sfxCtx.resume().catch(() => {})
      }
      synthCue(sfxCtx, kind)
    } catch {
      // Never block UI interactions if audio hardware is busy
    }
  }

  const onVisibilityChange = () => {
    if (!bgm) return
    if (document.hidden) {
      wasPlayingBeforeHide = bgm.playing()
      if (wasPlayingBeforeHide) bgm.pause()
    } else if (wasPlayingBeforeHide) {
      bgm.volume(isDucking.value ? DUCK_VOL : FULL_VOL)
      bgm.play()
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange)
  }

  function dispose() {
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
    bgm?.unload()
    bgm = null
    if (sfxCtx && sfxCtx.state !== 'closed') {
      sfxCtx.close().catch(() => {})
    }
    sfxCtx = null
    sharedSoundscape = null
  }

  return {
    isMuted,
    isDucking,
    preloadBgm,
    startBgm,
    duckBgm,
    toggleMute,
    playSfx,
    dispose,
  }
}

let sharedSoundscape: SoundscapeController | null = null

export function useSoundscape(): SoundscapeController {
  if (!sharedSoundscape) {
    sharedSoundscape = createSoundscape()
  }
  return sharedSoundscape
}
