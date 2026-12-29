"use server"
import { whatsappNumber } from "../../../lib/phone"
import { backend, rpc } from "@/lib/booking-server"
import type { Hold, Option, StayRequest } from "@/lib/booking"
import { nights } from "@/lib/dates"

function validate(input: StayRequest) {
  if (
    nights(input.checkIn, input.checkOut) > 366 ||
    !Array.isArray(input.extras) ||
    ![input.adults, input.children, input.babies, input.pets].every(
      (x) => Number.isSafeInteger(x) && x >= 0,
    ) ||
    input.adults < 1
  )
    throw Error("Solicitud inválida")
}

export async function calendar(property: string, month: string, start: string | null) {
  if (start && Math.abs(Date.parse(month) - Date.parse(start)) > 366 * 86400000)
    return { prices: {}, offers: {} }
  const { prices: days, offers } = await rpc<{
    prices: Record<string, string>
    offers: Record<string, boolean>
  }>("booking_dates", {
    p_property: property,
    p_month: month,
    p_start: start,
  })
  if (!start) return { prices: days, offers }
  const prices = Object.fromEntries(
    Object.entries(days).filter(([day]) => day > start && nights(start, day) <= 366),
  )
  return {
    prices,
    offers: Object.fromEntries(
      Object.entries(offers).filter(([day]) => Object.hasOwn(prices, day)),
    ),
  }
}

export async function search(input: StayRequest) {
  validate(input)
  return rpc<Option[]>("booking_options", { p_request: input })
}

export async function begin(input: StayRequest, ref: string, form: FormData) {
  validate(input)
  const text = (key: string) => String(form.get(key) ?? "").trim()
  const email = text("email").toLowerCase()
  const phone = whatsappNumber(text("prefix"), text("phone"))
  if (
    !text("name") ||
    !text("surname") ||
    !email ||
    email !== text("emailAgain").toLowerCase() ||
    !phone ||
    phone !== whatsappNumber(text("prefixAgain"), text("phoneAgain"))
  )
    return null
  // El identificador llega del navegador. Una vista previa no puede tomar stock.
  const { data: published, error } = await backend()
    .from("properties")
    .select("id")
    .eq("id", input.propertyId)
    .eq("status", "active")
    .maybeSingle()
  if (error) throw Error("No pudimos verificar el alojamiento")
  if (!published) return null
  return rpc<Hold>("begin_checkout", {
    p_request: input,
    p_ref: ref,
    p_contact: {
      name: text("name") + " " + text("surname"),
      email,
      phone,
      notes: text("notes").slice(0, 1200),
      country: text("country").slice(0, 60),
      document: text("document").slice(0, 30),
      province: text("province").slice(0, 80),
      city: text("city").slice(0, 100),
      address: text("address").slice(0, 160),
    },
  })
}

export async function finish(token: string, method: "transfer" | "whatsapp", form: FormData) {
  if (!form.has("terms") || (method === "transfer" && !form.has("declared")))
    throw Error("Falta aceptar")
  const file = form.get("receipt")
  let path: string | null = null
  const storage = backend().storage.from("booking-receipts")
  if (method === "transfer" && file instanceof File && file.size) {
    if (
      file.size > 5242880 ||
      !["image/png", "image/jpeg", "application/pdf"].includes(file.type)
    )
      return null
    const head = new Uint8Array(await file.slice(0, 5).arrayBuffer())
    const signature =
      file.type === "image/png"
        ? [137, 80, 78, 71]
        : file.type === "image/jpeg"
          ? [255, 216, 255]
          : [37, 80, 68, 70, 45]
    if (!signature.every((v, i) => head[i] === v)) return null
    const folder = await rpc<string | null>("receipt_folder", { p_token: token })
    if (!folder) return null
    path = folder + "/" + crypto.randomUUID() + "." + file.type.split("/")[1]
    const { error } = await storage.upload(path, file, { contentType: file.type })
    if (error) return null
  }
  try {
    return await rpc<string>("finish_checkout", {
      p_token: token,
      p_method: method,
      p_receipt: path,
    })
  } catch (error) {
    if (path) await storage.remove([path])
    throw error
  }
}

export async function preference(token: string, form: FormData) {
  if (!form.has("terms")) throw Error("Falta aceptar")
  const { payments } = await import("@/lib/payments-server")
  const { checkout, reference } = await payments({ action: "preference", token })
  if (!form.has("qr")) return { checkout: String(checkout) }
  const { checkoutQr } = await import("@/lib/checkout-qr")
  return checkoutQr(checkout, reference)
}
export async function redeem(t: string, f: FormData) {
  if (!f.has("terms")) throw Error("Falta aceptar")
  return String(await rpc<number>("redeem", { t, gift: String(f.get("gift")) }))
}
