import { router } from "expo-router"
import { View, Text } from "react-native"
import { cleaningStates, dateLabel, shift, type Bar, type CalendarData } from "@lib/panel"
import { localDate } from "@lib/dates"
import { useSession } from "@/core/session"
import { color } from "@/core/theme"
import { useLoad } from "@/core/useLoad"
import {
  Button,
  Card,
  Chip,
  Empty,
  Loading,
  Problem,
  Row,
  Screen,
  Section,
  Strong,
  Body,
} from "@/core/ui"
import { Item } from "../reservas/Item"

export default function Hoy() {
  const { api, property, properties, choose } = useSession()
  const today = localDate(new Date())
  const cleaner = property.role === "housekeeping"
  const { data, error, busy, reload } = useLoad(async () => {
    const [calendar, cleaning] = await Promise.all([
      cleaner ? null : api.calendar(property.id, shift(today, -1), shift(today, 8)),
      api.cleaning(property.id),
    ])
    return { calendar, cleaning }
  }, "hoy:" + today)

  const list = (calendar: CalendarData, filter: (b: Bar) => boolean) =>
    calendar.bookings.filter((b) => b.status !== "cancelled" && filter(b))
  const card = (calendar: CalendarData, b: Bar, note?: string) => (
    <Item
      key={b.id + b.unit}
      booking={{ ...b, unit: calendar.units.find((u) => u.id === b.unit)?.name ?? "" }}
      note={note}
    />
  )
  const calendar = data?.calendar
  const groups: [string, Bar[], string][] = calendar
    ? [
        ["Llegan hoy", list(calendar, (b) => b.start === today), "Hoy no llega nadie."],
        ["Se van hoy", list(calendar, (b) => b.end === today), "Hoy no se va nadie."],
        [
          "En casa",
          list(calendar, (b) => b.start < today && b.end > today),
          "No hay huéspedes alojados.",
        ],
        [
          "Próximos 7 días",
          list(calendar, (b) => b.start > today && b.start <= shift(today, 7)),
          "Sin llegadas en la semana.",
        ],
      ]
    : []
  const dirty = data?.cleaning.filter((c) => c.status !== "ready") ?? []

  return (
    <Screen
      refresh={() => void reload()}
      refreshing={busy && !!data}
      footer={
        cleaner ? null : (
          <View style={{ position: "absolute", right: 16, bottom: 16 }}>
            <Button label="Nueva reserva" icon="add" onPress={() => router.push("/nueva")} />
          </View>
        )
      }
    >
      {properties.length > 1 && (
        <Row>
          {properties.map((p) => (
            <Chip
              key={p.id}
              label={p.name}
              active={p.id === property.id}
              onPress={() => choose(p.id)}
            />
          ))}
        </Row>
      )}
      <Text style={{ color: color.muted }}>
        Hoy es {dateLabel(today, { weekday: "long", day: "numeric", month: "long" })}
      </Text>
      <Problem text={error} retry={() => void reload()} />
      {!data && !error && <Loading />}
      {calendar &&
        groups.map(([title, bookings, none]) => (
          <View key={title} style={{ gap: 8 }}>
            <Section>
              {title} · {bookings.length}
            </Section>
            {!bookings.length && <Empty text={none} />}
            {bookings.map((b) =>
              card(calendar, b, b.status === "pending" ? "Seña por verificar" : undefined),
            )}
          </View>
        ))}
      {data && (
        <View style={{ gap: 8 }}>
          <Section>Limpieza · {dirty.length} pendientes</Section>
          <Card onPress={() => router.push("/limpieza")}>
            {dirty.length ? (
              dirty.map((c) => (
                <Row key={c.unit_id}>
                  <Strong>{c.name}</Strong>
                  <Body muted>{cleaningStates[c.status] ?? c.status}</Body>
                </Row>
              ))
            ) : (
              <Body muted>Todas las unidades están listas.</Body>
            )}
          </Card>
        </View>
      )}
    </Screen>
  )
}
