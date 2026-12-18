import { serverClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
export async function admin() {
  const client = await serverClient(true)
  if (!client || (await client.auth.getUser()).data.user?.app_metadata.role !== "superadmin")
    redirect("/admin")
  return client
}
