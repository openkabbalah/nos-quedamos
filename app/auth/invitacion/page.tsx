"use client"
import Link from "next/link"
import { useState } from "react"
import { createBrowserClient } from "@supabase/ssr"
import { supabaseUrl, publishableKey } from "@/lib/supabase/config"
import { Button } from "@/components/ui/button"

export default function Invitation() {
  const [failed, fail] = useState(false)
  async function accept() {
    const params = new URLSearchParams(location.hash.slice(1))
    const access_token = params.get("access_token"),
      refresh_token = params.get("refresh_token")
    if (!access_token || !refresh_token || !supabaseUrl || !publishableKey) return fail(true)
    const client = createBrowserClient(supabaseUrl, publishableKey, {
      auth: { detectSessionInUrl: false },
    })
    const { error } = await client.auth.setSession({ access_token, refresh_token })
    if (error) return fail(true)
    location.replace(
      new URLSearchParams(location.search).get("next") === "/embajador"
        ? "/embajador"
        : "/panel",
    )
  }
  return (
    <main className="mx-auto mt-24 max-w-sm space-y-5 rounded-xl border bg-white p-6">
      <h1>Invitación al equipo</h1>
      {failed ? (
        <Link href="/panel">El enlace venció. Pedí un enlace nuevo en el panel.</Link>
      ) : (
        <Button onClick={accept}>Aceptar e ingresar al panel</Button>
      )}
    </main>
  )
}
