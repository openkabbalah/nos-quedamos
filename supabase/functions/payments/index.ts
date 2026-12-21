import { handle, PaymentError } from "./service.ts"

Deno.serve((request) =>
  handle(request, (name) => {
    const value = Deno.env.get(name)
    if (name === "MP_API") return value ?? "preferences"
    if (name === "EMAIL_PROVIDER") return value ?? ""
    if (!value) throw new PaymentError("Falta configurar " + name)
    return value
  }),
)
