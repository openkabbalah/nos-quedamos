import { contactoWhatsApp } from "@/lib/contacto"
import { serverClient } from "@/lib/supabase/server"
import { supabaseUrl, publishableKey } from "@/lib/supabase/config"
import { localDate } from "@/lib/dates"
import { Panel } from "@/components/panel/panel"
import { Shell } from "@/components/shell"
import { Access } from "@/components/auth/access"
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ auth?: string }>
}) {
  const client = await serverClient(true)
  const user = client && (await client.auth.getUser()).data.user
  if (client && user && supabaseUrl && publishableKey) {
    const { error: inviteError } = await client.rpc("accept_team")
    if (inviteError) throw Error("No se pudieron consultar las invitaciones.")
    const { data, error } = await client.rpc("panel_properties")
    if (error) throw Error("Error al consultar tus alojamientos.")
    const { data: seen } = await client.rpc("panel_guia", { marca: "" })
    if (data?.length)
      return (
        <Panel
          whatsapp={contactoWhatsApp}
          properties={data}
          seen={seen ?? ["saltar"]}
          email={user.email ?? ""}
          today={localDate(new Date())}
          url={supabaseUrl}
          anonKey={publishableKey}
          vapid={process.env.VAPID_PUBLIC_KEY}
        />
      )
  }
  return (
    <Shell>
      <Access path="/panel" notice={(await searchParams).auth} />
    </Shell>
  )
}
