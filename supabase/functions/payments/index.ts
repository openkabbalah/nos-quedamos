import { handle, PaymentError } from "./service.ts"

Deno.serve((request) =>
  handle(request, (name) => {
    const value = Deno.env.get(name)
    if (name === "EMAIL_PROVIDER") return value || "resend"
    if (!value) throw new PaymentError("Falta configurar " + name)
    return value
  }),
)
