import { NextResponse } from "next/server"
import { appUrl, destination } from "@/lib/supabase/config"
import { serverClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const next = destination(params.get("next"))
  const code = params.get("code")
  const client = await serverClient()
  const ok = code && client && !(await client.auth.exchangeCodeForSession(code)).error
  return NextResponse.redirect(new URL(next + (ok ? "" : "?auth=expired"), appUrl), {
    headers: { "Cache-Control": "private, no-store" },
  })
}
