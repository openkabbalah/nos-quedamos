import "server-only"
import { serverClient } from "./supabase/server"

export async function owner(property: string) {
  const client = await serverClient(true)
  if (!client) return null
  const {
    data: { user },
  } = await client.auth.getUser()
  if (!user) return null
  const { data } = await client.rpc("panel_properties")
  if (
    !data?.some(
      (row: { id: string; role: string }) => row.id === property && row.role === "owner",
    )
  )
    return null
  return { client, user }
}

export async function payments(input: Record<string, unknown>) {
  const secret = process.env.PAYMENTS_INTERNAL
  if (!secret) throw Error("Falta configurar pagos")
  const response = await fetch(
    process.env.NEXT_PUBLIC_SUPABASE_URL + "/functions/v1/payments",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-internal": secret },
      body: JSON.stringify(input),
    },
  )
  if (!response.ok) throw Error("No pudimos procesar el pago")
  return response.json()
}
