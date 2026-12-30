import { useLocalSearchParams } from "expo-router"
import { useState } from "react"
import { Linking, View } from "react-native"
import {
  active,
  channels,
  dateLabel,
  decimal,
  money,
  offset,
  states,
  type Command,
  type Detail,
} from "@lib/panel"
import { phoneKey } from "@lib/guests"
import { DateField } from "@/core/DateField"
import { useSession } from "@/core/session"
import { color, statusColor } from "@/core/theme"
import { useLoad } from "@/core/useLoad"
import {
  Badge,
  Body,
  Button,
  Card,
  Choice,
  confirm,
  Field,
  Loading,
  Problem,
  Row,
  Screen,
  Section,
  Strong,
  Title,
} from "@/core/ui"
import Factura from "./Factura"

const methods: [string, string][] = [
  ["cash", "Efectivo"],
  ["transfer", "Transferencia"],
  ["card", "Tarjeta"],
]
const defaultMessage =
  "Hola {nombre}, te escribimos desde {alojamiento} por tu reserva {codigo}, del {fecha_ingreso} al {fecha_salida}. El saldo es de {saldo}."

export default function Ficha() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { api, property } = useSession()
  const load = useLoad(async () => {
    const booking = await api.booking(property.id, id)
    const calendar = await api.calendar(property.id, booking.start, booking.end)
    return { booking, units: calendar.units }
  }, "ficha:" + id)
  return (
    <Screen refresh={() => void load.reload()} refreshing={load.busy && !!load.data}>
      <Problem text={load.error} retry={() => void load.reload()} />
      {!load.data && !load.error && <Loading />}
      {load.data && (
        <Content
          key={load.data.booking.version}
          b={load.data.booking}
          units={load.data.units}
        />
      )}
    </Screen>
  )
}

