"use server"
import { rateLimited } from "@/lib/password"
import { redirect } from "next/navigation"
import { serverClient } from "@/lib/supabase/server"
import { appUrl, destination } from "@/lib/supabase/config"

export async function signIn(form: FormData) {
  const path = destination(form.get("next"))
  const email = String(form.get("email") ?? "").trim()
  const client = await serverClient()
  if (!client || !email) redirect(path + "?auth=error")
  if (form.get("method") === "magic") {
    const callback = new URL("/auth/callback", appUrl)
    callback.searchParams.set("next", path)
    const { error } = await client.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: callback.href },
    })
    redirect(path + (rateLimited(error) ? "?auth=limited" : "?auth=sent"))
  }
  const password = String(form.get("password") ?? "")
  if (!password) redirect(path + "?auth=password")
  const { error } = await client.auth.signInWithPassword({ email, password })
  redirect(
    path +
      (rateLimited(error)
        ? "?auth=limited"
        : error?.code === "invalid_credentials"
          ? "?auth=incorrect"
          : error
            ? "?auth=error"
            : ""),
  )
}

export async function signOut(form: FormData) {
  const client = await serverClient()
  if (client) await client.auth.signOut({ scope: "local" })
  redirect(destination(form.get("next")))
}

export async function requestReset(email: string) {
  const client = await serverClient()
  if (!client || typeof email !== "string" || !email.trim())
    return "No pudimos conectar. Intentá más tarde."
  const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: new URL("/auth/restablecer", appUrl).href,
  })
  return rateLimited(error)
    ? "Demasiados envíos de correo. Esperá unos minutos antes de volver a intentar."
    : "Si existe la cuenta, te enviamos un correo."
}
