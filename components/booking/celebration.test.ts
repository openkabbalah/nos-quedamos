// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { celebrate } from "./celebration"
import { ding } from "./sound"
vi.mock("./sound", () => ({ ding: vi.fn() }))

function setup(reduced: boolean) {
  vi.stubGlobal("matchMedia", () => ({ matches: reduced }))
  vi.stubGlobal(
    "requestAnimationFrame",
    vi.fn(() => 1),
  )
  vi.stubGlobal("cancelAnimationFrame", vi.fn())
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    {} as CanvasRenderingContext2D,
  )
}
afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
  sessionStorage.clear()
  document.body.replaceChildren()
})

test("celebra una sola vez por código, incluso al volver en la misma sesión", () => {
  setup(false)
  const stop = celebrate("R1", "#123456")
  expect(document.querySelectorAll("canvas[aria-hidden=true]")).toHaveLength(1)
  stop?.()
  celebrate("R1", "#123456")
  sessionStorage.setItem("celebrated:R2", "1")
  celebrate("R2", "#123456")
  expect(document.querySelector("canvas")).toBeNull()
  expect(ding).toHaveBeenCalledOnce()
  celebrate("R3", "#123456")
  expect(ding).toHaveBeenCalledTimes(2)
})

test("la preferencia de movimiento reducido evita confeti y sonido", () => {
  setup(true)
  celebrate("R4", "#111111")
  expect(document.querySelector("canvas")).toBeNull()
  expect(ding).not.toHaveBeenCalled()
})

test("la bienvenida tiene confeti propio sin volver a sonar", () => {
  setup(false)
  celebrate("R5", "#111111", true)
  expect(document.querySelector("canvas")).not.toBeNull()
  expect(ding).not.toHaveBeenCalled()
})
