"use client"

import { marketingPaths } from "@/lib/meta-marketing"
import Script from "next/script"
import { usePathname, useSearchParams } from "next/navigation"
import { Suspense, useEffect, useLayoutEffect, useRef } from "react"
import { initPixel, track } from "@/lib/meta-pixel"

function whatsapp(event: MouseEvent) {
  const link = event.target instanceof Element ? event.target.closest("a") : null
  if (
    link?.protocol === "https:" &&
    link.hostname === "wa.me" &&
    link.dataset.metaSkip === undefined
  ) {
    // Solo etiquetas editoriales. El destino y el texto precargado pueden incluir datos personales.
    const form = ["/registro", "/embajadores"].includes(window.location.pathname)
      ? document.querySelector("#solicitud form")
      : null
    const email = form?.querySelector<HTMLInputElement>('input[name="email"]')
    const phone = form?.querySelector<HTMLInputElement>('input[name="phone"]')
    track(
      "Lead",
      { content_name: link.dataset.metaLead || "Probar Nos Quedamos" },
      undefined,
      {
        email:
          email?.validity.valid && email.value.length <= 254
            ? email.value.trim() || undefined
            : undefined,
        phone: phone?.value && phone.value.length <= 40 ? phone.value : undefined,
      },
    )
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
    const registrationId = document.cookie
      .split("; ")
      .find((c) => c.startsWith("nq_trial_event="))
      ?.split("=")[1]
    if (
      path === "/registro" &&
      query.get("solicitud") === "lista" &&
      registrationId &&
      /^[a-f0-9-]{36}$/.test(registrationId)
    ) {
      document.cookie = "nq_trial_event=; Path=/registro; Max-Age=0; SameSite=Lax"
      track("CompleteRegistration", undefined, registrationId)
    }
  }, [path, query])

  return (
    <Script src="https://connect.facebook.net/en_US/fbevents.js" strategy="afterInteractive" />
  )
}

// Solo se incluye desde SiteHeader. Nunca medir rutas con tokens de huéspedes.
export function MarketingPixel() {
  const path = usePathname()
  if (!marketingPaths.has(path)) return null
  return (
    <Suspense fallback={null}>
      <MetaPixel />
    </Suspense>
  )
}
