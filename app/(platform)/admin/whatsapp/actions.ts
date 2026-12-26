"use server"
import { redirect } from "next/navigation"
import { serverClient } from "@/lib/supabase/server"
import { createTemplate, sendMessage, waConfig } from "@/lib/whatsapp-cloud"

async function run(ok: string, action: () => Promise<unknown>) {
  const client = await serverClient()
  if (!client || (await client.auth.getUser()).data.user?.app_metadata.role !== "superadmin")
    redirect("/admin")
  let query = "ok=" + ok
  try {
    await action()
  } catch (error) {
    query = "error=" + encodeURIComponent(error instanceof Error ? error.message : "Error")
  }
  redirect("/admin/whatsapp?" + query)
}

function config() {
  const value = waConfig(process.env)
  if (!value) throw Error("Faltan las claves de la app omnicanal.")
  return value
}

export async function send(form: FormData) {
  await run("sent", () =>
    sendMessage(config(), String(form.get("to") ?? ""), String(form.get("text") ?? "")),
  )
}

export async function create(form: FormData) {
  await run("created", () =>
    createTemplate(
      config(),
      String(form.get("name") ?? "").trim(),
      String(form.get("language") ?? ""),
      String(form.get("text") ?? ""),
    ),
  )
}
