"use client"
import { useEffect, useState } from "react"
import { Share, Smartphone, X } from "lucide-react"

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<unknown> }

// El evento de instalación de Android/Chrome puede llegar antes de que se monte el menú.
let deferred: PromptEvent | null = null
const listeners = new Set<() => void>()
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault()
    deferred = e as PromptEvent
    listeners.forEach((l) => l())
  })
  window.addEventListener("appinstalled", () => {
    deferred = null
    listeners.forEach((l) => l())
  })
}

export function RegisterPanelApp() {
  useEffect(() => {
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/panel-sw.js", { scope: "/panel" }).catch(() => {})
  }, [])
  return null
}

function standalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function ios() {
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  )
}

// Botón del menú del panel: instala la app (Android/Chrome) o muestra cómo hacerlo (iPhone).
export function InstallPanel() {
  const [state, setState] = useState<"hidden" | "prompt" | "ios">("hidden")
  const [help, setHelp] = useState(false)

  useEffect(() => {
    const update = () =>
      setState(standalone() ? "hidden" : deferred ? "prompt" : ios() ? "ios" : "hidden")
    update()
    listeners.add(update)
    return () => {
      listeners.delete(update)
    }
  }, [])

  if (state === "hidden") return null
  return (
    <>
      <button
        type="button"
        onClick={async () => {
          if (state === "ios") return setHelp(true)
          await deferred?.prompt()
          deferred = null
          setState("hidden")
        }}
        className="mt-4 flex w-full items-center gap-3 rounded-xl border bg-secondary/60 p-3 text-left text-sm"
      >
        <Smartphone size={18} className="shrink-0 text-primary" />
        <span>
          <strong className="block">Instalá el panel</strong>
          <span className="text-muted-foreground">Abrilo como una app desde tu celular.</span>
        </span>
      </button>
      {help && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Instalar en iPhone"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
          onClick={() => setHelp(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-6 text-sm shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-lg">Instalá el panel en tu iPhone</h2>
              <button className="control" aria-label="Cerrar" onClick={() => setHelp(false)}>
                <X size={16} />
              </button>
            </div>
            <ol className="mt-4 space-y-3">
              <li>
                1. Abrí el panel en <strong>Safari</strong>.
              </li>
              <li className="flex flex-wrap items-center gap-1">
                2. Tocá <Share size={16} aria-label="Compartir" /> <strong>Compartir</strong>.
              </li>
              <li>
                3. Elegí <strong>Agregar a inicio</strong> y confirmá.
              </li>
            </ol>
            <p className="mt-4 text-muted-foreground">
              Vas a ver el ícono de Nos Quedamos en tu pantalla de inicio.
            </p>
          </div>
        </div>
      )}
    </>
  )
}
