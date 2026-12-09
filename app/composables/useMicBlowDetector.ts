import { onBeforeUnmount, ref } from 'vue'

export function useMicBlowDetector(
  onWindLevel: (level0to1: number) => void,
  onBlowComplete: () => void,
) {
  const isListening = ref(false)
  const micPermissionDenied = ref(false)

  let audioCtx: AudioContext | null = null
  let stream: MediaStream | null = null
  let rafId: number | null = null
  let blowFrames = 0
  let completed = false

  function stopListening() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    if (stream) {
      stream.getTracks().forEach(t => t.stop())
      stream = null
    }
    if (audioCtx && audioCtx.state !== 'closed') {
      audioCtx.close().catch(() => {})
      audioCtx = null
    }
    isListening.value = false
    onWindLevel(0)
  }

  async function startListening() {
    if (isListening.value || completed) return
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      micPermissionDenied.value = true
      return
    }

    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtor) {
        micPermissionDenied.value = true
        stopListening()
        return
      }

      audioCtx = new AudioCtor()
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume().catch(() => {})
      }
      const analyser = audioCtx.createAnalyser()
      analyser.fftSize = 256
      const source = audioCtx.createMediaStreamSource(stream)
      source.connect(analyser)

      const bufferLength = analyser.frequencyBinCount
      const dataArray = new Uint8Array(bufferLength)
      const lowBandCount = Math.max(8, Math.floor(bufferLength / 3))
      isListening.value = true

      const tick = () => {
        if (!isListening.value || completed) return
        analyser.getByteFrequencyData(dataArray)
        let sum = 0
        for (let i = 0; i < lowBandCount; i++) {
          sum += dataArray[i] ?? 0
        }
        const avg = sum / lowBandCount
        const level = Math.max(0, Math.min(1, (avg - 22) / 72))
        onWindLevel(level)

        if (avg > 76) {
          blowFrames++
          if (blowFrames >= 14) {
            completed = true
            stopListening()
            onBlowComplete()
            return
          }
        } else {
          blowFrames = Math.max(0, blowFrames - 1)
        }
        rafId = requestAnimationFrame(tick)
      }

      rafId = requestAnimationFrame(tick)
    } catch {
      micPermissionDenied.value = true
      stopListening()
    }
  }

  onBeforeUnmount(() => {
    stopListening()
  })

  return {
    isListening,
    micPermissionDenied,
    startListening,
    stopListening,
  }
}
