import { useLocalSearchParams } from "expo-router"
import * as ImagePicker from "expo-image-picker"
import { useState } from "react"
import { Image, Pressable, View } from "react-native"
import {
  initial,
  parseSettings,
  roles,
  sections,
  type Field as Spec,
  type Row as Item,
  type SettingsData,
} from "@lib/settings"
import { localDate } from "@lib/dates"
import { coordinates } from "@lib/property-media"
import { useSession } from "@/core/session"
import { color } from "@/core/theme"
import { useLoad } from "@/core/useLoad"
import {
  Body,
  Button,
  Card,
  Chip,
  Choice,
  confirm,
  Empty,
  Field,
  Icon,
  Loading,
  Problem,
  Row,
  Screen,
  Strong,
} from "@/core/ui"
import { DateField } from "@/core/DateField"

// Un solo formulario sirve para todos los ajustes: los campos y las validaciones son
// los mismos que usa la web (lib/settings.ts).
const single = ["properties", "photos", "location", "integration", "payment"]
const weekdays: [string, string][] = [
  ["1", "Lu"],
  ["2", "Ma"],
  ["3", "Mi"],
  ["4", "Ju"],
  ["5", "Vi"],
  ["6", "Sá"],
  ["7", "Do"],
]
type Values = Record<string, string | string[]>

export default function Seccion() {
  const { section } = useLocalSearchParams<{ section: string }>()
  const { api, property } = useSession()
  const load = useLoad(() => api.settings(property.id), "ajustes:" + section)
  const [edit, setEdit] = useState<Item | null>(null)
  const data = load.data
  if (!sections[section]) return null
  const [title, , hint] = sections[section]
  const only = single.includes(section) || section === "rates"
  const list = data
    ? section === "team_invites"
      ? [
          ...(data.members ?? []).map((m): Item => ({ ...m, member: true })),
          ...(data.team_invites ?? []),
        ]
      : (data[section] ?? [])
    : []
  const row: Item | null = single.includes(section)
    ? (data?.properties[0] ?? null)
    : section === "rates"
      ? { id: "" }
      : edit

  return (
    <Screen refresh={() => void load.reload()} refreshing={load.busy && !!data}>
      <Strong>{title}</Strong>
      {!!hint && <Body muted>{hint}</Body>}
      <Problem text={load.error} retry={() => void load.reload()} />
      {!data && !load.error && <Loading />}
      {data && !only && !edit && (
        <>
          {section === "team_invites" ? (
            <Body muted>Para invitar a alguien usá el panel web, así le llega el correo.</Body>
          ) : (
            <Button label="Agregar" icon="add" onPress={() => setEdit({ id: "" })} />
          )}
          {!list.length && <Empty text="Todavía no hay nada cargado." />}
          {list.map((item) => (
            <Card key={item.id} onPress={() => setEdit(item)}>
              <Strong>
                {String(
                  item.name ??
                    item.code ??
                    item.event ??
                    item.email ??
                    item.starts_at ??
                    "Registro",
                )}
              </Strong>
              {!!item.role && <Body muted>{roles[item.role as keyof typeof roles]}</Body>}
              {!!item.starts_on && (
                <Body muted>
                  {String(item.starts_on)} → {String(item.ends_on)}
                </Body>
              )}
              {!!item.day && <Body muted>{String(item.day)}</Body>}
            </Card>
          ))}
        </>
      )}
      {data && row && (
        <Form
          key={section + row.id}
          section={row.member ? "members" : section}
          data={data}
          row={row}
          done={() => setEdit(null)}
        />
      )}
    </Screen>
  )
}

