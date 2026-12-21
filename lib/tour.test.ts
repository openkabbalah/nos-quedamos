import { expect, it } from "vitest"
import { firstStep, tourSteps, checklist } from "./tour"

it("retoma la primera pantalla pendiente y respeta el cierre", () => {
  expect(firstStep(true, [])).toBe("calendario")
  expect(firstStep(true, ["calendario", "reservas"])).toBe("tarifas")
  for (const close of ["saltar", "fin"]) expect(firstStep(true, [close])).toBeUndefined()
})
it("recepción solo recorre pantallas con permiso", () => {
  expect(tourSteps(false).map(([step]) => step)).toEqual(["calendario", "reservas"])
  expect(firstStep(false, ["calendario", "reservas"])).toBeUndefined()
})
it("dirige al ajuste faltante y usa el estado del alojamiento", () => {
  const state = {
    perfil: true,
    ubicacion: false,
    tipos: true,
    unidades: false,
    fotos: false,
    cobro: true,
    politicas: false,
    publicado: false,
  }
  const items = checklist(state)
  expect(items.map(([, done]) => done)).toEqual([false, false, false, true, false, false])
  expect(items[0][2]).toBe("location")
  expect(items[1][2]).toBe("units")
  expect(checklist({ ...state, tipos: false })[1][2]).toBe("unit_types")
  expect(checklist({ ...state, publicado: true })[5][1]).toBe(true)
})
