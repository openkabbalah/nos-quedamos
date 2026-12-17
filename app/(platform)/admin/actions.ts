"use server"
import { redirect } from "next/navigation"
import { backend, rpc } from "@/lib/booking-server"
import { appUrl } from "@/lib/supabase/config"
import { serverClient } from "@/lib/supabase/server"
import { importDemo, removePhotos } from "@/lib/platform/demos"
import { parse } from "@/lib/platform/csv"
import { subscribe } from "@/lib/platform/billing"

export async function manage(form: FormData) {
  const client = await serverClient()
  if (!client || (await client.auth.getUser()).data.user?.app_metadata.role !== "superadmin")
    redirect("/admin")
  const value = (k: string) => String(form.get(k) ?? "").trim()
  const op = value("op"),
    p = value("p")
  const referral = {
    ref: value("ref"),
    request: value("request"),
    holder: value("holder"),
    cuit: value("cuit"),
  }
  let result = "ok"
  try {
    if (op === "demo") await importDemo(value("payload"))
    else if (op === "photos") await importDemo("", value("token"))
    else if (op === "delete-demo") {
      if (!form.has("confirm")) throw Error()
      await rpc("remove_demo", { p })
      await removePhotos(p)
      await rpc("demo_jobs", { done: p })
    } else if (op === "activate") {
      const email = value("email").toLowerCase()
      const { error } = await client.rpc("platform_admin", {
        op,
        p,
        payload: { ...referral, email, phone: value("phone"), addon: form.has("addon") },
      })
      if (error) throw error
      try {
        await invite(email)
      } catch {
        result = "pending"
      }
    } else if (op === "configure") {
      const { error } = await client.rpc("platform_admin", {
        op,
        p,
        payload: {
          email: value("email"),
          addon: form.has("addon"),
          plan: value("plan"),
        },
      })
      if (error) throw error
    } else if (op === "subscribe") await subscribe(p)
    else if (op === "invite") {
      const { data } = await client.rpc("platform_admin", { op: "list", p: null, payload: {} })
      const email = data.find((x: { id: string }) => x.id === p)?.email
      if (!email) throw Error()
      const { error } = await client.rpc("save_setting", {
        section: "team_invites",
        p,
        item: null,
        fields: { role: "owner", email },
        removing: false,
      })
      if (error) throw error
      await invite(email)
    } else {
      const file = form.get("csv")
      if (!(file instanceof File) || file.size > 2000000) throw Error()
      const email = value("email").toLowerCase()
      const payload =
        op === "create"
          ? {
              ...referral,
              name: value("name"),
              location: value("location"),
              slug: value("slug"),
              addon: form.has("addon"),
              plan: value("plan"),
              email,
              units: file.size ? parse(await file.text(), true) : [],
            }
          : { rows: parse(await file.text()) }
      const { error } = await client.rpc("platform_admin", { op, p: p || null, payload })
      if (error) throw error
      if (op === "create")
        try {
          await invite(email)
        } catch {
          result = "pending"
        }
    }
  } catch {
    result = "error"
  }
  redirect("/admin?result=" + result)
}
async function invite(email: string) {
  const auth = backend().auth,
    redirectTo = appUrl + "/auth/invitacion"
  const { error } = await auth.admin.inviteUserByEmail(email, { redirectTo })
  if (
    error &&
    (
      await auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false, emailRedirectTo: redirectTo },
      })
    ).error
  )
    throw Error()
}
