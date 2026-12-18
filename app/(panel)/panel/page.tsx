import { serverClient } from "@/lib/supabase/server"
import { supabaseUrl, publishableKey } from "@/lib/supabase/config"
import { localDate } from "@/lib/dates"
import { Panel } from "@/components/panel/panel"
import { Shell } from "@/components/shell"
import { Access } from "@/components/auth/access"
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ auth?: string; p?: string; unidad?: string; fecha?: string }>
}) {
  const client = await serverClient(true)
  const user = client && (await client.auth.getUser()).data.user
  if (client && user && supabaseUrl && publishableKey) {
    const { error: inviteError } = await client.rpc("accept_team")
    if (inviteError) throw Error("No se pudieron consultar las invitaciones.")
    const { data, error } = await client.rpc("panel_properties")
    if (error) throw Error("Error al consultar tus alojamientos.")
    const { p, unidad, fecha } = await searchParams
    const today = localDate(new Date())
    const review =
      typeof p === "string" &&
      typeof unidad === "string" &&
      typeof fecha === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(fecha) &&
      Math.abs(Date.parse(fecha) - Date.parse(today)) < 36500 * 86400000 &&
      new Date(fecha).toISOString().startsWith(fecha)
        ? { p, unit: unidad, day: fecha }
        : undefined
    if (data?.length)
      return (
        <Panel
          properties={data}
          email={user.email ?? ""}
          today={today}
          review={review}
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