function start(section: string, row: Item, data: SettingsData): Values {
  const values: Values = {}
  for (const [key, , spec = "text", fallback] of sections[section][1]) {
    const kind = spec.replace("!", "")
    let v = initial(row, key, kind, fallback ?? "")
    if (kind === "date" && !v && spec.endsWith("!")) v = localDate(new Date())
    if (kind === "type" && !v) v = data.unit_types?.[0]?.id ?? ""
    if (kind === "extra!" || (kind === "extra" && !v)) v = v || (data.extras?.[0]?.id ?? "")
    if (kind === "days" || kind === "types") {
      const raw = (row[key] ?? (row.conditions as Item | undefined)?.[key]) as
        unknown[] | undefined
      values[key] = (raw ?? []).map(String)
    } else values[key] = v
  }
  return values
}

function Form({
  section,
  data,
  row,
  done,
}: {
  section: string
  data: SettingsData
  row: Item
  done: () => void
}) {
  const { api, property, changed, reload } = useSession()
  const [values, setValues] = useState<Values>(() => start(section, row, data))
  const [message, setMessage] = useState("")
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const [point, setPoint] = useState(
    row.lat != null && row.lng != null ? `${row.lat}, ${row.lng}` : "",
  )
  const set = (k: string, v: string | string[]) => {
    setSaved(false)
    setValues((current) => ({ ...current, [k]: v }))
  }

  async function save(removing: boolean) {
    setBusy(true)
    setMessage("")
    setSaved(false)
    try {
      // parseSettings espera un formulario web: alcanza con get, has y getAll.
      const form = {
        get: (k: string) => (Array.isArray(values[k]) ? values[k][0] : (values[k] ?? null)),
        getAll: (k: string) => ([] as string[]).concat(values[k] ?? []),
        has: (k: string) => values[k] === "true",
      } as unknown as FormData
      const fields = removing ? {} : parseSettings(section, form)
      if (section === "location") {
        // La base guarda el punto del mapa en cada envío: si no va, se borra.
        const at = point.trim() ? coordinates(point.trim()) : null
        if (point.trim() && !at) throw Error("Escribí las coordenadas como: -31.98, -64.56")
        fields.lat = at?.lat ?? null
        fields.lng = at?.lng ?? null
      }
      const table = section === "photos" ? "properties" : section
      const item = single.includes(section) ? row.id : row.id || null
      const error = await api.saveSetting(property.id, table, item, fields, removing)
      if (error) setMessage(error)
      else {
        changed()
        if (section === "properties") void reload()
        if (single.includes(section) || section === "rates") setSaved(true)
        else done()
      }
    } catch (e) {
      setMessage(
        e instanceof Error && e.name === "Error"
          ? e.message
          : "Revisá los datos o la conexión.",
      )
    }
    setBusy(false)
  }

  return (
    <Card>
      {sections[section][1].map((spec) => (
        <Input
          key={spec[0]}
          spec={spec}
          data={data}
          value={values[spec[0]]}
          set={(v) => set(spec[0], v)}
        />
      ))}
      {section === "location" && (
        <Field
          label="Punto en el mapa (latitud, longitud)"
          value={point}
          onChangeText={setPoint}
          placeholder="-31.98, -64.56"
        />
      )}
      <Problem text={message} />
      {saved && <Body>Cambios guardados.</Body>}
      <Button label="Guardar" disabled={busy} onPress={() => void save(false)} />
      {!single.includes(section) && section !== "rates" && (
        <>
          <Button label="Volver" kind="secondary" onPress={done} />
          {!!row.id && (
            <Button
              label="Eliminar"
              kind="danger"
              disabled={busy}
              onPress={() => confirm("¿Eliminar este registro?", () => void save(true))}
            />
          )}
        </>
      )}
    </Card>
  )
}

