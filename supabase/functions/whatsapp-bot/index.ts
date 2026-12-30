import { handle, type Rpc } from "./webhook.ts"
import { backend, drain } from "./service.ts"
import { usarWebPush } from "./dueno.ts"
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore: solo existe en Deno.
import webpush from "npm:web-push@3.6.7"

usarWebPush(webpush)

declare const EdgeRuntime: { waitUntil(task: Promise<void>): void }
const env = (name: string) => {
  const value = Deno.env.get(name)
  if (name === "EMAIL_PROVIDER") return value ?? ""
  if (!value) throw Error("Configuración incompleta")
  return value
}
const rpc: Rpc = async (name, args) => {
  const res = await backend(env)("/rest/v1/rpc/" + name, JSON.stringify(args))
  return res.status === 204 ? null : res.json()
}
Deno.serve(async (req: Request) => {
  try {
    return await handle(req, env, rpc, () =>
      EdgeRuntime.waitUntil(
        drain(env, rpc, req.headers.has("x-ticket")).catch(() =>
          console.error("No se pudo completar la cola"),
        ),
      ),
    )
  } catch {
    return new Response(null, { status: 503 })
  }
})
