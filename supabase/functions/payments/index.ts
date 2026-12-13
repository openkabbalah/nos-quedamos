import { handle } from "./service.ts"

Deno.serve((request) =>
  handle(request, (name) => {
    const value = Deno.env.get(name)
    if (!value) throw Error("Falta configurar " + name)
    return value
  }),
)
