import { expect, it } from "vitest"
import { descriptionFor, trialAnswers } from "./intake"

function intake() {
  const data = new FormData()
  for (const [k, v] of Object.entries({
    kind: "Cabaña",
    locality: "Nono",
    province: "Córdoba",
    capacity: "1",
    units: "2",
    price: "123000",
    deposit: "0",
    collection: "Ambas",
    arrival: "14:00",
    departure: "10:00",
    email: "privado@example.test",
  }))
    data.set(k, v)
  return data
}

it("arma una descripción editable sin inventar servicios ni incluir el contacto", () => {
  const data = intake()
  expect(descriptionFor(data)).toBe(
    "Cabaña en Nono, Córdoba, para hasta 1 persona. Entrada a las 14:00 y salida a las 10:00.",
  )
  data.set("pets", "on")
  data.set("wifi", "on")
  expect(descriptionFor(data)).toContain("Incluye Wi-Fi. Aceptamos mascotas.")
})

it("acepta seña cero y guarda solo las respuestas de la etapa inicial", () => {
  const data = intake()
  expect(trialAnswers(data)).toMatchObject({ deposit: "0", collection: "Ambas", units: "2" })
  expect(trialAnswers(data)).not.toHaveProperty("email")
})
it.each([
  ["units", "0"],
  ["capacity", "1.5"],
  ["price", "-1"],
  ["deposit", "101"],
  ["locality", "  "],
  ["collection", "otro"],
  ["kind", ""],
])("valida %s en el servidor", (key, value) => {
  const data = intake()
  data.set(key, value)
  expect(trialAnswers(data)).toBeNull()
})
