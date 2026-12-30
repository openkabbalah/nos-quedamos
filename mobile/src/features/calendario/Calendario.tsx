import { router } from "expo-router"
import { useState } from "react"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { dateLabel, money, offset, shift } from "@lib/panel"
import { localDate } from "@lib/dates"
import { useSession } from "@/core/session"
import { channelColor, color } from "@/core/theme"
import { useLoad } from "@/core/useLoad"
import { Button, confirm, Loading, Problem, Row, Screen } from "@/core/ui"

const DAYS = 14
const W = 56
const H = 52
const NAME = 96

export default function Calendario() {
  const { api, property, changed } = useSession()
  const today = localDate(new Date())
  const [start, setStart] = useState(shift(today, -1))
  const [error, setError] = useState("")
  const days = Array.from({ length: DAYS }, (_, i) => shift(start, i))
  const load = useLoad(
    () => api.calendar(property.id, start, shift(start, DAYS)),
    "cal:" + start,
  )
  const data = load.data

  // La parte visible de una estadía: empieza a mitad del día de ingreso y termina a mitad del de salida.
  const span = (from: string, to: string) => {
    const left = Math.max(0, offset(start, from) * W + W / 2)
    const right = Math.min(DAYS * W, offset(start, to) * W + W / 2)
    return right > left ? { left, width: right - left - 2 } : null
  }

  return (
    <Screen refresh={() => void load.reload()} refreshing={load.busy && !!data}>
      <Row>
        <Button
          label="Anterior"
          kind="secondary"
          icon="chevron-back"
          onPress={() => setStart(shift(start, -7))}
        />
        <Button label="Hoy" kind="secondary" onPress={() => setStart(shift(today, -1))} />
        <Button
          label="Siguiente"
          kind="secondary"
          icon="chevron-forward"
          onPress={() => setStart(shift(start, 7))}
        />
      </Row>
      <Problem text={load.error || error} retry={() => void load.reload()} />
      {!data && !load.error && <Loading />}
      {data && (
        <View style={s.board}>
          <View style={{ width: NAME }}>
            <View style={s.head}>
              <Text style={s.month}>{dateLabel(start, { month: "short" })}</Text>
            </View>
            {data.units.map((u) => (
              <View key={u.id} style={s.name}>
                <Text numberOfLines={2} style={s.nameText}>
                  {u.name}
                </Text>
              </View>
            ))}
          </View>
          <ScrollView horizontal>
            <View>
              <View style={{ flexDirection: "row" }}>
                {days.map((d) => (
                  <View key={d} style={[s.head, { width: W }, d === today && s.today]}>
                    <Text style={s.weekday}>{dateLabel(d, { weekday: "short" })}</Text>
                    <Text style={s.day}>{Number(d.slice(8))}</Text>
                  </View>
                ))}
              </View>
              {data.units.map((u) => (
                <View key={u.id} style={{ height: H, flexDirection: "row" }}>
                  {days.map((d) => {
                    const rate = data.rates[u.type + d]
                    return (
                      <Pressable
                        key={d}
                        accessibilityLabel={"Cargar en " + u.name + " el " + d}
                        onPress={() =>
                          router.push({ pathname: "/nueva", params: { unit: u.id, date: d } })
                        }
                        style={[
                          s.cell,
                          d === today && s.today,
                          rate?.closed && { backgroundColor: color.blocked },
                        ]}
                      >
                        <Text style={s.price}>
                          {rate?.price ? Math.round(Number(rate.price) / 100000) + "k" : ""}
                        </Text>
                      </Pressable>
                    )
                  })}
                  {data.blocks
                    .filter((b) => b.unit === u.id)
                    .map((b) => {
                      const at = span(b.start, b.end)
                      return (
                        at && (
                          <Pressable
                            key={b.id}
                            onPress={() => {
                              if (b.ical || b.kind !== "blocks") return
                              confirm("¿Quitar el bloqueo «" + b.reason + "»?", () => {
                                void api
                                  .apply(property.id, { action: "unblock", id: b.id })
                                  .then((m) => {
                                    setError(m)
                                    changed()
                                  })
                              })
                            }}
                            style={[s.bar, at, { backgroundColor: color.blocked }]}
                          >
                            <Text numberOfLines={1} style={[s.barText, { color: color.ink }]}>
                              {b.ical ? "Calendario externo" : b.reason}
                            </Text>
                          </Pressable>
                        )
                      )
                    })}
                  {data.bookings
                    .filter((b) => b.unit === u.id && b.status !== "cancelled")
                    .map((b) => {
                      const at = span(b.start, b.end)
                      return (
                        at && (
                          <Pressable
                            key={b.id}
                            accessibilityLabel={"Reserva de " + b.name}
                            onPress={() => router.push(`/reserva/${b.id}`)}
                            style={[
                              s.bar,
                              at,
                              { backgroundColor: channelColor[b.channel] ?? color.brand },
                              b.status === "pending" && s.pending,
                              b.status === "completed" && { opacity: 0.5 },
                            ]}
                          >
                            <Text numberOfLines={1} style={s.barText}>
                              {b.name}
                            </Text>
                            <Text
                              numberOfLines={1}
                              style={[s.barText, { fontWeight: "400", fontSize: 10 }]}
                            >
                              {money(b.total)}
                            </Text>
                          </Pressable>
                        )
                      )
                    })}
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      )}
      <Text style={{ color: color.muted, fontSize: 13 }}>
        Tocá un día libre para reservar o bloquear. Tocá una reserva para ver la ficha. Los
        precios están en miles.
      </Text>
      <Row>
        {[
          ["direct", "Directa"],
          ["booking", "Booking"],
          ["airbnb", "Airbnb"],
        ].map(([id, label]) => (
          <Row key={id} gap={4}>
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 3,
                backgroundColor: channelColor[id],
              }}
            />
            <Text style={{ color: color.muted, fontSize: 12 }}>{label}</Text>
          </Row>
        ))}
      </Row>
    </Screen>
  )
}

const s = StyleSheet.create({
  board: {
    flexDirection: "row",
    backgroundColor: color.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: color.line,
    overflow: "hidden",
  },
  head: {
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 1,
    borderColor: color.line,
  },
  month: { fontWeight: "700", textTransform: "capitalize", color: color.ink },
  weekday: { fontSize: 11, color: color.muted, textTransform: "capitalize" },
  day: { fontSize: 15, fontWeight: "700", color: color.ink },
  today: { backgroundColor: "#E2F8FC" },
  name: {
    height: H,
    justifyContent: "center",
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderRightWidth: 1,
    borderColor: color.line,
  },
  nameText: { fontSize: 12, fontWeight: "600", color: color.ink },
  cell: {
    width: W,
    height: H,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: color.line,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  price: { fontSize: 10, color: color.muted, marginBottom: 2 },
  bar: {
    position: "absolute",
    top: 4,
    height: H - 19,
    borderRadius: 8,
    paddingHorizontal: 6,
    justifyContent: "center",
    overflow: "hidden",
  },
  pending: { borderWidth: 2, borderStyle: "dashed", borderColor: "#FCD34D" },
  barText: { color: "#fff", fontSize: 11, fontWeight: "700" },
})
