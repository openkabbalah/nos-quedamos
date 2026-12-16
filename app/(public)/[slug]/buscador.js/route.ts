import { guestTheme } from "@/lib/guest-theme"
import { getProperty } from "@/lib/booking-server"
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const p = await getProperty((await params).slug)
  if (!p) return new Response(null, { status: 404 })
  const theme = guestTheme(p) as Record<string, string>
  return new Response(
    `(()=>{
 const script=document.currentScript,form=document.createElement("form")
 form.action=new URL(".",script.src).href
 form.target="_blank"
 form.style.cssText="display:flex;flex-wrap:wrap;align-items:end;gap:12px;padding:16px;border-radius:14px;background:${theme["--stay-bg"]};color:#111111"
 form.innerHTML='<label>Llegada<br><input required type="date" name="desde"></label><label>Salida<br><input required type="date" name="hasta"></label><label>Huéspedes<br><input type="number" name="personas" min="1" max="100" value="2"></label><button style="padding:12px;border:0;border-radius:10px;color:${theme["--primary-foreground"]};background:${theme["--primary"]}">Consultar disponibilidad</button>'
 script.after(form)
 })()`,
    { headers: { "Content-Type": "application/javascript" } },
  )
}
