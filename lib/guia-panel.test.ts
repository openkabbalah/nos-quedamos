import { readFileSync } from "node:fs"
import { expect, test } from "vitest"
import guias from "../content/guia-panel.json"

test("la guía rápida tiene hasta seis tareas", () => {
  expect(guias.length).toBeGreaterThan(0)
  expect(guias.length).toBeLessThanOrEqual(6)
})
test.each(guias)("$titulo tiene pasos breves e ilustrados", ({ pasos }) => {
  expect(pasos.length).toBeGreaterThanOrEqual(3)
  expect(pasos.length).toBeLessThanOrEqual(5)
  for (const paso of pasos) {
    expect(paso.texto.trim()).toBeTruthy()
    expect(paso.texto.trim().split(/\s+/).length).toBeLessThanOrEqual(12)
    expect(paso.alt.trim()).toBeTruthy()
    expect(paso.imagen).toMatch(/^[a-z-]+\.svg$/)
    const svg = readFileSync("public/guia-panel/" + paso.imagen)
    expect(svg.byteLength).toBeLessThan(30000)
    expect(svg.toString()).toContain("<svg")
  }
})
