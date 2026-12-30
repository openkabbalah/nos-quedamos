import { useState } from "react"
import { dateLabel, money } from "@lib/panel"
import type { Group } from "@/core/api"
import { useSession } from "@/core/session"
import { useLoad } from "@/core/useLoad"
import {
  Body,
  Button,
  Card,
  confirm,
  Empty,
  Field,
  Loading,
  Problem,
  Screen,
  Strong,
} from "@/core/ui"

export default function Grupos() {
  const { api, property } = useSession()
  const load = useLoad(() => api.groups(property.id), "grupos")
  return (
    <Screen refresh={() => void load.reload()} refreshing={load.busy && !!load.data}>
      <Problem text={load.error} retry={() => void load.reload()} />
      {!load.data && !load.error && <Loading />}
      {load.data && !load.data.length && <Empty text="No hay pedidos de grupos." />}
      {load.data?.map((g) => (
        <Pedido key={g.id + g.status} g={g} />
      ))}
    </Screen>
  )
}

function Pedido({ g }: { g: Group }) {
  const { api, property, changed } = useSession()
  const [detail, setDetail] = useState("")
  const [price, setPrice] = useState("")
  const [error, setError] = useState("")
  const pesos = Number(price)
  async function send() {
    const message = await api
      .offer(property.id, g.id, detail.trim(), pesos)
      .catch(() => "No se guardó. Revisá tu conexión.")
    setError(message)
    if (!message) changed()
  }
  return (
    <Card>
      <Strong>{g.contact}</Strong>
      <Body>
        {dateLabel(g.arrival)} al {dateLabel(g.departure)} · {g.people} personas · {g.units}{" "}
        unidades
      </Body>
      <Body muted>{[g.spaces, g.meals].filter(Boolean).join(" · ")}</Body>
      {g.status === "requested" ? (
        <>
          <Field
            label="Detalle del presupuesto y condiciones"
            multiline
            value={detail}
            onChangeText={setDetail}
          />
          <Field
            label="Total en pesos"
            keyboardType="number-pad"
            value={price}
            onChangeText={setPrice}
          />
          <Problem text={error} />
          <Button
            label="Enviar presupuesto"
            disabled={!detail.trim() || !Number.isSafeInteger(pesos) || pesos <= 0}
            onPress={() => confirm("¿Enviar este presupuesto?", () => void send())}
          />
        </>
      ) : (
        <Body>
          {g.status === "accepted" ? "Aceptado" : "Enviado"} · {money(String(g.total ?? 0))}
        </Body>
      )}
    </Card>
  )
}
