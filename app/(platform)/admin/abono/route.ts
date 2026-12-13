import { reconcile } from "@/lib/platform/billing"
export async function POST(req: Request) {
  const url = new URL(req.url)
  const id = url.searchParams.get("data.id") ?? ""
  const signature: Record<string, string> = Object.fromEntries(
    (req.headers.get("x-signature") ?? "").split(",").map((v) => v.trim().split("=")),
  )
  const request = req.headers.get("x-request-id")
  const secret = process.env.PLATFORM_MP_WEBHOOK_SECRET
  if (
    !secret ||
    !request ||
    !/^\d+$/.test(id) ||
    !/^\d+$/.test(signature.ts) ||
    !/^[a-f0-9]{64}$/.test(signature.v1)
  )
    return new Response(null, { status: 401 })
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  )
  const valid = await crypto.subtle.verify(
    "HMAC",
    key,
    Uint8Array.from(signature.v1.match(/../g)!, (v) => parseInt(v, 16)),
    enc.encode("id:" + id + ";request-id:" + request + ";ts:" + signature.ts + ";"),
  )
  if (!valid) return new Response(null, { status: 401 })
  if (url.searchParams.get("type") === "subscription_authorized_payment") await reconcile(id)
  return new Response(null, { status: 200 })
}
