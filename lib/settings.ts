import { decimal } from "./panel"
export type Row = { id: string; [key: string]: unknown }
export type SettingsData = Record<string, Row[]>
type Choices = Record<string, string>
export type Field = [string, string, string?, string?, Choices?]
const name: Field = ["name", "Nombre", "text!"]
const type: Field = ["unit_type_id", "Tipo de unidad", "type!"]
const dates: Field[] = [
  ["starts_on", "Desde", "date!"],
  ["ends_on", "Hasta inclusive", "date!"],
]
const price: Field = ["price", "Precio ($)", "money!"]
const minimum: Field = ["min_nights", "Mínimo de noches", "positive!", "1"]
const discount: Field[] = [
  ["percent", "Descuento (%)", "percent"],
  ["amount", "O monto fijo ($)", "money"],
]
export const roles = { owner: "Dueño", reception: "Recepción", housekeeping: "Limpieza" }
const role: Field = ["role", "Rol", "select!", "reception", roles]
export const sections: Record<string, [string, Field[], string?]> = {
  photos: [
    "Fotos y video",
    [["gallery", "Fotos · una URL por línea", "list"]],
    "La primera foto se usa como portada del video.",
  ],
  location: [
    "Ubicación",
    [
      ["location", "Dirección o localidad"],
      ["locality", "Localidad o zona del directorio"],
      ["province", "Provincia del directorio"],
    ],
  ],
  properties: [
    "Alojamiento",
    [
      name,
      ["slug", "Enlace público (sin espacios)", "text!"],
      [
        "platform_markup",
        "En Booking/Airbnb publico un N% más caro (opcional, hasta 100%)",
        "percent",
      ],
      ["platform_confirmed", "Confirmo que es mi precio real en Booking/Airbnb", "check"],
      ["directory_opt_in", "Aparecer en el listado", "check", "false"],
      ["description", "Descripción", "area"],
      ["check_in", "Ingreso", "time"],
      ["check_out", "Salida", "time"],
      ["late_checkout", "Salida tardía"],
      ["breakfast", "Desayuno"],
      ["policies", "Políticas de cancelación", "area"],
      ["privacy", "Privacidad", "area"],
      ["considerations", "Consideraciones", "area"],
      ["min_advance_days", "Anticipación mínima (días)", "number!", "0"],
      ["pets_policy", "Política de mascotas"],
      ["max_pets", "Máximo de mascotas", "number!", "0"],
      ["pet_fee", "Cargo por mascota ($)", "money!", "0"],
      ["pet_per_night", "Por noche (desactivado = por estadía)", "check", "true"],
    ],
  ],
  unit_types: [
    "Tipos",
    [
      name,
      ["capacity", "Capacidad", "positive!", "2"],
      ["beds", "Camas"],
      ["photos", "Fotos · una URL por línea", "list"],
      ["description", "Descripción", "area"],
      ["amenities", "Servicios · uno por línea", "list"],
      ["base_price", "Precio base ($)", "money!"],
      ["weekend_price", "Viernes y sábados ($)", "money"],
      ["included_guests", "Personas incluidas", "positive"],
      ["extra_guest_price", "Por persona adicional ($)", "money!", "0"],
      [
        "price_tiers",
        "Precios por tramo (opcional) · una línea por tramo, por ejemplo 2: 65000 (hasta 2 personas)",
        "tiers",
      ],
    ],
  ],
  units: ["Unidades", [name, type, ["sort_order", "Orden", "number!", "0"]]],
  seasons: [
    "Temporadas",
    [
      name,
      type,
      ...dates,
      price,
      minimum,
      ["arrival_days", "Llegadas permitidas · vacío permite todos", "days"],
    ],
  ],
  rates: [
    "Tarifas",
    [
      ["unit_type_id", "Tipo de unidad", "type"],
      ...dates,
      price,
      minimum,
      ["closed", "Cerrar a la venta", "check"],
      ["closed_arrival", "Cerrar a la llegada", "check"],
      ["closed_departure", "Cerrar a la salida", "check"],
      ["reset", "Quitar las excepciones de este rango", "check"],
    ],
    "El rango incluye ambas fechas. Reemplaza precios, mínimos y cierres diarios. Si quitás excepciones, vuelve a regir la temporada o el precio base.",
  ],
  holidays: [
    "Feriados",
    [name, ["day", "Día", "date!"], ["long_weekend", "Fin de semana largo", "check"]],
  ],
  promotions: [
    "Promociones",
    [
      name,
      [
        "kind",
        "Condición",
        "select!",
        "long_stay",
        {
          long_stay: "Estadía larga",
          early: "Anticipación",
          last_minute: "Último momento",
          weekdays: "Días de semana",
        },
      ],
      ["min_nights", "Desde cuántas noches", "positive!", "5"],
      ["min_days", "Anticipación mínima (días)", "number!", "30"],
      ["max_days", "Hasta cuántos días antes", "number!", "3"],
      ["days", "Noches incluidas", "days"],
      ...discount,
      ["active", "Activa", "check", "true"],
    ],
    "Se aplica la mejor promoción disponible, sin sumar descuentos.",
  ],
  coupons: [
    "Cupones",
    [
      ["code", "Código o prefijo", "text!"],
      ["batch", "Cantidad a generar (1 a 200)", "positive!", "1"],
      ...discount,
      ["valid_from", "Reservar desde", "date"],
      ["valid_until", "Reservar hasta", "date"],
      ["travel_from", "Viajar desde", "date"],
      ["travel_until", "Última noche", "date"],
      ["max_uses", "Usos máximos", "positive"],
      ["max_per_guest", "Usos por huésped", "positive"],
      ["minimum_amount", "Compra mínima ($)", "money"],
      ["unit_type_ids", "Tipos válidos · vacío permite todos", "types"],
      ["stackable", "Acumular con promoción", "check"],
    ],
    "Para un lote, cada código lleva el prefijo y un sufijo único.",
  ],
  extras: [
    "Extras",
    [
      name,
      [
        "kind",
        "Cobrar por",
        "select!",
        "stay",
        { stay: "Estadía", night: "Noche", person: "Persona", slot: "Turno" },
      ],
      price,
      ["capacity", "Cupo", "positive"],
    ],
  ],
  extra_slots: [
    "Turnos",
    [
      ["extra_id", "Experiencia", "extra!"],
      ["starts_at", "Fecha y hora de Córdoba", "datetime-local!"],
      ["capacity", "Cupo", "positive!"],
    ],
  ],
  payment: [
    "Cobros",
    [
      ["deposit_percent", "Seña (%)", "percent!", "20"],
      ["hold_minutes", "Bloqueo en minutos", "positive!", "15"],
      ["transfer", "Habilitar transferencia", "check"],
      ["alias", "Alias"],
      ["cbu", "CBU"],
      ["wa", "Habilitar WhatsApp", "check"],
      ["whatsapp", "WhatsApp con código de país", "tel"],
      ["mp_account", "Mercado Pago · correo de referencia", "email"],
    ],
    "Para cobrar con Mercado Pago, conectá tu cuenta desde «Mercado Pago y plantillas». Nunca escribas contraseñas ni claves acá.",
  ],
  message_templates: [
    "Mensajes",
    [
      ["event", "Evento", "text!"],
      ["channel", "Canal", "select!", "whatsapp", { whatsapp: "WhatsApp", email: "Correo" }],
      ["body", "Plantilla", "area!"],
    ],
    "Variables disponibles · {nombre}, {codigo}, {alojamiento}, {fecha_ingreso}, {fecha_salida}, {saldo}, {total}, {sena}.",
  ],
  team_invites: [
    "Equipo",
    [["email", "Correo electrónico", "email!"], role],
    "Las invitaciones vencen a los 7 días. El acceso requiere verificar el correo.",
  ],
  members: ["Integrante", [role]],
  integration: [
    "Integración",
    [
      ["custom_domain", "Dominio propio (requiere configurar DNS)"],
      ["show_groups", "Mostrar pedidos de grupos", "check"],
      ["show_waitlist", "Mostrar lista de espera", "check"],
    ],
  ],
}
export function initial(row: Row, key: string, kind: string, fallback = "") {
  const raw = row[key] ?? (row.conditions as Row)?.[key] ?? (row.bank_details as Row)?.[key]
  if (key === "transfer")
    return String(Boolean((row.bank_details as Row)?.alias || (row.bank_details as Row)?.cbu))
  if (key === "wa") return String(Boolean(row.whatsapp))
  if (raw == null) return fallback
  if (kind === "money") return decimal(String(raw))
  if (kind === "datetime-local")
    return new Date(Date.parse(String(raw)) - 10800000).toISOString().slice(0, 16)
  if (kind === "tiers")
    return (raw as { hasta: number; precio: number }[])
      .map((t) => t.hasta + ": " + decimal(String(t.precio)))
      .join("\n")
  return Array.isArray(raw) ? raw.join("\n") : String(raw)
}
function cents(v: string) {
  if (!/^\d+(?:\.\d{1,2})?$/.test(v)) throw Error("Usá importes con hasta dos decimales.")
  const [pesos, c = ""] = v.split(".")
  return BigInt(pesos) * 100n + BigInt(c.padEnd(2, "0"))
}
function tiers(v: string) {
  const out = v
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const found = /^(\d+)\s*[:=]\s*\$?\s*([\d.]+)$/.exec(line)
      if (!found) throw Error("Escribí cada tramo así: 2: 65000")
      // "65.000" es sesenta y cinco mil, no sesenta y cinco.
      const amount = found[2].replace(/\.(?=\d{3}(\D|$))/g, "")
      return { hasta: Number(found[1]), precio: Number(cents(amount)) }
    })
  if (out.some((t, i) => i && (t.hasta <= out[i - 1].hasta || t.precio < out[i - 1].precio)))
    throw Error("Ordená los tramos de menos a más personas, sin bajar el precio.")
  return out
}
export function parseSettings(section: string, form: FormData) {
  const out: Record<string, unknown> = {}
  for (const [key, , spec = "text"] of sections[section][1]) {
    const kind = spec.replace("!", "")
    const v = String(form.get(key) ?? "").trim()
    if (kind === "check") out[key] = form.has(key)
    else if (kind === "list")
      out[key] = v
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
    else if (!v) out[key] = null
    else if (kind === "money") out[key] = String(cents(v))
    else if (kind === "tiers") out[key] = tiers(v)
    else if (kind === "days") out[key] = form.getAll(key).map(Number)
    else if (kind === "types") out[key] = form.getAll(key)
    else if (kind === "datetime-local") out[key] = v + ":00-03:00"
    else out[key] = v
  }
  if (section === "properties" && out.platform_markup != null) {
    const pct = String(out.platform_markup)
    if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(pct) || Number(pct) <= 0 || Number(pct) > 100)
      throw Error("El porcentaje debe ser mayor que 0 y hasta 100.")
    if (!out.platform_confirmed)
      throw Error("Confirmá tu precio real en Booking/Airbnb o dejá vacío el porcentaje.")
  }
  if (
    ["coupons", "promotions"].includes(section) &&
    Boolean(out.percent) === Boolean(out.amount)
  )
    throw Error("Elegí un porcentaje o un monto fijo.")
  if (section === "promotions") {
    const key = condition[String(out.kind)]
    if (!out[key]) throw Error("Completá la condición de la promoción.")
    out.conditions = { [key]: key === "days" ? out[key] : Number(out[key]) }
  }
  if (section === "payment") {
    if (!out.transfer && !out.wa) throw Error("Habilitá al menos un medio de pago.")
    if (out.transfer && !out.alias && !out.cbu) throw Error("Ingresá un alias o CBU.")
    if (out.transfer && out.cbu && !/^\d{22}$/.test(String(out.cbu)))
      throw Error("El CBU debe tener 22 dígitos.")
    out.bank_details = out.transfer ? { alias: out.alias, cbu: out.cbu } : null
    out.whatsapp = out.wa ? String(out.whatsapp ?? "").replace(/\D/g, "") : null
    if (out.wa && !/^\d{7,15}$/.test(String(out.whatsapp)))
      throw Error("Revisá el número de WhatsApp.")
  }
  return out
}
export const condition: Record<string, string> = {
  long_stay: "min_nights",
  early: "min_days",
  last_minute: "max_days",
  weekdays: "days",
}
