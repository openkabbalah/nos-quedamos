// Solo para el servidor de Playwright. Dos fechas iguales fuerzan un conflicto real.
const original = globalThis.fetch
globalThis.fetch = async (input, init) => {
  const url = String(input?.url ?? input)
  if (!url.startsWith("https://calendar.example.test/")) return original(input, init)
  if (url.endsWith("/invalid")) return new Response("<html></html>")
  const date = (n) =>
    new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Argentina/Cordoba" })
      .format(Date.now() + n * 86400000)
      .replaceAll("-", "")
  const event = (id, n) => [
    "BEGIN:VEVENT",
    "UID:" + id,
    "DTSTART:" + date(n),
    "DTEND:" + date(n + 2),
    "SUMMARY:Reserved",
    "END:VEVENT",
  ]
  return new Response(
    [
      "BEGIN:VCALENDAR",
      ...event("uno", 90),
      ...event("dos", 94),
      ...event("tres", 90),
      "END:VCALENDAR",
    ].join("\r\n"),
  )
}
