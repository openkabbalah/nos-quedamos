"use server"
import { redirect } from "next/navigation"
import { backend } from "@/lib/booking-server"
import { appUrl } from "@/lib/supabase/config"
import { serverClient } from "@/lib/supabase/server"
import { cents, parse } from "@/lib/platform/csv"
import { subscribe } from "@/lib/platform/billing"

export async function manage(form: FormData) {
  const client = await serverClient()
  if (!client || (await client.auth.getUser()).data.user?.app_metadata.role !== "superadmin")
    redirect("/admin")
  const value = (k: string) => String(form.get(k) ?? "").trim()
  const op = value("op"),
    p = value("p")
  let result = "ok"
  try {
    if (op === "configure") {
      const { error } = await client.rpc("platform_admin", {
        op,
        p,
        payload: {
          email: value("email"),
          monthly: cents(value("monthly")),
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
              name: value("name"),
              location: value("location"),
              slug: value("slug"),
              monthly: cents(value("monthly")),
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
