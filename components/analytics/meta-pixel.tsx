"use client"

import Script from "next/script"
import { usePathname, useSearchParams } from "next/navigation"
import { Suspense, useEffect, useLayoutEffect, useRef } from "react"
import { initPixel, track } from "@/lib/meta-pixel"

function whatsapp(event: MouseEvent) {
  const link = event.target instanceof Element ? event.target.closest("a") : null
  if (link?.protocol === "https:" && link.hostname === "wa.me") {
    // Solo etiquetas editoriales. El destino y el texto precargado pueden incluir datos personales.
    track("Lead", { content_name: link.dataset.metaLead || "Probar Nos Quedamos" })
  }
}

function MetaPixel() {
  const path = usePathname()
  const query = useSearchParams()
  const last = useRef<string | null>(null)
  useLayoutEffect(() => {
    try {
      initPixel()
    } catch {
      // El navegador puede bloquear el Pixel.
      return
    }
    document.addEventListener("click", whatsapp, true)
    return () => document.removeEventListener("click", whatsapp, true)
  }, [])

  useEffect(() => {
    const key = path + "?" + query.toString()
    if (key === last.current) return
    last.current = key
    track("PageView")
    if (
      path === "/registro" &&
      query.get("solicitud") === "lista" &&
      document.cookie.split("; ").includes("nq_trial_event=1")
    ) {
      document.cookie = "nq_trial_event=; Path=/registro; Max-Age=0; SameSite=Lax"
      track("CompleteRegistration")
    }
  }, [path, query])

  return (
    <Script src="https://connect.facebook.net/en_US/fbevents.js" strategy="afterInteractive" />
  )
}

// Solo se incluye desde SiteHeader. Nunca medir rutas con tokens de huéspedes.
export function MarketingPixel() {
  const path = usePathname()
  if (
    !/^\/(?:motor-de-reservas-[a-z0-9-]+|alternativas-a-bamo|sincronizar-airbnb-booking|casos-de-exito(?:\/[a-z0-9-]+)?|guia|registro|embajadores|espera|regalo)?$/.test(
      path,
    )
  )
    return null
  return (
    <Suspense fallback={null}>
      <MetaPixel />
    </Suspense>
  )
}
