"use client"
import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Mail } from "lucide-react"
import { createBrowserClient } from "@supabase/ssr"
import { Panel } from "./panel"
import { Shell } from "@/components/shell"
import { Recovery } from "@/components/auth/recovery"
import { Button } from "@/components/ui/button"
import { notices } from "@/lib/access-notices"
import { rateLimited } from "@/lib/password"
import { publishableKey, supabaseUrl, appUrl } from "@/lib/supabase/config"
import { localDate } from "@/lib/dates"
import type { Property } from "@/lib/panel"

// El panel arranca en el navegador para no gastar CPU del Worker en cada visita.
// Los permisos los siguen validando las funciones de la base con la sesión del usuario.
type State =
  | { step: "loading" }
  | { step: "failed" }
  | { step: "login" }
  | { step: "denied"; email: string; superadmin: boolean }
  | { step: "panel"; email: string; properties: Property[]; seen: string[] }

const browser = () => createBrowserClient(supabaseUrl!, publishableKey!)

export function PanelStart({ whatsapp, vapid }: { whatsapp: string; vapid: string }) {
  const [state, setState] = useState<State>({ step: "loading" })
  const load = useCallback(async () => {
    try {
      const client = browser()
      const { data: session } = await client.auth.getSession()
      if (!session.session) return setState({ step: "login" })
      const { data: auth, error: authError } = await client.auth.getUser()
      if (authError && authError.status !== 401 && authError.status !== 403) throw authError
      const user = auth.user
      if (!user) return setState({ step: "login" })
      const invite = await client.rpc("accept_team")
      if (invite.error) throw invite.error
      const { data, error } = await client.rpc("panel_properties")
      if (error) throw error
      const email = user.email ?? ""
      if (!data?.length)
        return setState({
          step: "denied",
          email,
          superadmin: user.app_metadata.role === "superadmin",
        })
      const { data: seen } = await client.rpc("panel_guia", { marca: "" })
      setState({
        step: "panel",
        email,
        properties: data as Property[],
        seen: (seen as string[] | null) ?? ["saltar"],
      })
    } catch {
      // Un refresco posterior que falla no saca al usuario del panel.
      setState((current) => (current.step === "panel" ? current : { step: "failed" }))
    }
  }, [])
  useEffect(() => {
    queueMicrotask(load)
    window.addEventListener("nq:properties", load)
    return () => window.removeEventListener("nq:properties", load)
  }, [load])

  if (state.step === "panel")
    return (
      <Panel
        whatsapp={whatsapp}
        properties={state.properties}
        seen={state.seen}
        email={state.email}
        today={localDate(new Date())}
        url={supabaseUrl!}
        anonKey={publishableKey!}
        vapid={vapid}
      />
    )
  return (
    <Shell>
      {state.step === "loading" ? (
        <p role="status" className="text-center text-muted-foreground">
          Cargando tu panel…
        </p>
      ) : state.step === "failed" ? (
        <div className="text-center">
          <p role="alert">No pudimos cargar el panel. Revisá tu conexión.</p>
          <Button className="mt-4" onClick={() => location.reload()}>
            Reintentar
          </Button>
        </div>
      ) : (
        <Login state={state} />
      )}
    </Shell>
  )
}

function Login({ state }: { state: Extract<State, { step: "login" | "denied" }> }) {
  const [notice, setNotice] = useState(
    () => new URLSearchParams(location.search).get("auth") ?? "",
  )
  const [busy, setBusy] = useState(false)
  const message = Object.hasOwn(notices, notice) ? notices[notice] : null

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement
    const form = new FormData(event.currentTarget)
    const email = String(form.get("email") ?? "").trim()
    const password = String(form.get("password") ?? "")
    const magic = submitter?.value === "magic"
    if (!magic && !password) return setNotice("password")
    setBusy(true)
    try {
      if (magic) {
        const callback = new URL("/auth/callback", appUrl)
        callback.searchParams.set("next", "/panel")
        const { error } = await browser().auth.signInWithOtp({
          email,
          options: { shouldCreateUser: false, emailRedirectTo: callback.href },
        })
        setNotice(rateLimited(error) ? "limited" : "sent")
      } else {
        const { error } = await browser().auth.signInWithPassword({ email, password })
        if (!error) return location.replace("/panel")
        setNotice(
          rateLimited(error)
            ? "limited"
            : error.code === "invalid_credentials"
              ? "incorrect"
              : "error",
        )
      }
    } catch {
      setNotice("error")
    }
    setBusy(false)
  }

  return (
    <section className="login-card mx-auto max-w-md rounded-lg bg-card border p-6 sm:p-9">
      <h1 className="text-2xl">Panel del alojamiento</h1>
      {state.step === "denied" ? (
        <div className="my-6 space-y-5">
          <p className="break-words">
            {state.superadmin
              ? `Sesión iniciada como ${state.email}.`
              : "Tu cuenta no tiene acceso a esta sección."}
          </p>
          <Button
            variant="outline"
            onClick={async () => {
              await browser().auth.signOut({ scope: "local" })
              location.replace("/panel")
            }}
          >
            Cerrar sesión
          </Button>
        </div>
      ) : (
        <form onSubmit={signIn} className="my-6 grid gap-4 text-sm">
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
          <Button disabled={busy} name="method" value="password">
            Iniciar sesión
          </Button>
          <Recovery login />
          <Button disabled={busy} name="method" value="magic" variant="outline">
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
