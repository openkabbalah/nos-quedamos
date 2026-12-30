// Precio sugerido igual que en la web: 15 % sobre la base.
export function holidayAlerts(
  days: { day: string; name: string }[],
  types: { id: string; name: string; base_price: number | null }[],
  rates: { day: string; unit_type_id: string }[],
) {
  return days.flatMap((d) =>
    types
      .filter(
        (t) => t.base_price && !rates.some((r) => r.day === d.day && r.unit_type_id === t.id),
      )
      .map((t) => ({
        day: d.day,
        title: `${d.name} · ${t.name}`,
        type: t.id,
        price: Number((BigInt(t.base_price!) * 115n + 5000n) / 10000n),
      })),
  )
}
