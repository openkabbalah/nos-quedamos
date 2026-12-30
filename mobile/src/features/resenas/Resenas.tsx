import { useState } from "react"
import { dateLabel } from "@lib/panel"
import type { ReviewsData } from "@lib/plan"
import { useSession } from "@/core/session"
import { useLoad } from "@/core/useLoad"
import { Body, Button, Card, Empty, Field, Loading, Problem, Screen, Strong } from "@/core/ui"

export default function Resenas() {
  const { api, property } = useSession()
  const load = useLoad(() => api.reviews(property.id), "resenas")
  return (
    <Screen refresh={() => void load.reload()} refreshing={load.busy && !!load.data}>
      <Problem text={load.error} retry={() => void load.reload()} />
      {!load.data && !load.error && <Loading />}
      {load.data && !load.data.pro && <Body muted>Las reseñas son parte del plan Pro.</Body>}
      {load.data?.average != null && (
        <Strong>★ {Number(load.data.average).toFixed(1)} de 5</Strong>
      )}
      {load.data && !load.data.items.length && <Empty text="Todavía no hay reseñas." />}
      {load.data?.items.map((r) => (
        <Review key={r.id + r.reply} review={r} />
      ))}
    </Screen>
  )
}

function Review({ review: r }: { review: ReviewsData["items"][number] }) {
  const { api, property, changed } = useSession()
  const [reply, setReply] = useState(r.reply ?? "")
  const [error, setError] = useState("")
  async function save() {
    const message = await api.reply(property.id, r.id, reply)
    setError(message)
    if (!message) changed()
  }
  return (
    <Card>
      <Strong>
        {"★".repeat(r.rating)} {r.author}
      </Strong>
      <Body muted>Estadía del {dateLabel(r.stay)}</Body>
      {r.body && <Body>{r.body}</Body>}
      <Field label="Tu respuesta" multiline value={reply} onChangeText={setReply} />
      <Button
        label="Publicar respuesta"
        kind="secondary"
        disabled={reply === (r.reply ?? "")}
        onPress={() => void save()}
      />
      <Problem text={error} />
    </Card>
  )
}
