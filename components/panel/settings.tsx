import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Plus, Pencil, Trash2, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useSource } from "./source"
import {
  sections,
  initial,
  parseSettings,
  condition,
  roles,
  type Row,
  type SettingsData,
} from "@/lib/settings"
import { download } from "@/lib/reports"

const blank: Row = { id: "" }
function Fields({ section, row, data }: { section: string; row: Row; data: SettingsData }) {
  const [kind, setKind] = useState(String(row.kind ?? "long_stay"))
  const [reset, setReset] = useState(false)
  const types = Object.fromEntries(data.unit_types.map((t) => [t.id, String(t.name)]))
  const extras = Object.fromEntries(
    data.extras.filter((t) => t.kind === "slot").map((t) => [t.id, String(t.name)]),
  )
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {sections[section][1].map(([key, label, spec = "text", fallback, options]) => {
        const input = spec.replace("!", "")
        const required = spec.endsWith("!") && !(reset && key === "price")
        if (
          section === "promotions" &&
          Object.values(condition).includes(key) &&
          condition[kind] !== key
        )
          return null
        if (row.id && key === "batch") return null
        const value = initial(row, key, input, fallback)
        const choices =
          input === "type" || input === "types"
            ? types
            : input === "extra"
              ? extras
              : input === "days"
                ? {
                    "1": "Lun",
                    "2": "Mar",
                    "3": "Mié",
                    "4": "Jue",
                    "5": "Vie",
                    "6": "Sáb",
                    "7": "Dom",
                  }
                : options
        const props = { name: key, required, defaultValue: value }
        if (input === "check")
          return (
            <label className="flex items-center gap-2 text-sm" key={key}>
              <input
                name={key}
                type="checkbox"
                defaultChecked={value === "true"}
                onChange={(e) => {
                  if (key === "reset") setReset(e.target.checked)
                }}
              />
              {label}
            </label>
          )
        if (input === "days" || input === "types")
          return (
            <fieldset key={key} className="col-span-full flex flex-wrap gap-3 text-sm">
              <legend className="mb-2 font-medium">{label}</legend>
              {Object.entries(choices ?? {}).map(([id, title]) => (
                <label className="flex items-center gap-2" key={id}>
                  <input
                    type="checkbox"
                    name={key}
                    defaultChecked={value.split("\n").includes(id)}
                    value={id}
                  />
                  {title}
                </label>
              ))}
            </fieldset>
          )
        const numeric = ["money", "number", "percent", "positive"].includes(input)
        return (
          <label key={key} className={["area", "list"].includes(input) ? "col-span-full" : ""}>
            {label}
            {choices ? (
              <select
                {...props}
                onChange={(e) => {
                  if (key === "kind") setKind(e.target.value)
                }}
              >
                {!required && <option value="">Todos los tipos</option>}
                {Object.entries(choices).map(([id, title]) => (
                  <option value={id} key={id}>
                    {title}
                  </option>
                ))}
              </select>
            ) : ["area", "list"].includes(input) ? (
              <textarea {...props} rows={3} />
            ) : (
              <input
                {...props}
                type={numeric ? "number" : input}
                min={input === "positive" ? 1 : numeric ? 0 : undefined}
                max={input === "percent" ? 100 : key === "batch" ? 200 : undefined}
                step={["money", "percent"].includes(input) ? 0.01 : undefined}
              />
            )}
          </label>
        )
      })}
    </div>
  )
}

