import { serverClient } from "@/lib/supabase/server"
import { exportRows } from "@/lib/referrals"
export async function GET(req: Request) {
  const month = new URL(req.url).searchParams.get("month") ?? ""
  if (!/^\d{4}-(0[1-9]|1[012])$/.test(month)) return new Response(null, { status: 400 })
  const client = await serverClient(true)
  if (!client) return new Response(null, { status: 403 })
  const { data, error } = await client.rpc("referral_dashboard", { scope: "admin", p: null })
  if (error || !data) return new Response(null, { status: 403 })
  return new Response(exportRows(data, month), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Disposition": "attachment; filename=referidos-" + month + ".csv",
    },
  })
}
