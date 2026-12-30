"use client"
import { useState } from "react"
import { track } from "@/lib/meta-pixel"
import { amenities, kinds } from "@/lib/offers"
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
      const files = form
        .getAll("photo")
        .filter((f): f is File => f instanceof File && f.size > 0)
      if (files.length > 4) {
        setError("Elegí hasta 4 fotos.")
        setBusy(false)
        return
      }
      form.delete("photo")
      for (const file of files) form.append("photo", await compress(file), "foto.jpg")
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
      <h2 className="text-lg font-bold">1 · Tu alojamiento</h2>
      <label>
        Nombre
        <input className={input} name="name" required maxLength={100} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label>
          Localidad
          <input
            className={input}
            name="locality"
            required
            maxLength={60}
            placeholder="Mina Clavero"
          />
        </label>
        <label>
          Provincia
          <input
            className={input}
            name="province"
            required
            maxLength={38}
            placeholder="Córdoba"
          />
        </label>
      </div>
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
        Fotos (de 1 a 4)
        <input
          className="mt-1 block w-full"
          name="photo"
          type="file"
          accept="image/*"
          multiple
          required
        />
      </label>
      <h2 className="text-lg font-bold">2 · ¿Qué días tenés libres?</h2>
      <Dates />
      <label>
        Mínimo de noches (opcional)
        <input className={input} name="minNights" type="number" min={1} max={60} />
      </label>
      <h2 className="text-lg font-bold">3 · Tocá lo que tenés</h2>
      {[
        { name: "kind", type: "radio", options: kinds },
        { name: "amenity", type: "checkbox", options: amenities },
      ].map((group) => (
        <div key={group.name} className="flex flex-wrap gap-2">
          {group.options.map((option) => (
            <label
              key={option}
              className="cursor-pointer rounded-full border border-neutral-300 bg-white px-4 py-2.5 has-checked:border-[#0B2A33] has-checked:bg-[#22D3EE] has-checked:font-bold has-focus-visible:outline-2"
            >
              <input className="sr-only" type={group.type} name={group.name} value={option} />
              {option}
            </label>
          ))}
        </div>
      ))}
      <h2 className="text-lg font-bold">4 · Generá confianza (opcional)</h2>
      <div className="grid grid-cols-2 gap-3">
        <label>
          Hora de entrada
          <input className={input} name="checkin" type="time" />
        </label>
        <label>
          Hora de salida
          <input className={input} name="checkout" type="time" />
        </label>
      </div>
      <label>
        Seña para reservar
        <input className={input} name="deposit" maxLength={60} placeholder="30%" />
      </label>
      <label>
        Cancelación
        <input
          className={input}
          name="cancel"
          maxLength={160}
          placeholder="Se devuelve hasta 7 días antes"
        />
      </label>
      <label>
        Contá tu lugar en pocas líneas
        <textarea
          className="mt-1 w-full rounded-xl border border-neutral-300 bg-white p-3"
          name="about"
          rows={3}
          maxLength={500}
        />
      </label>
      <label>
        Enlace de Google Maps
        <input className={input} name="maps" maxLength={300} placeholder="https://…" />
      </label>
      <label>
        Instagram
        <input
          className={input}
          name="instagram"
          maxLength={200}
          placeholder="@tualojamiento"
        />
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
        className="h-14 rounded-xl bg-[#22D3EE] text-lg font-bold text-[#0B2A33] disabled:opacity-60"
      >
        {busy ? "Enviando…" : "Publicar gratis"}
      </button>
    </form>
  )
}
