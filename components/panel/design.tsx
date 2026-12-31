"use client"
import { guestTheme } from "@/lib/guest-theme"
import Image from "next/image"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { validColor, validLogoURL, logoLimit, logoTypes } from "@/lib/design"
import type { Row } from "@/lib/settings"
import { useSource } from "./source"
import { WithHelp } from "./help"

export function Design({ p }: { p: string }) {
  const { loadSettings } = useSource()
  const [row, setRow] = useState<Row>()
  const [failed, fail] = useState(false)
  useEffect(() => {
    let current = true
    loadSettings(p)
      .then((data) => {
        if (current) setRow(data.properties[0])
      })
      .catch(() => {
        if (current) fail(true)
      })
    return () => {
      current = false
    }
  }, [p, loadSettings])
  if (!row) return <p>{failed ? "No pudimos cargar tu diseño." : "Cargando diseño…"}</p>
  return <BrandForm p={p} row={row} />
}

function BrandForm({ p, row }: { p: string; row: Row }) {
  const { uploadPhoto, saveSetting, demo } = useSource()
  const [color, setColor] = useState(String(row.brand_color || "#111111"))
  const [background, setBackground] = useState(String(row.background_color || "#ffffff"))
  const [url, setUrl] = useState(String(row.logo_url || ""))
  const [file, select] = useState<File>()
  const [preview, show] = useState("")
  const [busy, lock] = useState(false)
  const [message, notify] = useState("")
  function setFile(next?: File) {
    select(next)
    show(next ? URL.createObjectURL(next) : "")
  }
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )
  const logo = file ? preview : validLogoURL(url) ? url : ""
  const paint = validColor(color) ? color : "#111111"
  async function save() {
    if (!validColor(color) || !validLogoURL(url)) return
    lock(true)
    notify("")
    try {
      const next = file && !demo ? await uploadPhoto(p, file, true) : url
      if (next === null)
        return notify("No pudimos subir el logo. Revisá el archivo y tus permisos.")
      const error = await saveSetting(p, "design", p, {
        logo_url: next || null,
        brand_color: color,
        background_color: background,
      })
      if (!error) {
        setUrl(next)
        setFile(undefined)
      }
      notify(error || "Guardamos tu diseño.")
    } catch {
      notify("No pudimos guardar tu diseño. Volvé a intentar.")
    } finally {
      lock(false)
    }
  }
  return (
    <form
      className="sheet"
      onSubmit={(e) => {
        e.preventDefault()
        void save()
      }}
    >
      <fieldset disabled={busy} className="grid min-w-0 gap-5 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <h2>Identidad de tu alojamiento</h2>
          <WithHelp topic="design.color">
            <label className="block">
              Color de marca
              <span className="mt-1 flex gap-2">
                <input
                  aria-label="Elegí un color"
                  type="color"
                  className="h-11 !w-14 shrink-0"
                  value={paint}
                  onChange={(e) => setColor(e.target.value)}
                />
                <input
                  aria-label="Color hexadecimal"
                  className="min-w-0 flex-1"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  aria-invalid={!validColor(color)}
                />
              </span>
            </label>
          </WithHelp>
          {!validColor(color) && (
            <p role="alert">Usá seis dígitos hexadecimales, por ejemplo #111111.</p>
          )}
          <WithHelp topic="design.background">
            <label className="block">
              <span className="flex items-center gap-3">
                Fondo del sitio
                <input
                  type="color"
                  className="h-11 w-14"
                  value={background}
                  onChange={(e) => setBackground(e.target.value)}
                />
              </span>
            </label>
          </WithHelp>
          <WithHelp topic="design.logo">
            <label className="block">
              Logo · PNG, JPG, WebP o SVG de hasta 1 MB
              <input
                className="block w-full text-sm"
                type="file"
                accept={logoTypes.join(",")}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ""
                  if (!f) return
                  if (!logoTypes.includes(f.type) || !f.size || f.size > logoLimit)
                    return notify("Elegí un PNG, JPG, WebP o SVG de hasta 1 MB.")
                  notify("")
                  setFile(f)
                  setUrl("")
                }}
              />
            </label>
          </WithHelp>
          {file && <p className="break-all text-sm">{file.name}</p>}
          {(file || url) && (
            <button
              type="button"
              className="control"
              onClick={() => {
                setFile(undefined)
                setUrl("")
                notify("")
              }}
            >
              Quitar logo
            </button>
          )}
          <details>
            <summary className="cursor-pointer text-sm">Opción avanzada</summary>
            <label>
              URL del logo
              <input
                className="block w-full"
                type="url"
                value={url}
                onChange={(e) => {
                  setFile(undefined)
                  setUrl(e.target.value.trim())
                }}
              />
            </label>
            {!validLogoURL(url) && <p role="alert">Ingresá un enlace HTTP o HTTPS.</p>}
          </details>
          <Button disabled={!validColor(color) || !validLogoURL(url)} type="submit">
            {busy ? "Guardando…" : "Guardar diseño"}
          </Button>
          {message && <p role="status">{message}</p>}
        </div>
        <div
          style={{ ...guestTheme({ background, color: paint }), background: "var(--stay-bg)" }}
          className="min-w-0 self-start rounded-xl border bg-white p-5"
        >
          <p className="mb-4 text-xs text-muted-foreground">Vista previa</p>
          {logo && (
            <Image
              unoptimized
              src={logo}
              width={88}
              height={64}
              alt="Logo de tu alojamiento"
              className="mb-3 h-16 w-auto max-w-full object-contain"
            />
          )}
          <h3 className="mb-5 break-words text-xl font-bold" style={{ color: "var(--ink)" }}>
            {String(row.name)}
          </h3>
          <span
            className="inline-block rounded-lg px-4 py-3 font-semibold text-white"
            style={{ backgroundColor: paint, color: "var(--primary-foreground)" }}
          >
            Consultar disponibilidad
          </span>
        </div>
      </fieldset>
    </form>
  )
}
