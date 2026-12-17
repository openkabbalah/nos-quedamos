export const limited = "Demasiados intentos. Esperá unos minutos antes de volver a intentar."
export function rateLimited(error: { status?: number; code?: string } | null) {
  return (
    error?.status === 429 ||
    error?.code === "over_email_send_rate_limit" ||
    error?.code === "over_request_rate_limit"
  )
}
export function passwordError(password: string, confirm: string) {
  if (Array.from(password.trim()).length < 10) return "Usá al menos 10 caracteres."
  const plain = password
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("@", "a")
    .replace(/(?<=[a-z])0(?=[a-z])/g, "o")
    .replaceAll("$", "s")
    .replace(/[^a-z]/g, "")
  if (
    /^(password|contrasena|clave|qwerty(uiop)?|qwertyasdfg|abcdef(ghijklmnopqrstuvwxyz|ghij)?|abc|admin(istrador)?|bienvenido|nosquedamos|teamo|argentina|iloveyou|letmein|changeme|welcome|superadmin|football|monkey|dragon|baseball|trustno|sunshine|princess|michael|hola|bocajuniors|riverplate|computadora|asdfghjkl|asdfghjklzxcvbnm)$/.test(
      plain,
    ) ||
    /^(.)\1+$|^(.{1,5})\2+$|^(1234567890|0987654321|0123456789|12345678910)\d*$/iu.test(
      password.trim(),
    )
  )
    return "Evitá contraseñas comunes o repetidas."
  if (password !== confirm) return "Las contraseñas no coinciden."
  return ""
}
