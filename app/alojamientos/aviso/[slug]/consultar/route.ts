import { NextRequest, NextResponse } from "next/server"
import { published, hash } from "../../../server"
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  if (req.headers.get("sec-fetch-site") === "cross-site")
    return new Response(null, { status: 403 })
  const { slug } = await params
  const id = req.cookies.get("nq_consulta")?.value || crypto.randomUUID()
  const p = await published(slug, await hash(slug + ":" + id))
  if (!p) return new Response(null, { status: 404 })
  const response = NextResponse.redirect("https://wa.me/" + p.whatsapp, 303)
  response.cookies.set("nq_consulta", id, {
    httpOnly: true,
    secure: req.nextUrl.protocol === "https:",
    sameSite: "lax",
    path: "/alojamientos",
    maxAge: 31 * 86400,
  })
  return response
}
