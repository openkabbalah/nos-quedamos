"use client"
import { useState } from "react"
import { track } from "@/lib/meta-pixel"
import { publish } from "../actions"
import { Dates, input } from "../dates"

// La foto se achica en el teléfono antes de subirla.
async function compress(file: File) {
  const image = await createImageBitmap(file)
  const canvas = document.createElement("canvas")
  const scale = Math.min(1, 1440 / Math.max(image.width, image.height))
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  for (const quality of [0.82, 0.65, 0.45]) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    )
    if (blob && blob.size <= 500000) return blob
  }
  throw Error()
}

export function Form() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [link, setLink] = useState("")
  async function send(form: FormData) {
    setBusy(true)
    setError("")
    try {
      const file = form.get("photo")
      if (file instanceof File && file.size)
        form.set("photo", await compress(file), "foto.jpg")
      const result = await publish(form)
      if (result.token) {
        setLink(location.origin + "/ofertas/mis#" + result.token)
        window.scrollTo(0, 0)
        track("Lead", { content_name: "Fechas Libres publicada" })
      } else setError(result.error ?? "")
    } catch {
      setError("No se pudo enviar. Revisá la foto y la conexión.")
    }
    setBusy(false)
  }
  if (link)
    return (
      <section role="status" className="grid gap-4 text-center">
        <h2 className="text-2xl font-bold">¡Listo! Tu oferta ya está publicada</h2>
        <p>Ya se ve en nosquedamos.com.ar/ofertas.</p>
        <p>
          Guardá tu enlace privado. Con él agregás fechas o avisás que ya las reservaste, sin
          usuario ni contraseña.
        </p>
        <a className="break-all underline" href={link}>
          {link}
        </a>
        <a
          data-meta-skip
          className="flex h-12 items-center justify-center rounded-xl bg-neutral-900 font-bold text-white"
          href={
            "https://wa.me/?text=" + encodeURIComponent("Mi enlace de Fechas Libres: " + link)
          }
          target="_blank"
          rel="noopener noreferrer"
        >
          Guardarlo en mi WhatsApp
        </a>
      </section>
    )
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        void send(new FormData(e.currentTarget))
      }}
    >
      <label>
        Nombre del alojamiento
        <input className={input} name="name" required maxLength={100} />
      </label>
      <label>
        Localidad y provincia
        <input
          className={input}
          name="locality"
          required
          maxLength={100}
          placeholder="Mina Clavero, Córdoba"
        />
      </label>
      <Dates />
      <label>
        Tu WhatsApp
        <input
          className={input}
          name="whatsapp"
          type="tel"
          required
          maxLength={25}
          placeholder="351 555 1234"
        />
      </label>
      <label>
        ¿Para cuántas personas? (opcional)
        <input className={input} name="guests" type="number" min={1} max={100} />
      </label>
      <label>
        Condiciones (opcional)
        <input className={input} name="terms" maxLength={200} placeholder="Mínimo 2 noches" />
      </label>
      <label>
        Una foto (opcional, ayuda mucho)
        <input className="mt-1 block w-full" name="photo" type="file" accept="image/*" />
      </label>
      <label className="flex items-start gap-2 text-sm">
        <input className="mt-1" type="checkbox" name="consent" required />
        Autorizo a mostrar mi oferta y mi WhatsApp, y confirmo que los precios y las fechas son
        reales.
      </label>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <button
        disabled={busy}
        className="h-14 rounded-xl bg-neutral-900 text-lg font-bold text-white disabled:opacity-60"
      >
        {busy ? "Enviando…" : "Publicar gratis"}
      </button>
    </form>
  )
}
