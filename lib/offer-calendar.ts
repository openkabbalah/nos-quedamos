const DAY = 86_400_000
export const addDays = (date: string, n: number) =>
  new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10)

/** Elegir entrada y salida sin pasar por noches ocupadas. */
export function pick(range: { from: string; to: string }, day: string, busy: Set<string>) {
  if (range.from && !range.to && day > range.from) {
    let night = range.from
    while (night < day && !busy.has(night)) night = addDays(night, 1)
    if (night === day) return { from: range.from, to: day }
  }
  return busy.has(day) ? range : { from: day, to: "" }
}

/** Primer hueco de al menos dos noches libres en los próximos 60 días. */
export function gap(today: string, busy: Set<string>) {
  let from = ""
  for (let i = 1; i <= 60; i++) {
    const day = addDays(today, i)
    if (!busy.has(day)) {
      from ||= day
      // Con todo libre, sugerir cuatro noches.
      if (addDays(from, 4) === day) return { from, to: day }
    } else if (from && addDays(from, 2) <= day) return { from, to: day }
    else from = ""
  }
  return null
}
