import { serverClient } from "@/lib/supabase/server"
import { mp4Header, validVideo, videoError } from "@/lib/property-media"

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const size = Number(request.headers.get("content-length"))
  if (!request.body || !validVideo(request.headers.get("content-type") || "", size))
    return new Response(videoError, { status: 400 })
  const client = await serverClient()
  if (!client || !/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 403 })
  const { data } = await client.rpc("panel_properties")
  if (!data?.some((p: { id: string; role: string }) => p.id === id && p.role === "owner"))
    return new Response(null, { status: 403 })

  // Pasamos el cuerpo a Storage sin mantener el video entero en memoria.
  const reader = request.body.getReader()
  const start: Uint8Array[] = []
  let received = 0
  const header = new Uint8Array(12)
  while (received < header.length) {
    const { value, done } = await reader.read()
    if (done) return new Response(videoError, { status: 400 })
    header.set(value.subarray(0, 12 - received), received)
    start.push(value)
    received += value.length
  }
  if (!mp4Header(header) || received > size) {
    await reader.cancel()
    return new Response(videoError, { status: 400 })
  }
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of start) controller.enqueue(chunk)
    },
    async pull(controller) {
      const { value, done } = await reader.read()
      if (done) {
        if (received !== size) throw Error(videoError)
        controller.close()
        return
      }
      received += value.length
      if (received > size) {
        await reader.cancel()
        throw Error(videoError)
      }
      controller.enqueue(value)
    },
    cancel() {
      return reader.cancel()
    },
  })
  const bucket = client.storage.from("property-videos")
  const path = id + "/video.mp4"
  const { error } = await bucket.upload(path, stream, {
    contentType: "video/mp4",
    upsert: true,
    cacheControl: "0",
  })
  if (error) return new Response(null, { status: 502 })
  return Response.json({ url: bucket.getPublicUrl(path).data.publicUrl + "?v=" + Date.now() })
}
