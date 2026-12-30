import { useState } from "react"
import { Modal, Pressable, StyleSheet, Text, View } from "react-native"
import { dateLabel, shift } from "@lib/panel"
import { color } from "./theme"
import { Button, Icon } from "./ui"

const month = (day: string, n: number) => {
  const d = new Date(day.slice(0, 7) + "-01T12:00:00Z")
  d.setUTCMonth(d.getUTCMonth() + n)
  return d.toISOString().slice(0, 10)
}

// Calendario propio: se ve igual en cualquier teléfono y trabaja con fechas AAAA-MM-DD.
export function DateField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (day: string) => void
}) {
  const [shown, setShown] = useState<string | null>(null)
  const first = shown ?? value.slice(0, 7) + "-01"
  const lead = (new Date(first + "T12:00:00Z").getUTCDay() + 6) % 7
  const length = (Date.parse(month(first, 1)) - Date.parse(first)) / 86_400_000
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setShown(value.slice(0, 7) + "-01")}
        style={s.input}
      >
        <Text style={s.value}>
          {dateLabel(value, { weekday: "short", day: "numeric", month: "short" })}
        </Text>
        <Icon name="calendar-outline" size={18} color={color.muted} />
      </Pressable>
      <Modal
        transparent
        visible={!!shown}
        animationType="fade"
        onRequestClose={() => setShown(null)}
      >
        <View style={s.back}>
          <View style={s.sheet}>
            <View style={s.head}>
              <Pressable
                accessibilityLabel="Mes anterior"
                onPress={() => setShown(month(first, -1))}
                style={s.arrow}
              >
                <Icon name="chevron-back" size={22} color={color.brand} />
              </Pressable>
              <Text style={s.month}>
                {dateLabel(first, { month: "long", year: "numeric" })}
              </Text>
              <Pressable
                accessibilityLabel="Mes siguiente"
                onPress={() => setShown(month(first, 1))}
                style={s.arrow}
              >
                <Icon name="chevron-forward" size={22} color={color.brand} />
              </Pressable>
            </View>
            <View style={s.grid}>
              {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
                <Text key={i} style={[s.cell, s.week]}>
                  {d}
                </Text>
              ))}
              {Array.from({ length: lead }, (_, i) => (
                <View key={"v" + i} style={s.cell} />
              ))}
              {Array.from({ length }, (_, i) => {
                const day = shift(first, i)
                return (
                  <Pressable
                    key={day}
                    accessibilityLabel={day}
                    onPress={() => {
                      onChange(day)
                      setShown(null)
                    }}
                    style={[s.cell, day === value && s.on]}
                  >
                    <Text style={{ color: day === value ? "#fff" : color.ink }}>{i + 1}</Text>
                  </Pressable>
                )
              })}
            </View>
            <Button label="Cerrar" kind="secondary" onPress={() => setShown(null)} />
          </View>
        </View>
      </Modal>
    </View>
  )
}

const s = StyleSheet.create({
  field: { gap: 6, flex: 1, minWidth: 140 },
  label: { fontSize: 13, color: color.muted, fontWeight: "600" },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: color.card,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  value: { fontSize: 15, color: color.ink },
  back: { flex: 1, backgroundColor: "rgba(0,0,0,.45)", justifyContent: "center", padding: 20 },
  sheet: {
    backgroundColor: color.card,
    borderRadius: 20,
    padding: 16,
    gap: 12,
    maxWidth: 380,
    width: "100%",
    alignSelf: "center",
  },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  arrow: { padding: 8 },
  month: { fontSize: 16, fontWeight: "700", textTransform: "capitalize", color: color.ink },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: {
    width: `${100 / 7}%`,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    borderRadius: 10,
  },
  week: { color: color.muted, fontWeight: "700", lineHeight: 40 },
  on: { backgroundColor: color.brand },
})
