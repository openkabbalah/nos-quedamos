import { getProperty } from "@/lib/booking-server"
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const p = await getProperty((await params).slug)
  if (!p) return new Response(null, { status: 404 })
  const color = /^#[a-f0-9]{6}$/i.test(p.color) ? p.color : "#2F5D4E"
  return new Response(
    `(()=>{
 const script=document.currentScript,form=document.createElement("form")
 form.action=new URL(".",script.src).href
 form.target="_blank"
 form.style.cssText="display:flex;flex-wrap:wrap;align-items:end;gap:12px;padding:16px;border-radius:14px;background:#F6F2EA;color:#1F2421"
 form.innerHTML='<label>Llegada<br><input required type="date" name="desde"></label><label>Salida<br><input required type="date" name="hasta"></label><label>Huéspedes<br><input type="number" name="personas" min="1" max="100" value="2"></label><button style="padding:12px;border:0;border-radius:10px;color:white;background:${color}">Consultar disponibilidad</button>'
 script.after(form)
 })()`,
    { headers: { "Content-Type": "application/javascript" } },
  )
}
