let audio: AudioContext | undefined

export function unlock() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
  try {
    if (!audio) {
      audio = new AudioContext()
      try {
        sessionStorage.setItem("guest-audio-gesture", "1")
      } catch {
        /* Sin persistencia. */
      }
    }
    if (audio.state === "suspended") void audio.resume().catch(() => {})
  } catch {
    /* Web Audio puede estar bloqueado. */
  }
}

export function ding() {
  // Al volver de Mercado Pago hay un documento nuevo. Solo intentamos
  // recuperar el audio si ya hubo un gesto y el navegador lo permite.
  if (!audio) {
    try {
      if (sessionStorage.getItem("guest-audio-gesture") === "1") audio = new AudioContext()
    } catch {
      return
    }
  }
  if (audio?.state !== "running") return
  try {
    const now = audio.currentTime
    const amplitudes = [1, 0.45, 0.22, 0.08]
    for (const [i, ratio] of [1, 2.76, 5.4, 8.9].entries()) {
      const oscillator = audio.createOscillator(),
        volume = audio.createGain()
      oscillator.frequency.value = 1568 * ratio
      volume.gain.setValueAtTime(0.0001, now)
      volume.gain.exponentialRampToValueAtTime(0.32 * amplitudes[i], now + 0.008)
      volume.gain.exponentialRampToValueAtTime(0.0001, now + 2.2)
      oscillator.connect(volume).connect(audio.destination)
      oscillator.start(now)
      oscillator.stop(now + 2.2)
    }
  } catch {
    /* La confirmación siempre funciona sin audio. */
  }
}
