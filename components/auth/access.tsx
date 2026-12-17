import { Recovery } from "./recovery"
import { limited } from "@/lib/password"
import Link from "next/link"
import { ArrowLeft, Mail } from "lucide-react"
import { Button } from "@/components/ui/button"
import { serverClient } from "@/lib/supabase/server"
import { signIn, signOut } from "@/app/auth/actions"

const notices: Record<string, string> = {
  limited,
  incorrect: "Datos incorrectos. Revisá el correo y la contraseña.",
  error: "No pudimos iniciar sesión. Revisá tus datos o volvé a intentar más tarde.",
  password: "Ingresá tu contraseña o pedí un enlace mágico.",
  sent: "Si tenés una cuenta, revisá tu correo y abrí el enlace en este navegador.",
  expired: "El enlace venció o es inválido. Pedí uno nuevo desde este navegador.",
}

export async function Access({
  path,
  notice,
}: {
  path: "/admin" | "/panel" | "/embajador"
  notice?: string
}) {
  const admin = path === "/admin"
  const client = await serverClient(true)
  const user = client && (await client.auth.getUser()).data.user
  const platform = user?.app_metadata.role === "superadmin"
  let allowed = platform
  if (client && user && !platform && path === "/panel") {
    const { data } = await client
      .from("members")
      .select("property_id")
      .eq("user_id", user.id)
      .limit(1)
    allowed = Boolean(data?.length)
  }
  const message = notice && Object.hasOwn(notices, notice) ? notices[notice] : null
  return (
    <section className="login-card mx-auto max-w-md rounded-lg bg-card border p-6 sm:p-9">
      <h1 className="text-2xl">
        {path === "/embajador"
          ? "Panel de embajador"
          : admin
            ? "Superadmin"
            : "Panel del alojamiento"}
      </h1>
      {user ? (
        <form action={signOut} className="my-6 space-y-5">
          <input type="hidden" name="next" value={path} />
          <p className="break-words">
            {allowed
              ? `Sesión iniciada como ${user.email}.`
              : "Tu cuenta no tiene acceso a esta sección."}
          </p>
          <Button variant="outline">Cerrar sesión</Button>
        </form>
      ) : (
        <form action={signIn} className="my-6 grid gap-4 text-sm">
          <input type="hidden" name="next" value={path} />
          <label>
            Correo electrónico
            <input
              className="mt-2 w-full rounded-xl border p-3"
              type="email"
              id="login-email"
              name="email"
              autoComplete="email"
              required
            />
          </label>
          <label>
            Contraseña
            <input
              className="mt-2 w-full rounded-xl border p-3"
              type="password"
              name="password"
              autoComplete="current-password"
            />
          </label>
          {message && (
            <p
              role="status"
              className={notice === "sent" ? "text-confirmed" : "text-destructive"}
            >
              {message}
            </p>
          )}
          {!client && <p>El acceso está pendiente de configuración.</p>}
          <Button disabled={!client} name="method" value="password">
            Iniciar sesión
          </Button>
          <Recovery login />
          <Button disabled={!client} name="method" value="magic" variant="outline">
            <Mail />
            Enviarme un enlace mágico
          </Button>
        </form>
      )}
      <Link className="inline-flex gap-2 items-center text-sm text-link" href="/">
        <ArrowLeft size={16} />
        Volvé al estado del sistema
      </Link>
    </section>
  )
}