export function Settings({ p, refresh }: { p: string; refresh: () => void }) {
  const { loadSettings, saveSetting, uploadPhoto } = useSource()
  const [data, set] = useState<SettingsData>()
  const [tab, change] = useState("properties")
  const [edit, select] = useState<Row>()
  const [message, notify] = useState("")
  const [revision, bump] = useState(0)
  const [busy, lock] = useState(false)
  const router = useRouter()
  useEffect(() => {
    let ok = true
    loadSettings(p)
      .then((v) => {
        if (ok) set(v)
      })
      .catch(() => notify("No pudimos leer los ajustes."))
    return () => {
      ok = false
    }
  }, [p, loadSettings])
  if (!data) return <p>{message || "Cargando ajustes…"}</p>
  const property = data.properties[0]
  const single = ["properties", "integration", "payment"].includes(tab)
  const section = edit?.member ? "members" : tab
  const row = single ? property : (edit ?? blank)
  const [title, , hint] = sections[section]
  const list =
    tab === "team_invites"
      ? [
          ...(data.members ?? []).map((m): Row => ({ ...m, member: true })),
          ...data.team_invites,
        ]
      : (data[tab] ?? [])
  const editing = single || edit || tab === "rates"
  const url = location.origin + "/" + property.slug
  async function save(form: FormData | null, target: Row) {
    if (!form && !confirm("¿Querés eliminar este registro?")) return
    lock(true)
    notify("")
    try {
      const fields = form ? parseSettings(section, form) : {}
      if (form && ["properties", "unit_types", "integration"].includes(section)) {
        const key =
          section === "integration"
            ? "logo_url"
            : section === "properties"
              ? "gallery"
              : "photos"
        for (const file of form.getAll("files")) {
          if (!(file instanceof File) || !file.size) continue
          const url = await uploadPhoto(p, file)
          if (!url) throw Error("No pudimos subir la foto. Usá JPG, PNG o WebP de hasta 5 MB.")
          if (key === "logo_url") fields[key] = url
          else (fields[key] as string[]).push(url)
        }
      }
      const error = await saveSetting(
        p,
        target.member ? "members" : tab,
        target.id || null,
        fields,
        !form,
      )
      if (error) {
        notify(error)
        if (tab === "team_invites") set(await loadSettings(p))
        return
      }
      set(await loadSettings(p))
      select(undefined)
      bump((v) => v + 1)
      notify(
        form
          ? tab === "team_invites" && !target.member
            ? "Invitación enviada."
            : "Cambios guardados."
          : "Registro eliminado.",
      )
      refresh()
      if (tab === "properties") router.refresh()
    } catch (e) {
      notify(
        e instanceof Error && e.name === "Error" && !e.message.includes("Server Components")
          ? e.message
          : "Revisá los datos o la conexión.",
      )
    } finally {
      lock(false)
    }
  }
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {Object.entries(sections)
          .filter(([k]) => k !== "members")
          .map(([k, [label]]) => (
            <button
              disabled={busy}
              key={k}
              className="control"
              aria-pressed={k === tab}
              onClick={() => {
                select(undefined)
                change(k)
                notify("")
              }}
            >
              {label}
            </button>
          ))}
      </div>
      <section className="sheet space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2>{title}</h2>
          {single ? (
            <a
              className="flex items-center gap-1 text-sm text-primary"
              href={url}
              target="_blank"
              rel="noreferrer"
            >
              Ver página pública <ExternalLink size={16} />
            </a>
          ) : (
            !editing && (
              <Button
                disabled={busy}
                onClick={() => {
                  select(blank)
                  notify("")
                }}
              >
                <Plus />
                {tab === "team_invites" ? "Invitar" : "Agregar"}
              </Button>
            )
          )}
        </div>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
        {message && (
          <p role="status" className="rounded-lg bg-secondary p-3 text-sm">
            {message}
          </p>
        )}
        {editing ? (
          <form
            key={section + row.id + revision}
            onSubmit={(e) => {
              e.preventDefault()
              void save(new FormData(e.currentTarget), row)
            }}
          >
            <fieldset disabled={busy} className="min-w-0 space-y-6">
              {row.member ? <p>{String(row.email)}</p> : null}
              <Fields section={section} row={row} data={data} />
              {["properties", "unit_types", "integration"].includes(section) && (
                <label>
                  {section === "integration" ? "Subir logo" : "Agregar fotos"} · JPG, PNG o
                  WebP de hasta 5 MB
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    name="files"
                    multiple={section !== "integration"}
                  />
                </label>
              )}
              {tab === "integration" && (
                <label>
                  Insertá el buscador en tu web
                  <textarea
                    readOnly
                    value={
                      '<iframe title="Reservas" src="' +
                      url +
                      '" width="100%" height="780"></iframe>'
                    }
                  />
                </label>
              )}
              <div className="flex flex-wrap gap-2">
                <Button type="submit">
                  {busy
                    ? "Guardando…"
                    : tab === "team_invites" && !row.member
                      ? "Enviar invitación"
                      : tab === "rates"
                        ? "Aplicar al rango"
                        : "Guardar cambios"}
                </Button>
                {edit && (
                  <button
                    type="button"
                    className="control"
                    onClick={() => {
                      select(undefined)
                      notify("")
                    }}
                  >
                    Volver
                  </button>
                )}
              </div>
            </fieldset>
          </form>
        ) : (
          <>
            {tab === "coupons" && list.length > 0 && (
              <button
                className="control"
                onClick={() =>
                  download("cupones", [
                    ["Código", "Usos"],
                    ...list.map((i) => [String(i.code), String(i.uses)]),
                  ])
                }
              >
                Exportar códigos
              </button>
            )}
            {!list.length && <p className="text-sm">Todavía no hay registros.</p>}
            {list.map((i) => (
              <div
                key={i.id}
                className="flex flex-wrap items-center gap-2 border-t pt-4 text-sm"
              >
                <div className="min-w-0 flex-1 break-words">
                  <strong>
                    {String(
                      i.name ??
                        i.code ??
                        i.event ??
                        i.email ??
                        data.extras.find((x) => x.id === i.extra_id)?.name ??
                        "Turno",
                    )}
                  </strong>
                  <p className="text-muted-foreground">
                    {[
                      data.unit_types.find((t) => t.id === i.unit_type_id)?.name,
                      i.starts_on,
                      i.ends_on,
                      i.day,
                      i.channel,
                      i.starts_at && initial(i, "starts_at", "datetime-local"),
                      i.role && roles[i.role as keyof typeof roles],
                      i.expires_at &&
                        "Invitación pendiente hasta " + String(i.expires_at).slice(0, 10),
                      i.self && "Tu cuenta",
                      i.code && String(i.uses) + " usos",
                      i.active === false && "Inactiva",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                {!i.self && (
                  <>
                    {!i.expires_at && (
                      <button
                        className="control"
                        disabled={busy}
                        onClick={() => {
                          select(i)
                          notify("")
                        }}
                      >
                        <Pencil size={15} />
                        Editar
                      </button>
                    )}
                    <button
                      className="control"
                      disabled={busy}
                      aria-label={
                        "Eliminar " + String(i.name ?? i.email ?? i.code ?? i.event ?? "turno")
                      }
                      onClick={() => save(null, i)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </>
                )}
              </div>
            ))}
          </>
        )}
      </section>
    </div>
  )
}