function Content({ b, units }: { b: Detail; units: { id: string; name: string }[] }) {
  const { api, property, owner, changed } = useSession()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [amount, setAmount] = useState("")
  const [method, setMethod] = useState("transfer")
  const [notes, setNotes] = useState(b.notes ?? "")
  const [moving, setMoving] = useState(false)
  const [unit, setUnit] = useState(b.units[0]?.id ?? "")
  const [start, setStart] = useState(b.start)
  const [end, setEnd] = useState(b.end)
  const [template, setTemplate] = useState(0)

  async function run(cmd: Command) {
    setBusy(true)
    setError("")
    const message = await api
      .apply(property.id, { id: b.id, version: b.version, ...cmd })
      .catch(() => "No se guardó. Revisá tu conexión.")
    setError(message)
    setBusy(false)
    if (!message) changed()
    return !message
  }

  const editable = active(b)
  const [ink, bg] = statusColor[b.status] ?? [color.muted, color.line]
  const templates = b.templates.length
    ? b.templates
    : [{ event: "Estadía", body: defaultMessage }]
  const vars: Record<string, string> = {
    nombre: b.name,
    alojamiento: property.name,
    codigo: b.code,
    fecha_ingreso: dateLabel(b.start),
    fecha_salida: dateLabel(b.end),
    saldo: money(b.balance),
    total: money(b.total),
    sena: money(b.deposit),
  }
  const body = (templates[template] ?? templates[0]).body.replace(
    /\{(\w+)\}/g,
    (whole, key) => b.variables[key] ?? vars[key] ?? whole,
  )
  const phone = b.whatsapp ? phoneKey(b.whatsapp) : ""
  const nights = offset(b.start, b.end)

  return (
    <>
      <Row>
        <View style={{ flex: 1 }}>
          <Title>{b.name}</Title>
          <Body muted>
            {b.code} · {channels[b.channel] ?? b.channel}
          </Body>
        </View>
        <Badge text={states[b.status] ?? b.status} ink={ink} bg={bg} />
      </Row>
      <Problem text={error} />
      <Card>
        <Row>
          <View style={{ flex: 1 }}>
            <Body muted>Ingreso</Body>
            <Strong>
              {dateLabel(b.start, { weekday: "short", day: "numeric", month: "short" })}
            </Strong>
            <Body muted>{b.arrival?.slice(0, 5)}</Body>
          </View>
          <View style={{ flex: 1 }}>
            <Body muted>Salida</Body>
            <Strong>
              {dateLabel(b.end, { weekday: "short", day: "numeric", month: "short" })}
            </Strong>
            <Body muted>{b.departure?.slice(0, 5)}</Body>
          </View>
        </Row>
        <Body>
          {nights} {nights === 1 ? "noche" : "noches"} ·{" "}
          {b.units.map((u) => u.name).join(", ")}
        </Body>
        <Body muted>
          {b.adults} adultos · {b.children} niños · {b.babies} bebés · {b.pets} mascotas
        </Body>
      </Card>
      {b.status === "confirmed" && (
        <Button
          label="Marcar que llegó"
          icon="log-in-outline"
          disabled={busy}
          onPress={() => void run({ action: "checkin" })}
        />
      )}
      {b.status === "in_house" && (
        <Button
          label="Marcar que se fue"
          icon="log-out-outline"
          disabled={busy}
          onPress={() => void run({ action: "checkout" })}
        />
      )}
      {!!phone && (
        <Card>
          <Strong>Escribirle</Strong>
          {templates.length > 1 && (
            <Choice
              value={String(template)}
              onChange={(v) => setTemplate(Number(v))}
              options={templates.map((t, i) => [String(i), t.event])}
            />
          )}
          <Body muted>{body}</Body>
          <Button
            label="Abrir WhatsApp"
            icon="logo-whatsapp"
            onPress={() => {
              void Linking.openURL(
                "https://wa.me/" + phone + "?text=" + encodeURIComponent(body),
              )
              void run({ action: "whatsapp", body })
            }}
          />
          <Button
            label="Llamar"
            kind="secondary"
            icon="call-outline"
            onPress={() => void Linking.openURL("tel:+" + phone)}
          />
        </Card>
      )}

      <Section>Cobros</Section>
      <Card>
        <Row>
          <View style={{ flex: 1 }}>
            <Body>Total</Body>
          </View>
          <Strong>{money(b.total)}</Strong>
        </Row>
        <Row>
          <View style={{ flex: 1 }}>
            <Body>Seña {BigInt(b.paid) >= BigInt(b.deposit) ? "pagada" : "pendiente"}</Body>
          </View>
          <Body>{money(b.deposit)}</Body>
        </Row>
        <Row>
          <View style={{ flex: 1 }}>
            <Body>Pagado</Body>
          </View>
          <Body>{money(b.paid)}</Body>
        </Row>
        <Row>
          <View style={{ flex: 1 }}>
            <Strong>Falta cobrar</Strong>
          </View>
          <Strong>{money(b.balance)}</Strong>
        </Row>
        {b.payments.map((p) => (
          <View key={p.id} style={{ gap: 6 }}>
            <Body muted>
              {dateLabel(p.date)} · {methods.find(([m]) => m === p.method)?.[1] ?? p.method} ·{" "}
              {money(p.amount)} ·{" "}
              {p.status === "pending"
                ? "Pendiente"
                : p.status === "refund_pending"
                  ? "Devolución pendiente"
                  : "Acreditado"}
            </Body>
            {owner && editable && p.status === "pending" && (
              <Button
                label="Verificar seña"
                kind="secondary"
                disabled={busy}
                onPress={() => void run({ action: "payment", payment: p.id })}
              />
            )}
          </View>
        ))}
      </Card>
      {owner && editable && BigInt(b.balance) > 0n && (
        <Card>
          <Strong>Registrar un pago</Strong>
          <Field
            label="Importe ($)"
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
            placeholder={decimal(b.balance)}
          />
          <Choice value={method} onChange={setMethod} options={methods} />
          <Button
            label="Guardar pago"
            disabled={busy || !(Number(amount.replace(",", ".")) > 0)}
            onPress={() =>
              void run({ action: "payment", amount: amount.replace(",", "."), method }).then(
                (ok) => ok && setAmount(""),
              )
            }
          />
        </Card>
      )}

      <Factura b={b} readOnly={!owner} />

      <Section>Notas internas</Section>
      <Card>
        <Field label="Notas" multiline value={notes} onChangeText={setNotes} />
        <Button
          label="Guardar notas"
          kind="secondary"
          disabled={busy || notes === (b.notes ?? "")}
          onPress={() => void run({ action: "notes", notes })}
        />
      </Card>

      {editable && (
        <>
          <Button
            label={moving ? "No cambiar fechas" : "Cambiar fechas o unidad"}
            kind="secondary"
            icon="swap-horizontal-outline"
            onPress={() => setMoving(!moving)}
          />
          {moving && (
            <Card>
              <Choice
                label="Unidad"
                value={unit}
                onChange={setUnit}
                options={units.map((u) => [u.id, u.name])}
              />
              <Row>
                <DateField label="Ingreso" value={start} onChange={setStart} />
                <DateField label="Salida" value={end} onChange={setEnd} />
              </Row>
              <Button
                label="Guardar estadía"
                disabled={busy || end <= start}
                onPress={() =>
                  void run({ action: "move", fromUnit: b.units[0].id, unit, start, end })
                }
              />
            </Card>
          )}
          <Button
            label="Cancelar reserva"
            kind="danger"
            disabled={busy}
            onPress={() =>
              confirm(
                "¿Cancelar la reserva y liberar las fechas?",
                () => void run({ action: "cancel" }),
              )
            }
          />
        </>
      )}

      {!!b.history.length && (
        <>
          <Section>Historial</Section>
          <Card>
            {b.history.slice(0, 10).map((h, i) => (
              <Body muted key={i}>
                {dateLabel(h.at, {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}{" "}
                · {h.description ?? h.after ?? h.action}
              </Body>
            ))}
          </Card>
        </>
      )}
    </>
  )
}
