import { useState } from "react"
import { dateLabel, type Command } from "@lib/panel"
import type { Alert } from "@/core/api"
import { useSession } from "@/core/session"
import { useLoad } from "@/core/useLoad"
import { Body, Button, Card, Empty, Field, Loading, Problem, Screen, Strong } from "@/core/ui"

export default function Feriados() {
  const { api, property } = useSession()
  const load = useLoad(() => api.alerts(property.id), "feriados")
  return (
    <Screen refresh={() => void load.reload()} refreshing={load.busy && !!load.data}>
      <Body muted>
        Fines de semana largos de los próximos 30 días sin precio especial. Sugerimos 15 % más
        y mínimo 2 noches.
      </Body>
      <Problem text={load.error} retry={() => void load.reload()} />
      {!load.data && !load.error && <Loading />}
      {load.data && !load.data.length && (
        <Empty text="No hay feriados pendientes de precio." />
      )}
      {load.data?.map((a) => (
        <Aviso key={a.day + a.type} a={a} />
      ))}
    </Screen>
  )
}

function Aviso({ a }: { a: Alert }) {
  const { api, property, changed } = useSession()
  const [price, setPrice] = useState(String(a.price))
  const [error, setError] = useState("")
  async function apply() {
    const message = await api
      .apply(property.id, {
        action: "rate",
        type: a.type,
        start: a.day,
        end: a.day,
        price: Number(price),
        min: 2,
      } as Command)
      .catch(() => "No se guardó. Revisá tu conexión.")
    setError(message)
    if (!message) changed()
  }
  return (
    <Card>
      <Strong>{a.title}</Strong>
      <Body muted>{dateLabel(a.day, { weekday: "long", day: "numeric", month: "long" })}</Body>
      <Field
        label="Precio por noche ($)"
        keyboardType="number-pad"
        value={price}
        onChangeText={setPrice}
      />
      <Problem text={error} />
      <Button
        label="Aplicar al feriado"
        disabled={!Number.isSafeInteger(Number(price)) || Number(price) <= 0}
        onPress={() => void apply()}
      />
    </Card>
  )
}
