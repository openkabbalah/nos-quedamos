// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { expect, test, vi } from "vitest"
import { Lightbox } from "./lightbox"

test("abre en la foto solicitada, navega en ambos sentidos y cierra con Escape", async () => {
  // jsdom no implementa los métodos nativos. Playwright prueba el diálogo real.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  const close = vi.fn(() => root.render(null))
  try {
    await act(async () =>
      root.render(<Lightbox photos={["/a.jpg", "/b.jpg"]} index={1} onClose={close} />),
    )
    const dialog = host.querySelector("dialog")!
    expect(dialog.open).toBe(true)
    const key = async (key: string) =>
      act(async () => {
        dialog.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }))
      })
    expect(dialog.querySelector("img")?.src).toMatch(/b.jpg$/)
    await key("ArrowRight")
    expect(dialog.querySelector("img")?.src).toMatch(/a.jpg$/)
    await key("ArrowLeft")
    expect(dialog.querySelector("[role=status]")?.textContent).toBe("2 / 2")
    await key("Escape")
    expect(close).toHaveBeenCalledOnce()
    expect(host.querySelector("dialog")).toBeNull()
    expect(document.body.style.overflow).toBe("")
  } finally {
    await act(async () => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
  }
})
