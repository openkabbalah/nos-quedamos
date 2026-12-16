// @vitest-environment jsdom
import { expect, test, vi } from "vitest"
import { ding, unlock } from "./sound"

test("el primer gesto prepara un solo contexto y el ding usa cuatro armónicos", () => {
  const start = vi.fn(),
    stop = vi.fn(),
    ramp = vi.fn()
  const frequencies: { value: number }[] = []
  const context = vi.fn()
  vi.stubGlobal("matchMedia", () => ({ matches: false }))
  vi.stubGlobal(
    "AudioContext",
    class {
      state = "running"
      currentTime = 0
      constructor() {
        context()
      }
      createOscillator() {
        const frequency = { value: 0 }
        frequencies.push(frequency)
        return { frequency, start, stop, connect: (node: AudioNode) => node }
      }
      createGain() {
        return {
          gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: ramp },
          connect: vi.fn(),
        }
      }
    },
  )
  try {
    unlock()
    unlock()
    expect(context).toHaveBeenCalledOnce()
    expect(start).not.toHaveBeenCalled()
    ding()
    expect(frequencies.map((f) => f.value)).toEqual([1, 2.76, 5.4, 8.9].map((n) => 1568 * n))
    for (const amplitude of [1, 0.45, 0.22, 0.08])
      expect(ramp).toHaveBeenCalledWith(0.32 * amplitude, 0.008)
    expect(start).toHaveBeenCalledTimes(4)
    expect(stop).toHaveBeenCalledWith(2.2)
  } finally {
    vi.unstubAllGlobals()
    sessionStorage.clear()
  }
})
