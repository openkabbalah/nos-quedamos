import { limited } from "./password"

export const notices: Record<string, string> = {
  limited,
  incorrect: "Datos incorrectos. Revisá el correo y la contraseña.",
  error: "No pudimos iniciar sesión. Revisá tus datos o volvé a intentar más tarde.",
  password: "Ingresá tu contraseña o pedí un enlace mágico.",
  sent: "Si tenés una cuenta, revisá tu correo y abrí el enlace en este navegador.",
  expired: "El enlace venció o es inválido. Pedí uno nuevo desde este navegador.",
}
