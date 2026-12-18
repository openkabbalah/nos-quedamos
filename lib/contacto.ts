export const contactoEmail = process.env.PLATFORM_CONTACT?.trim() || "hola@nosquedamos.com.ar"
export const contactoWhatsApp =
  (process.env.PLATFORM_WHATSAPP ?? "").replace(/\D/g, "") || "5493534139487"
