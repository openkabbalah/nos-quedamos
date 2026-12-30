import { useState } from "react"
import { cleaningStates, type CleaningRow } from "@lib/panel"
import { useSession } from "@/core/session"
import { useLoad } from "@/core/useLoad"
import { Body, Button, Card, Choice, Field, Loading, Problem, Screen, Strong } from "@/core/ui"

export default function Limpieza() {
  const { api, property } = useSession()
  const load = useLoad(() => api.cleaning(property.id), "limpieza")
  return (
    <Screen refresh={() => void load.reload()} refreshing={load.busy && !!load.data}>
      <Problem text={load.error} retry={() => void load.reload()} />
      {!load.data && !load.error && <Loading />}
      {load.data?.map((row) => (
        <Unit key={row.unit_id + row.status + row.notes} row={row} />
      ))}
    </Screen>
  )
}

function Unit({ row }: { row: CleaningRow }) {
  const { api, property, changed } = useSession()
  const [notes, setNotes] = useState(row.notes ?? "")
  const [error, setError] = useState("")
  async function save(status: string) {
    const message = await api.apply(property.id, {
      action: "clean",
      unit: row.unit_id,
      status,
      notes,
    })
    setError(message)
    if (!message) changed()
  }
  return (
    <Card>
      <Strong>{row.name}</Strong>
      {(row.arrival || row.departure) && (
        <Body muted>
          {[row.departure && "Se van hoy", row.arrival && "Llegan hoy"]
            .filter(Boolean)
            .join(" · ")}
        </Body>
      )}
      <Choice
        value={row.status}
        onChange={(v) => void save(v)}
        options={Object.entries(cleaningStates)}
      />
      <Field label="Notas" value={notes} onChangeText={setNotes} />
      {notes !== (row.notes ?? "") && (
        <Button label="Guardar nota" kind="secondary" onPress={() => void save(row.status)} />
      )}
      <Problem text={error} />
    </Card>
  )
}
