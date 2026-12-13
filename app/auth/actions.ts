"use server"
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
    redirect(path + (error ? "?auth=error" : "?auth=sent"))
  }
  const password = String(form.get("password") ?? "")
  if (!password) redirect(path + "?auth=password")
  const { error } = await client.auth.signInWithPassword({ email, password })
  redirect(path + (error ? "?auth=error" : ""))
}

export async function signOut(form: FormData) {
  const client = await serverClient()
  if (client) await client.auth.signOut({ scope: "local" })
  redirect(destination(form.get("next")))
}
