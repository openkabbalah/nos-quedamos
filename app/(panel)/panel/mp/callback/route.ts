import { owner, payments } from "@/lib/payments-server"
import { NextResponse, type NextRequest } from "next/server"
export async function GET(req: NextRequest) {
  const cookie = req.cookies.get("mp_oauth")
  const params = req.nextUrl.searchParams
  const code = params.get("code")
  if (!cookie || !code) return new Response("Autorización cancelada", { status: 400 })
  const { property, state, user, verifier } = JSON.parse(cookie.value)
  if (
    !state ||
    params.get("state") !== state ||
    (await owner(property))?.user.id !== user ||
    !user
  )
    return new Response("Autorización inválida", { status: 403 })
  const destination = new URL("/panel/comunicaciones", process.env.NEXT_PUBLIC_APP_URL)
  destination.searchParams.set("p", property)
  try {
    await payments({ action: "connect", property, code, verifier })
  } catch {
    destination.searchParams.set("error", "1")
  }
  const response = NextResponse.redirect(destination)
  response.cookies.set("mp_oauth", "", { path: "/panel/mp/callback", maxAge: 0 })
  return response
}
