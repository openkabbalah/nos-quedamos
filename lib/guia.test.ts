import { statSync } from "node:fs"
import { join } from "node:path"
import { expect, it } from "vitest"
import { guias } from "../content/guia.json"

it("cada paso de la guía tiene una ilustración en public/guia", () => {
  expect(guias.map((g) => g.id)).toEqual([
    "instagram",
    "whatsapp-perfil",
    "whatsapp-mensaje",
    "instalar-app",
  ])
  for (const guia of guias) {
    for (const paso of guia.pasos) {
      expect(paso.imagen).toMatch(/^[\w-]+\.svg$/)
      const archivo = join(process.cwd(), "public", "guia", paso.imagen)
      expect(statSync(archivo).isFile(), archivo).toBe(true)
    }
  }
})
