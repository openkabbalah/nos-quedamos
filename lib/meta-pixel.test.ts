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
  expect(fbq).toHaveBeenCalledWith(
    "track",
    "Lead",
    { content_name: "Plan Pro" },
    { eventID: expect.any(String) },
  )
})

it("reutiliza el UUID del alta sin volver a enviar la conversión al servidor", () => {
  const fbq = vi.fn()
  const fetch = vi.fn()
  vi.stubGlobal("window", { fbq, location: new URL("https://nosquedamos.com.ar/registro") })
  vi.stubGlobal("fetch", fetch)
  const id = crypto.randomUUID()
  track("CompleteRegistration", undefined, id)
  expect(fbq).toHaveBeenCalledWith("track", "CompleteRegistration", {}, { eventID: id })
  expect(fetch).not.toHaveBeenCalled()
})
