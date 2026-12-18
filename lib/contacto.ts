export const contactoEmail =
  process.env.PLATFORM_CONTACT?.trim() ||
  process.env.NEXT_PUBLIC_CONTACTO_EMAIL?.trim() ||
  "fer.raspo@gmail.com"
export const contactoWhatsApp =
  (process.env.PLATFORM_WHATSAPP ?? "").replace(/\D/g, "") || "5493534117558"
