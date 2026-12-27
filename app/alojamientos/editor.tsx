"use client"
import { Wizard, Choices, Place, Amount, fieldStyle } from "@/components/intake"
import { descriptionFor } from "@/lib/intake"
import Link from "next/link"
import { useEffect, useState } from "react"
import { listingInput, type Notice, type Profile } from "@/lib/free-listings"
import { services } from "@/lib/directory"
import { manage, submitNotice } from "./actions"
import { Details, button } from "./details"

async function compress(file: File) {
  if (!["image/jpeg", "image/webp", "image/png"].includes(file.type) || file.size > 12000000)
    throw Error()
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
// En /publicar el formulario está al final de la página; en "gestionar", arriba.
function toStart() {
  const section = document.getElementById("cargar")
  if (section) section.scrollIntoView()
  else window.scrollTo(0, 0)
}
export default function Editor({ privateLink = false }: { privateLink?: boolean }) {
  const [generated, generate] = useState("")
  const [custom, editDescription] = useState<string>()
  const [draft, setDraft] = useState<Profile>()
  const [record, setRecord] = useState<Notice>(),
    [key, setKey] = useState(""),
    [busy, setBusy] = useState(privateLink),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false)
  const [preview, setPreview] = useState<{ profile: Profile; data: FormData }>()
  useEffect(() => {
    if (!privateLink) return
    const token = location.hash.slice(1)
    manage(token)
      .then((row) => {
        if (row && !("slug" in row)) {
          setDraft(row.profile)
          return
        }
        if (row) {
          setRecord(row)
          setKey(token)
        } else setError("Este enlace no es válido.")
      })
      .catch(() => setError("No pudimos abrir el aviso."))
      .finally(() => setBusy(false))
  }, [privateLink])
  useEffect(
    () => () => {
      preview?.profile.photos
        .filter((url) => url.startsWith("blob:"))
        .forEach((url) => URL.revokeObjectURL(url))
    },
    [preview],
  )
  const p = record?.profile
  async function prepare(form: HTMLFormElement) {
    setError("")
    setBusy(true)
    const data = new FormData(form)
    try {
      const { profile } = listingInput(data)
      const retained = p?.photos.filter((_, i) => data.has("keep" + i)) ?? []
      const files = Array.from(
        form.querySelector<HTMLInputElement>('[type="file"]')?.files ?? [],
      )
      if (files.length + retained.length > 10) throw Error("Elegí hasta 10 fotos.")
      const blobs: Blob[] = []
      for (const file of files) {
        try {
          blobs.push(await compress(file))
        } catch {
          throw Error("No pudimos comprimir una foto. Usá JPG, PNG o WebP de hasta 12 MB.")
        }
      }
      blobs.forEach((b) => data.append("photo", b, "foto.jpg"))
      setPreview({
        profile: {
          ...profile,
          photos: [...retained, ...blobs.map((b) => URL.createObjectURL(b))],
        },
        data,
      })
      toStart()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Revisá los datos.")
    } finally {
      setBusy(false)
    }
  }
  async function save(remove = false) {
    setBusy(true)
    setError("")
    try {
      if (remove) {
        const row = await manage(key, true)
        if (!row || !("slug" in row)) throw Error()
        setRecord(row)
      } else if (preview) {
        const result = await submitNotice(preview.data, key)
        if (!result.record) return setError(result.error)
        setKey(result.token)
        setRecord(result.record)
        setSaved(true)
        setPreview(undefined)
      }
      toStart()
    } catch {
      setError("No pudimos guardar. Probá de nuevo.")
    } finally {
      setBusy(false)
    }
  }
  if (draft)
    return (
      <>
        <p className="mb-4 font-semibold">
          Vista previa privada. Para enviar el aviso a revisión, respondé PUBLICAR por
          WhatsApp.
        </p>
        <Details p={draft} />
      </>
    )
  if (privateLink && !record) return <p role="status">{error || "Buscando tu aviso…"}</p>
  if (record?.status === "baja") return <p>Tu aviso está dado de baja.</p>
  if (saved)
    return (
      <div className="grid gap-4 rounded-2xl bg-cyan-50 p-6">
        <h2 className="text-xl font-bold">Aviso pendiente de revisión</h2>
        {privateLink && (
          <button className={button} onClick={() => setSaved(false)}>
            Volver a mi aviso
          </button>
        )}
        <p>Guardá este enlace privado. Quien lo tenga puede editar o dar de baja el aviso.</p>
        <a
          onClick={() => {
            if (privateLink) setSaved(false)
          }}
          className="break-all underline"
          href={"/alojamientos/gestionar#" + key}
        >
          {location.origin}/alojamientos/gestionar#{key}
        </a>
      </div>
    )
  const input = fieldStyle
  function field(
    name:
      | "name"
      | "locality"
      | "province"
      | "capacity"
      | "price"
      | "arrival"
      | "departure"
      | "whatsapp"
      | "email",
    label: string,
    type = "text",
  ) {
    const value =
      name === "email"
        ? record?.email
        : name === "price"
          ? p?.price
            ? Number(p.price) / 100
            : ""
          : (p?.[name] ?? (name === "arrival" ? "14:00" : name === "departure" ? "10:00" : ""))
    return (
      <label>
        {label}
        <input
          className={input}
          name={name}
          type={type}
          required={name !== "price"}
          maxLength={100}
          step={name === "price" ? 0.01 : undefined}
          min={name === "capacity" ? 1 : name === "price" ? 0.01 : undefined}
          max={name === "capacity" ? 100 : undefined}
          defaultValue={value}
        />
      </label>
    )
  }
  return (
    <>
      {record && (
        <aside className="mb-5 grid gap-2 rounded-2xl bg-cyan-50 p-5">
          <p>Estado · {record.status}</p>
          <strong>
            {record.clicks === 1
              ? "Te consultó 1 persona este mes"
              : `Te consultaron ${record.clicks} personas este mes`}
          </strong>
          <small>Estimación por navegador.</small>
          <Link className={button} href="/registro">
            Probá el sistema de reservas simple 15 días gratis
          </Link>
          <button
            disabled={busy}
            className="underline"
            onClick={() => {
              if (confirm("¿Querés dar de baja este aviso?")) void save(true)
            }}
          >
            Dar de baja
          </button>
        </aside>
      )}
      <Wizard
        edit={!!p}
        hidden={!!preview}
        busy={busy}
        finish="Ver vista previa"
        onFinish={prepare}
        onNext={(step, data) => {
          setError("")
          if (step === 7) generate(descriptionFor(data))
        }}
        steps={[
          ["¿Qué tipo de alojamiento tenés?", p ? null : <Choices name="kind" />],
          [
            "¿Dónde está?",
            <>
              {p ? (
                <>
                  {field("locality", "Localidad")}
                  {field("province", "Provincia")}
                </>
              ) : (
                <Place />
              )}
              <label>
                Google Maps (opcional)
                <input
                  className={input}
                  name="map"
                  type="url"
                  maxLength={2048}
                  placeholder="Pegá el enlace del mapa"
                  defaultValue={
                    p?.map ||
                    (p?.lat ? "https://maps.google.com/?q=" + p.lat + "," + p.lng : "")
                  }
                />
              </label>
              <button
                type="button"
                className="underline"
                onClick={(e) => {
                  const field = e.currentTarget.form?.elements.namedItem("map")
                  const failed = () =>
                    setError(
                      "No pudimos acceder a tu ubicación. Pegá el enlace de Google Maps.",
                    )
                  if (!navigator.geolocation) return failed()
                  navigator.geolocation.getCurrentPosition(
                    ({ coords }) => {
                      if (field instanceof HTMLInputElement)
                        field.value =
                          "https://maps.google.com/?q=" +
                          coords.latitude.toFixed(6) +
                          "," +
                          coords.longitude.toFixed(6)
                      setError("")
                    },
                    failed,
                    { timeout: 10000 },
                  )
                }}
              >
                Usar mi ubicación
              </button>
            </>,
          ],
          [
            "¿Para cuántas personas es?",
            p ? (
              field("capacity", "Capacidad máxima", "number")
            ) : (
              <Amount
                name="capacity"
                label="Capacidad máxima"
                values={[2, 3, 4, 5, 6, 8, 10, 12]}
                max={100}
              />
            ),
          ],
          [
            "¿Qué incluye?",
            <>
              {Object.entries(services).map(([k, label]) => (
                <label
                  className="flex min-h-12 items-center gap-3 rounded-xl border p-3 has-checked:bg-cyan-50"
                  key={k}
                >
                  <input
                    type="checkbox"
                    name={k}
                    defaultChecked={p?.amenities.some((v) => v === k)}
                  />{" "}
                  {label}
                </label>
              ))}
              <label className="flex min-h-12 items-center gap-3 rounded-xl border p-3 has-checked:bg-cyan-50">
                <input type="checkbox" name="pets" defaultChecked={p?.pets} /> Acepto mascotas
              </label>
            </>,
          ],
          [
            "¿Cuáles son los horarios?",
            <div key="hours" className="grid grid-cols-2 gap-3">
              {field("arrival", "Entrada", "time")}
              {field("departure", "Salida", "time")}
            </div>,
          ],
          [
            "¿Desde qué precio por noche?",
            p ? (
              field("price", "Desde $ por noche (opcional)", "number")
            ) : (
              <Amount
                name="price"
                label="Desde $ por noche (opcional)"
                optional
                min={0.01}
                max={999999999.99}
                values={[50000, 80000, 100000, 150000]}
              />
            ),
          ],
          [
            "¿Querés sumar fotos?",
            <>
              {p?.photos.map((url, i) => (
                <label key={url}>
                  <input name={"keep" + i} type="checkbox" defaultChecked /> Conservar{" "}
                  <a className="underline" href={url} target="_blank" rel="noreferrer">
                    foto {i + 1}
                  </a>
                </label>
              ))}
              <label className="min-w-0">
                Hasta 10 fotos propias (opcional)
                <input
                  className={input}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                />
              </label>
            </>,
          ],
          [
            "¿Cómo se llama y cómo te contactamos?",
            <>
              {field("name", "Nombre del alojamiento")}
              {field("whatsapp", "WhatsApp con código de país", "tel")}
              {field("email", "Email privado", "email")}
              <label>
                Descripción
                <textarea
                  name="description"
                  className={input}
                  rows={4}
                  required
                  maxLength={1200}
                  value={custom ?? p?.description ?? generated}
                  onChange={(e) => editDescription(e.target.value)}
                />
              </label>
              {!p && custom !== undefined && (
                <button
                  type="button"
                  className="underline"
                  onClick={() => editDescription(undefined)}
                >
                  Usar descripción generada
                </button>
              )}
              <label>
                <input type="checkbox" name="contact" required /> Autorizo publicar mi aviso,
                ubicación y WhatsApp. Las fotos tendrán enlaces públicos. Leí la{" "}
                <a className="underline" href="/privacidad" target="_blank">
                  política de privacidad
                </a>
                .
              </label>
              <label>
                <input type="checkbox" name="news" defaultChecked={!!record?.news_at} /> Quiero
                recibir novedades (opcional).
              </label>
            </>,
          ],
        ]}
      />
      {preview && (
        <div className="grid gap-5">
          <strong>Vista previa</strong>
          <Details p={preview.profile} />
          <p>WhatsApp +{preview.profile.whatsapp}</p>
          <button disabled={busy} className={button} onClick={() => save()}>
            Enviar a revisión
          </button>
          <button
            disabled={busy}
            onClick={() => {
              setPreview(undefined)
              setError("")
            }}
          >
            Corregir datos
          </button>
        </div>
      )}
      {busy && <p role="status">Procesando…</p>}
      {error && (
        <p role="alert" className="mt-4 text-red-800">
          {error}
        </p>
      )}
    </>
  )
}
