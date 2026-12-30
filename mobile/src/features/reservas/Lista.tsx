import { useState } from "react"
import { FlatList, View } from "react-native"
import { localDate } from "@lib/dates"
import { useSession } from "@/core/session"
import { color } from "@/core/theme"
import { useLoad } from "@/core/useLoad"
import { Chip, Empty, Field, Loading, Problem, Row } from "@/core/ui"
import { Item } from "./Item"

const filters = [
  ["next", "Próximas"],
  ["pending", "Por verificar"],
  ["past", "Pasadas"],
  ["cancelled", "Canceladas"],
] as const

export default function Lista() {
  const { api, property } = useSession()
  const today = localDate(new Date())
  const [filter, setFilter] = useState<(typeof filters)[number][0]>("next")
  const [query, setQuery] = useState("")
  const load = useLoad(async () => {
    const [report, calendar] = await Promise.all([
      api.report(property.id),
      api.calendar(property.id, today, today),
    ])
    return { report, units: calendar.units }
  }, "lista")
  const q = query.trim().toLowerCase()
  const rows = (load.data?.report.rows ?? [])
    .filter((b) =>
      q
        ? [b.name, b.code, b.phone, b.email].some((v) => v?.toLowerCase().includes(q))
        : filter === "cancelled"
          ? b.status === "cancelled"
          : filter === "pending"
            ? b.status === "pending"
            : filter === "past"
              ? b.status !== "cancelled" && b.end < today
              : b.status !== "cancelled" && b.end >= today,
    )
    .sort((a, b) =>
      filter === "past" ? b.start.localeCompare(a.start) : a.start.localeCompare(b.start),
    )

  return (
    <FlatList
      style={{ backgroundColor: color.bg }}
      contentContainerStyle={{ padding: 16, gap: 10 }}
      keyboardShouldPersistTaps="handled"
      data={rows}
      keyExtractor={(b) => b.id}
      refreshing={load.busy && !!load.data}
      onRefresh={() => void load.reload()}
      ListHeaderComponent={
        <View style={{ gap: 10 }}>
          <Field
            label="Buscar"
            placeholder="Nombre, código o WhatsApp"
            value={query}
            onChangeText={setQuery}
          />
          <Row>
            {filters.map(([id, label]) => (
              <Chip
                key={id}
                label={label}
                active={!q && filter === id}
                onPress={() => {
                  setFilter(id)
                  setQuery("")
                }}
              />
            ))}
          </Row>
          <Problem text={load.error} retry={() => void load.reload()} />
        </View>
      }
      ListEmptyComponent={
        load.data ? (
          <Empty text="No hay reservas para mostrar." />
        ) : load.error ? (
          <View />
        ) : (
          <Loading />
        )
      }
      renderItem={({ item }) => (
        <Item
          booking={{
            ...item,
            unit: item.units
              .map((u) => load.data?.units.find((x) => x.id === u.id)?.name ?? "")
              .join(", "),
          }}
        />
      )}
    />
  )
}
