import { useState } from "react"
import { Share, View } from "react-native"
import { useSession } from "@/core/session"
import { web } from "@/core/supabase"
import { useLoad } from "@/core/useLoad"
import {
  Body,
  Button,
  Card,
  Choice,
  confirm,
  Field,
  Loading,
  Problem,
  Screen,
  Section,
  Strong,
} from "@/core/ui"

export default function Canales() {
  const { api, property, changed } = useSession()
  const [unit, setUnit] = useState("")
  const [source, setSource] = useState("airbnb")
  const [url, setUrl] = useState("")
  const [error, setError] = useState("")
  const load = useLoad(() => api.plan(property.id), "canales")
  const data = load.data
  const selected = unit || data?.units[0]?.id || ""
  async function run(op: "feed_add" | "feed_remove", payload: Record<string, string>) {
    const message = await api.planSet(property.id, op, payload)
    setError(message)
    if (!message) {
      setUrl("")
      changed()
    }
  }
  return (
    <Screen refresh={() => void load.reload()} refreshing={load.busy && !!data}>
      <Problem text={load.error} retry={() => void load.reload()} />
      {!data && !load.error && <Loading />}
      {data && !data.pro && (
        <Body muted>La sincronización con Airbnb y Booking es parte del plan Pro.</Body>
      )}
      {data?.pro && (
        <>
          <Section>Traer reservas de afuera</Section>
          {data.feeds.map((f) => (
            <Card key={f.id}>
              <Strong>
                {data.units.find((u) => u.id === f.unit)?.name} ·{" "}
                {f.source === "airbnb"
                  ? "Airbnb"
                  : f.source === "booking"
                    ? "Booking"
                    : "Otro"}
              </Strong>
              <Body muted>
                {f.error ? "Con problemas: " + f.error : `${f.events} eventos`}
              </Body>
              {!!f.conflicts.length && (
                <Problem
                  text={`Hay ${f.conflicts.length} fechas superpuestas. Revisá el calendario.`}
                />
              )}
              <Button
                label="Desconectar"
                kind="danger"
                onPress={() =>
                  confirm(
                    "¿Desconectar este calendario?",
                    () => void run("feed_remove", { id: f.id }),
                  )
                }
              />
            </Card>
          ))}
          <Card>
            <Choice
              label="Unidad"
              value={selected}
              onChange={setUnit}
              options={data.units.map((u) => [u.id, u.name])}
            />
            <Choice
              label="De dónde"
              value={source}
              onChange={setSource}
              options={[
                ["airbnb", "Airbnb"],
                ["booking", "Booking"],
                ["otro", "Otro"],
              ]}
            />
            <Field
              label="Enlace del calendario (iCal)"
              placeholder="https://…"
              autoCapitalize="none"
              value={url}
              onChangeText={setUrl}
            />
            <Button
              label="Conectar"
              disabled={!/^https:\/\/\S{8,1990}$/.test(url.trim())}
              onPress={() => void run("feed_add", { unit: selected, source, url: url.trim() })}
            />
            <Problem text={error} />
          </Card>
          <Section>Enviar tus reservas</Section>
          {data.units.map((u) => (
            <Card key={u.id}>
              <Strong>{u.name}</Strong>
              <View>
                <Button
                  label="Compartir enlace"
                  kind="secondary"
                  icon="share-outline"
                  onPress={() => void Share.share({ message: `${web}/ical/${u.token}.ics` })}
                />
              </View>
            </Card>
          ))}
        </>
      )}
    </Screen>
  )
}
