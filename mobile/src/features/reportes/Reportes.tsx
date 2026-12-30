import { useState } from "react"
import { View } from "react-native"
import { channels, money, shift } from "@lib/panel"
import { metrics } from "@lib/reports"
import { localDate } from "@lib/dates"
import { useSession } from "@/core/session"
import { channelColor, color } from "@/core/theme"
import { useLoad } from "@/core/useLoad"
import { Body, Card, Choice, Loading, Problem, Row, Screen, Strong, Title } from "@/core/ui"

type Range = "month" | "last" | "next" | "year"
function range(r: Range, today: string): [string, string] {
  const [y, m] = today.split("-").map(Number)
  const day = (year: number, month: number, d: number) =>
    new Date(Date.UTC(year, month, d)).toISOString().slice(0, 10)
  if (r === "year") return [y + "-01-01", y + "-12-31"]
  if (r === "next") return [today, shift(today, 89)]
  const offset = r === "last" ? 1 : 0
  return [day(y, m - 1 - offset, 1), day(y, m - offset, 0)]
}

export default function Reportes() {
  const { api, property } = useSession()
  const today = localDate(new Date())
  const [r, setRange] = useState<Range>("month")
  const load = useLoad(async () => {
    const [report, calendar] = await Promise.all([
      api.report(property.id),
      api.calendar(property.id, today, today),
    ])
    return { report, units: calendar.units }
  }, "reportes")
  const m = load.data ? metrics(load.data.report, load.data.units, ...range(r, today)) : null
  const total = m ? Array.from(m.channels.values()).reduce((a, b) => a + b, 0) : 0
  const stat = (label: string, value: string) => (
    <View style={{ flexBasis: "47%", flexGrow: 1 }}>
      <Card>
        <Body muted>{label}</Body>
        <Title>{value}</Title>
      </Card>
    </View>
  )
  return (
    <Screen refresh={() => void load.reload()} refreshing={load.busy && !!load.data}>
      <Choice<Range>
        value={r}
        onChange={setRange}
        options={[
          ["month", "Este mes"],
          ["last", "Mes pasado"],
          ["next", "Próximos 90 días"],
          ["year", "Este año"],
        ]}
      />
      <Problem text={load.error} retry={() => void load.reload()} />
      {!load.data && !load.error && <Loading />}
      {m && (
        <>
          <Card>
            <Body muted>Ingresos por estadías</Body>
            <Title>{money(String(m.revenue))}</Title>
            <Body muted>
              {m.bookings} reservas · {m.nights} noches vendidas
            </Body>
          </Card>
          <Row gap={12}>
            {stat("Ocupación", Math.round(m.occupancy) + "%")}
            {stat("Precio promedio", money(String(m.adr - (m.adr % 100n))))}
          </Row>
          <Row gap={12}>
            {stat("Anticipación", Math.round(m.lead) + " días")}
            {stat("Estadía", m.length.toFixed(1).replace(".", ",") + " noches")}
          </Row>
          <Card>
            <Strong>De dónde vienen</Strong>
            {Array.from(m.channels, ([id, count]) => (
              <View key={id} style={{ gap: 4 }}>
                <Body>
                  {channels[id] ?? id} · {count}
                </Body>
                <View style={{ height: 8, borderRadius: 4, backgroundColor: color.line }}>
                  <View
                    style={{
                      height: 8,
                      borderRadius: 4,
                      width: `${(100 * count) / total}%`,
                      backgroundColor: channelColor[id] ?? color.brand,
                    }}
                  />
                </View>
              </View>
            ))}
            {!total && <Body muted>Sin reservas en el período.</Body>}
          </Card>
        </>
      )}
    </Screen>
  )
}
