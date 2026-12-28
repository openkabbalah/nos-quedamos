import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { publishableKey, supabaseUrl } from "@/lib/supabase/config"

async function available(candidate: string) {
  if (!supabaseUrl || !publishableKey) return false
  try {
    const result = await fetch(supabaseUrl + "/rest/v1/rpc/referral_available", {
      method: "POST",
      headers: { apikey: publishableKey, "Content-Type": "application/json" },
      redirect: "error",
      body: JSON.stringify({ candidate }),
      signal: AbortSignal.timeout(2500),
    })
    return result.ok && (await result.json()) === true
  } catch {
    return false
  }
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request })
  const path = request.nextUrl.pathname
  if (
    ["/", "/registro", "/alojamientos", "/alojamientos/publicar", "/embajadores"].includes(
      path,
    )
  ) {
    const ref = request.nextUrl.searchParams.get("ref")?.trim().toUpperCase()
    const saved = request.cookies.get("nq_ref")?.value
    // Gana la primera recomendación, salvo que ese código ya no sirva.
    if (
      ref &&
      ref !== saved &&
      /^[A-Z0-9_-]{3,40}$/.test(ref) &&
      (await available(ref)) &&
      !(saved && (await available(saved)))
    ) {
      response.cookies.set("nq_ref", ref, {
        maxAge: 60 * 86400,
        httpOnly: true,
        path: "/",
        sameSite: "lax",
        secure: request.nextUrl.protocol === "https:",
      })
    }
    return response
  }
  if (!supabaseUrl || !publishableKey) return response
  const client = createServerClient(supabaseUrl, publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values, headers) {
        for (const { name, value } of values) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of values)
          response.cookies.set(name, value, options)
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value)
      },
    },
  })
  await client.auth.getClaims()
  return response
}
export const config = {
  matcher: [
    "/auth/cuenta",
    "/",
    "/registro",
    "/embajadores",
    "/alojamientos",
    "/alojamientos/publicar",
    "/embajador",
    // /panel es una página estática: la sesión la resuelve el navegador.
    "/panel/:path+",
    "/admin/:path*",
  ],
}
