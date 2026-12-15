import { expect, it } from "vitest"
import { emailTemplate } from "../supabase/functions/payments/email-template"

const resumen = {
  ingreso: "01/02/2027",
  salida: "05/02/2027",
  total: "$ 40.000",
  saldo: "$ 0",
  codigo: "A&B",
}

it("escapa contenido dinámico y conserva texto legible", () => {
  const value = '<img src=x onerror="alert(1)"> &'
  const { html, text } = emailTemplate({
    propiedad: value,
    ubicacion: value,
    saludo: value,
    evento: value,
    texto: value,
    url: "https://example.test/?a=1&b=2",
    urlTexto: value,
  })
  expect(html).not.toContain("<img src=x")
  expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp;")
  expect(html).toContain("?a=1&amp;b=2")
  expect(text).toContain(value)
  expect(text).toContain("?a=1&b=2")
})
it("admite mensajes vacíos y descarta enlaces inseguros", () => {
  const { html, text } = emailTemplate({ url: "javascript:alert(1)", resumen: null })
  expect(html).not.toMatch(/undefined|null|javascript:|Código de reserva/)
  expect(html).toContain('logo.png" width="28" height="26" alt=""')
  expect(text).toContain("Nos Quedamos")
})
it.each(["Confirmación", "Reserva recibida"])(
  "muestra la tarjeta de %s solo con datos",
  (evento) => {
    const { html, text } = emailTemplate({ evento, resumen })
    expect(html).toContain("A&amp;B")
    expect(text).toContain("Saldo $ 0")
    expect(emailTemplate({ evento, texto: "Mensaje anterior" }).html).not.toContain(
      "Código de reserva",
    )
  },
)
it("separa oraciones y convierte la URL en un botón sin repetirla", () => {
  const url = "https://example.test/visita/abc"
  const { html, text } = emailTemplate({
    evento: "Confirmación",
    texto: "¡Gracias, Ana! Nos vemos. Traé DNI.\nCheck-in online " + url,
  })
  expect(html.split(url)).toHaveLength(2)
  expect(html).toContain('href="' + url + '"')
  expect(html).toContain(">Hacer el check-in online</a>")
  expect(text).toContain("Nos vemos.\n\nTraé DNI.")
  expect(text).toContain(url)
})
