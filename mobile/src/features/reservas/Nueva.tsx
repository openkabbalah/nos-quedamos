import { router, useLocalSearchParams } from "expo-router"
import { useEffect, useState } from "react"
import { channels, money, shift, type Command } from "@lib/panel"
import { localDate } from "@lib/dates"
import { guestMatches } from "@lib/guests"
import type { Guest } from "@lib/reports"
import type { Quote } from "@/core/api"
import { DateField } from "@/core/DateField"
import { useSession } from "@/core/session"
import { useLoad } from "@/core/useLoad"
import {
  Body,
  Button,
  Card,
  Choice,
  Field,
  Loading,
  Problem,
  Row,
  Screen,
  Stepper,
  Strong,
} from "@/core/ui"

type Mode = "create" | "block" | "rate"

export default function Nueva() {
  const params = useLocalSearchParams<{ unit?: string; date?: string }>()
  const { api, property, owner, changed } = useSession()
  const today = localDate(new Date())
  const [mode, setMode] = useState<Mode>("create")
  const [chosenUnit, setUnit] = useState(params.unit ?? "")
  const [start, setStart] = useState(params.date ?? today)
  const [end, setEnd] = useState(shift(params.date ?? today, 1))
  const [people, setPeople] = useState({ adults: 2, children: 0, babies: 0, pets: 0 })
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [notes, setNotes] = useState("")
  const [reason, setReason] = useState("")
  const [price, setPrice] = useState("")
  const [min, setMin] = useState(1)
  const [channel, setChannel] = useState("direct")
  const [guest, setGuest] = useState<Guest>()
  const [quoted, setQuote] = useState<{ key: string; value: Quote }>()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const load = useLoad(async () => {
    const [calendar, guests] = await Promise.all([
      api.calendar(property.id, today, today),
      api.guests(property.id).catch(() => [] as Guest[]),
    ])
    return { ...calendar, guests }
  }, "nueva")
  const data = load.data
  const unit = chosenUnit || data?.units[0]?.id || ""
  const type = data?.units.find((u) => u.id === unit)?.type ?? ""
  const valid = mode === "rate" ? end >= start : end > start
  const key = [type, start, end, ...Object.values(people)].join("|")

  useEffect(() => {
    if (mode !== "create" || !type || end <= start) return
    let current = true
    api
      .quote(property.id, { type, start, end, ...people })
      .then((value) => current && setQuote({ key, value }))
      .catch(() => current && setQuote({ key, value: null }))
    return () => {
      current = false
    }
  }, [api, property.id, mode, type, start, end, people, key])
  const quote = quoted?.key === key ? quoted.value : undefined

  const move = (day: string) => {
    setStart(day)
    if (end <= day) setEnd(shift(day, 1))
  }
  async function save() {
    setBusy(true)
    setError("")
    const cmd = (mode === "create"
      ? {
          action: "create",
          unit,
          start,
          end,
          name: guest?.name ?? name,
          phone: guest?.phone ?? phone,
          email: guest?.email ?? email,
          notes,
          channel,
          ...people,
          ...(guest && !api.demo ? { guest_id: guest.guest } : {}),
        }
      : mode === "block"
        ? { action: "block", unit, start, end, reason }
        : {
            action: "rate",
            type,
            start,
            end,
            price: price.replace(",", "."),
            min,
          }) as unknown as Command
    const message = await api
      .apply(property.id, cmd)
      .catch(() => "No se guardó. Revisá tu conexión.")
    setBusy(false)
    if (message) return setError(message)
    changed()
    router.back()
  }

  const found =
    data && name.trim().length > 1 && !guest
      ? data.guests.filter((g) => guestMatches(g, name)).slice(0, 4)
      : []
  const ready =
    valid &&
    !!unit &&
    (mode === "create"
      ? !!(guest?.name ?? name.trim())
      : mode === "rate"
        ? Number(price.replace(",", ".")) > 0
        : true)
  const set = (k: keyof typeof people) => (v: number) => setPeople({ ...people, [k]: v })

  return (
    <Screen>
      <Choice<Mode>
        value={mode}
        onChange={setMode}
        options={[
          ["create", "Reserva"],
          ["block", "Bloquear fechas"],
          ...(owner ? ([["rate", "Cambiar precio"]] as [Mode, string][]) : []),
        ]}
      />
      <Problem text={load.error} retry={() => void load.reload()} />
      {!data && !load.error && <Loading />}
      {data && (
        <>
          <Card>
            <Choice
              label="Unidad"
              value={unit}
              onChange={setUnit}
              options={data.units.map((u) => [u.id, u.name])}
            />
            {mode === "rate" && (
              <Body muted>El precio cambia para todas las unidades de este tipo.</Body>
            )}
            <Row>
              <DateField
                label={mode === "rate" ? "Desde" : "Ingreso"}
                value={start}
                onChange={move}
              />
              <DateField
                label={mode === "rate" ? "Hasta (incluido)" : "Salida"}
                value={end}
                onChange={setEnd}
              />
            </Row>
            {!valid && <Problem text="La salida tiene que ser después del ingreso." />}
          </Card>
          {mode === "block" && (
            <Card>
              <Field
                label="Motivo"
                placeholder="Mantenimiento"
                value={reason}
                onChangeText={setReason}
              />
            </Card>
          )}
          {mode === "rate" && (
            <Card>
              <Field
                label="Precio por noche ($)"
                keyboardType="decimal-pad"
                value={price}
                onChangeText={setPrice}
              />
              <Stepper label="Estadía mínima (noches)" value={min} min={1} onChange={setMin} />
            </Card>
          )}
          {mode === "create" && (
            <>
              <Card>
                {guest ? (
                  <Row>
                    <Strong>{guest.name}</Strong>
                    <Button
                      label="Cambiar"
                      kind="secondary"
                      onPress={() => {
                        setGuest(undefined)
                        setName("")
                      }}
                    />
                  </Row>
                ) : (
                  <>
                    <Field label="Nombre y apellido" value={name} onChangeText={setName} />
                    {found.map((g) => (
                      <Button
                        key={g.guest}
                        label={"Ya es cliente: " + g.name}
                        kind="secondary"
                        onPress={() => setGuest(g)}
                      />
                    ))}
                    <Field
                      label="WhatsApp"
                      keyboardType="phone-pad"
                      placeholder="+54 9…"
                      value={phone}
                      onChangeText={setPhone}
                    />
                    <Field
                      label="Email (opcional)"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      value={email}
                      onChangeText={setEmail}
                    />
                  </>
                )}
              </Card>
              <Card>
                <Stepper
                  label="Adultos"
                  value={people.adults}
                  min={1}
                  onChange={set("adults")}
                />
                <Stepper label="Niños" value={people.children} onChange={set("children")} />
                <Stepper label="Bebés" value={people.babies} onChange={set("babies")} />
                <Stepper label="Mascotas" value={people.pets} onChange={set("pets")} />
              </Card>
              <Card>
                <Choice
                  label="Canal"
                  value={channel}
                  onChange={setChannel}
                  options={Object.entries(channels)}
                />
                <Field
                  label="Notas internas"
                  multiline
                  value={notes}
                  onChangeText={setNotes}
                />
              </Card>
              {quote && (
                <Card>
                  <Strong>{money(quote.total)} en total</Strong>
                  <Body muted>
                    {quote.nights} {quote.nights === 1 ? "noche" : "noches"} · seña sugerida{" "}
                    {money(quote.deposit)}
                  </Body>
                </Card>
              )}
              {quote === null && (
                <Problem text="Sin precio para esa combinación. Revisá disponibilidad y capacidad." />
              )}
            </>
          )}
          <Problem text={error} />
          <Button
            label={
              mode === "create"
                ? "Crear reserva"
                : mode === "block"
                  ? "Bloquear"
                  : "Guardar precio"
            }
            disabled={busy || !ready}
            onPress={() => void save()}
          />
        </>
      )}
    </Screen>
  )
}
