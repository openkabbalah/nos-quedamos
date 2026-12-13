import { backend } from "@/lib/booking-server"
import { PDFDocument, rgb } from "pdf-lib"
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { data: v } = await backend()
    .from("vouchers")
    .select("*,properties(name)")
    .eq("pdf", (await params).token)
    .not("payment", "is", null)
    .single()
  if (!v) return new Response(null, { status: 404 })
  const doc = await PDFDocument.create(),
    page = doc.addPage([600, 320])
  page.drawRectangle({ x: 0, y: 0, width: 600, height: 320, color: rgb(0.16, 0.34, 0.28) })
  const lines = [
    "UNA ESCAPADA PARA VOS",
    v.properties.name,
    "Para " + v.recipient,
    "$ " + (v.amount / 100).toLocaleString("es-AR"),
    v.code,
    "Usá este código para pagar la seña de tu reserva.",
  ]
  lines.forEach((line, i) =>
    page.drawText(
      String(line)
        .replace(/[^ -~À-ÿ]/g, "")
        .slice(0, 64),
      { x: 32, y: 270 - i * 44, size: i === 3 ? 26 : 14, color: rgb(1, 0.98, 0.91) },
    ),
  )
  return new Response(new Uint8Array(await doc.save()), {
    headers: { "Content-Type": "application/pdf", "Cache-Control": "private, no-store" },
  })
}
