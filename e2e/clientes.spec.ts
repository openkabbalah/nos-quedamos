import { expect, test } from "@playwright/test"
import { localDate } from "../lib/dates"
import { shift } from "../lib/panel"

test("alta, edición, duplicado, importación y reserva con cliente existente", async ({
  page,
}, info) => {
  const mobile = info.project.name === "mobile"
  const name = mobile ? "Julieta Paz" : "Bruno Montes"
  const email = info.project.name + "@clientes.test"
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true }).filter({ visible: true }).first()
  const shot = async (name: string) => {
    if (!mobile) await page.screenshot({ path: info.outputPath(name + ".png") })
  }
  await page.goto("/panel")
  await page.getByLabel("Correo electrónico").fill("panel@example.test")
  await page.getByLabel("Contraseña").fill("demo-local")
  await button("Iniciar sesión").click()
  await expect(page.getByTestId("timeline")).toBeVisible()
  if (mobile) await button("Más").click()
  await button("Clientes").click()
  await button("+ Nuevo cliente").click()
  const modal = page.getByRole("dialog")
  await modal.getByLabel("Nombre y apellido").fill(name)
  await modal.getByLabel("Email").fill(email)
  await modal.getByLabel("WhatsApp").fill(mobile ? "011 15 5555 0155" : "0351 15 555 0190")
  await modal.getByLabel("Preferencias").fill("Unidad en planta baja")
  await shot("alta")
  await button("Crear cliente").click()
  const card = page.getByRole("button", { name: new RegExp(name) })
  await expect(card).toContainText("0 estadías")
  await button("+ Nuevo cliente").click()
  await modal.getByLabel("Nombre y apellido").fill("Duplicado")
  await modal.getByLabel("Email").fill(email.toUpperCase())
  await button("Crear cliente").click()
  await button("Abrir cliente existente").click()
  await expect(modal.getByLabel("Nombre y apellido")).toHaveValue(name)
  await modal.getByLabel("Notas").fill("Llega después de las 16")
  await button("Guardar ficha").click()
  await expect(modal.getByText("Ficha guardada.")).toBeVisible()
  await button("Cerrar").click()
  await button("Importar clientes").click()
  await modal
    .getByLabel("Archivo de clientes")
    .setInputFiles(mobile ? "docs/clientes/ejemplo.xlsx" : "docs/clientes-ejemplo.csv")
  if (mobile) await modal.getByLabel("Nombre *").selectOption({ label: "Persona" })
  const count = mobile ? 1 : 3
  await expect(modal).toContainText("Válidos · " + count)
  await expect(modal).toContainText("Duplicados · " + count)
  await expect(modal).toContainText("Con errores · " + (mobile ? 0 : 2))
  await shot("vista-previa")
  await button("Confirmar importación").click()
  await expect(modal).toContainText("Importados · " + count)
  await shot("resultado")
  const downloading = page.waitForEvent("download")
  await button("Descargar reporte de omitidos").click()
  expect((await downloading).suggestedFilename()).toBe("clientes-omitidos.csv")
  await button("Volver a Clientes").click()
  const imported = mobile ? "Nina Prado" : "Lucía Ríos"
  await expect(page.getByRole("button", { name: new RegExp(imported) })).toContainText(
    "0 estadías",
  )
  await button("Calendario").click()
  const unit = mobile ? "B4" : "B3"
  await button(unit + " " + shift(localDate(new Date()), 6)).click()
  await modal
    .getByLabel("Buscar cliente existente")
    .fill(mobile ? "28000003" : "lucia@example.test")
  await modal.getByRole("button", { name: new RegExp(imported) }).click()
  await expect(modal.getByLabel("Nombre y apellido")).toHaveValue(imported)
  await button("Crear reserva").click()
  await expect(
    page.getByRole("button", { name: "Reserva " + imported + " " + unit }),
  ).toBeVisible()
})
