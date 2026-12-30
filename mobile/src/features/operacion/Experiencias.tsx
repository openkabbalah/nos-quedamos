import { useSession } from "@/core/session"
import { useLoad } from "@/core/useLoad"
import { Body, Card, Empty, Loading, Problem, Screen, Strong } from "@/core/ui"

const when = (at: string) =>
  new Date(at).toLocaleString("es-AR", {
    timeZone: "America/Argentina/Cordoba",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })

export default function Experiencias() {
  const { api, property } = useSession()
  const load = useLoad(() => api.slots(property.id), "experiencias")
  return (
    <Screen refresh={() => void load.reload()} refreshing={load.busy && !!load.data}>
      <Problem text={load.error} retry={() => void load.reload()} />
      {!load.data && !load.error && <Loading />}
      {load.data && !load.data.length && (
        <Empty text="No hay turnos próximos. Se crean desde Ajustes → Turnos." />
      )}
      {load.data?.map((s) => (
        <Card key={s.id}>
          <Strong>{s.name}</Strong>
          <Body>{when(s.starts)}</Body>
          <Body muted>
            {s.occupied} de {s.capacity} lugares
          </Body>
          {s.people.map((p, i) => (
            <Body muted key={i}>
              {p}
            </Body>
          ))}
        </Card>
      ))}
    </Screen>
  )
}
