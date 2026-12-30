import { router } from "expo-router"
import { Text, View } from "react-native"
import { channels, dateLabel, money, offset, states } from "@lib/panel"
import { channelColor, color, statusColor } from "@/core/theme"
import { Badge, Body, Card, Row, Strong } from "@/core/ui"

export type Summary = {
  id: string
  name: string
  start: string
  end: string
  status: string
  channel: string
  total: string
  unit: string
}

export function Item({ booking: b, note }: { booking: Summary; note?: string }) {
  const [ink, bg] = statusColor[b.status] ?? [color.muted, color.line]
  const nights = offset(b.start, b.end)
  return (
    <Card onPress={() => router.push(`/reserva/${b.id}`)}>
      <Row>
        <View
          style={{
            width: 4,
            height: 34,
            borderRadius: 2,
            backgroundColor: channelColor[b.channel] ?? color.muted,
          }}
        />
        <View style={{ flex: 1 }}>
          <Strong>{b.name}</Strong>
          <Text style={{ color: color.muted, fontSize: 13 }}>
            {b.unit} · {channels[b.channel] ?? b.channel}
          </Text>
        </View>
        <Badge text={states[b.status] ?? b.status} ink={ink} bg={bg} />
      </Row>
      <Row gap={6}>
        <Body muted>
          {dateLabel(b.start)} → {dateLabel(b.end)} · {nights}{" "}
          {nights === 1 ? "noche" : "noches"} · {money(b.total)}
        </Body>
      </Row>
      {note && (
        <Text style={{ color: color.warn, fontWeight: "700", fontSize: 13 }}>{note}</Text>
      )}
    </Card>
  )
}
