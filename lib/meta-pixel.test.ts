import { afterEach, expect, it, vi } from "vitest"
import { track } from "./meta-pixel"

afterEach(() => {
  vi.unstubAllGlobals()
})

it("tolera que falte fbq o lo bloquee el navegador", () => {
  vi.stubGlobal("window", {})
  expect(() => track("PageView")).not.toThrow()
  vi.stubGlobal("window", {
    fbq: () => {
      throw new Error("bloqueado")
    },
  })
  expect(() => track("Lead")).not.toThrow()
})

it("envía solo la etiqueta del CTA", () => {
  const fbq = vi.fn()
  vi.stubGlobal("window", { fbq })
  track("Lead", { content_name: "Plan Pro" })
  expect(fbq).toHaveBeenCalledWith("track", "Lead", { content_name: "Plan Pro" })
})