function Input({
  spec,
  data,
  value,
  set,
}: {
  spec: Spec
  data: SettingsData
  value: string | string[]
  set: (v: string | string[]) => void
}) {
  const [key, label, type = "text", , choices] = spec
  const kind = type.replace("!", "")
  const text = Array.isArray(value) ? value.join("\n") : (value ?? "")
  if (kind === "check")
    return (
      <Choice
        label={label}
        value={text === "true" ? "true" : ""}
        onChange={set}
        options={[
          ["true", "Sí"],
          ["", "No"],
        ]}
      />
    )
  if (kind === "select")
    return (
      <Choice
        label={label}
        value={text}
        onChange={set}
        options={Object.entries(choices ?? {})}
      />
    )
  if (kind === "type" || kind === "extra") {
    const items = (kind === "type" ? data.unit_types : data.extras) ?? []
    return (
      <Choice
        label={label}
        value={text}
        onChange={set}
        options={items.map((i) => [i.id, String(i.name)])}
      />
    )
  }
  if (kind === "days" || kind === "types") {
    const options: [string, string][] =
      kind === "days" ? weekdays : (data.unit_types ?? []).map((t) => [t.id, String(t.name)])
    const chosen = Array.isArray(value) ? value : []
    return (
      <View style={{ gap: 6 }}>
        <Body muted>{label}</Body>
        <Row>
          {options.map(([id, name]) => (
            <Chip
              key={id}
              label={name}
              active={chosen.includes(id)}
              onPress={() =>
                set(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id])
              }
            />
          ))}
        </Row>
      </View>
    )
  }
  if (kind === "date" && type.endsWith("!"))
    return <DateField label={label} value={text} onChange={set} />
  if (key === "gallery" || (kind === "list" && key === "photos"))
    return (
      <Photos
        label={label}
        urls={text.split("\n").filter(Boolean)}
        set={(urls) => set(urls.join("\n"))}
      />
    )
  const numeric = ["money", "number", "positive", "percent"].includes(kind)
  return (
    <Field
      label={label}
      value={text}
      onChangeText={set}
      multiline={["area", "list", "tiers"].includes(kind)}
      keyboardType={
        numeric
          ? "decimal-pad"
          : kind === "email"
            ? "email-address"
            : kind === "tel"
              ? "phone-pad"
              : "default"
      }
      autoCapitalize={
        ["email", "list"].includes(kind) || key === "slug" ? "none" : "sentences"
      }
      placeholder={
        kind === "time"
          ? "14:00"
          : kind === "date"
            ? "AAAA-MM-DD"
            : kind === "datetime-local"
              ? "AAAA-MM-DDTHH:MM"
              : undefined
      }
    />
  )
}

function Photos({
  label,
  urls,
  set,
}: {
  label: string
  urls: string[]
  set: (urls: string[]) => void
}) {
  const { api, property } = useSession()
  const [state, setState] = useState("")
  async function add() {
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
      allowsMultipleSelection: true,
    })
    if (picked.canceled) return
    setState("Subiendo…")
    const next = [...urls]
    let failed = false
    for (const asset of picked.assets) {
      const url = await api
        .uploadPhoto(property.id, asset.uri, asset.mimeType ?? "image/jpeg")
        .catch(() => null)
      if (url) next.push(url)
      else failed = true
    }
    set(next)
    setState(
      failed
        ? "Alguna foto no se pudo subir (hasta 5 MB cada una)."
        : "Fotos listas: tocá Guardar.",
    )
  }
  return (
    <View style={{ gap: 8 }}>
      <Body muted>{label.split(" · ")[0]} · la primera es la portada</Body>
      <Row>
        {urls.map((url) => (
          <View key={url}>
            <Image
              source={{ uri: url }}
              style={{ width: 92, height: 72, borderRadius: 10, backgroundColor: color.line }}
            />
            <Pressable
              accessibilityLabel="Quitar foto"
              onPress={() => set(urls.filter((u) => u !== url))}
              style={{
                position: "absolute",
                top: 2,
                right: 2,
                backgroundColor: "#fff",
                borderRadius: 12,
                padding: 2,
              }}
            >
              <Icon name="close" size={16} color={color.bad} />
            </Pressable>
          </View>
        ))}
      </Row>
      <Button
        label="Agregar fotos"
        kind="secondary"
        icon="image-outline"
        onPress={() => void add()}
      />
      {!!state && <Body muted>{state}</Body>}
    </View>
  )
}
