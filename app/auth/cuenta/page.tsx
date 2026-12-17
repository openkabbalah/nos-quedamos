import { FlowPage } from "@/components/auth/flow-page"
import { serverClient } from "@/lib/supabase/server"
import { destination } from "@/lib/supabase/config"
import { redirect } from "next/navigation"
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const client = await serverClient(true)
  const user = client && (await client.auth.getUser()).data.user
  if (!user) redirect(destination((await searchParams).next))
  return <FlowPage mode="change" userId={user.id} />
}
