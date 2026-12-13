import { backend } from "@/lib/booking-server"
import { redirect } from "next/navigation"
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { data: w } = await backend()
    .from("waitlist")
    .select("*,properties(slug)")
    .eq("invitation", (await params).token)
    .gt("notified_at", new Date(Date.now() - 7200000).toISOString())
    .single()
  if (!w) return new Response("El enlace venció", { status: 410 })
  redirect(
    "/" +
      w.properties.slug +
      "?desde=" +
      w.check_in +
      "&hasta=" +
      w.check_out +
      "&personas=" +
      w.guests,
  )
}
