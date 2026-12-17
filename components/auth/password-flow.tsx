"use client"
import { createBrowserClient, parseCookieHeader } from "@supabase/ssr"
import Link from "next/link"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { destination } from "@/lib/supabase/config"
import { limited, passwordError, rateLimited } from "@/lib/password"
import { Recovery } from "./recovery"

// El verificador PKCE puede venir de una acción SSR. Aislamos la sesión
// del enlace hasta guardar la clave, incluso si ya había otra cuenta abierta.
function temporary(url: string, key: string) {
  const verifier = parseCookieHeader(document.cookie).find(
    (c) =>
      c.name === "sb-" + new URL(url).hostname.split(".")[0] + "-auth-token-code-verifier",
  )
  const storageKey = "nq-" + crypto.randomUUID()
  const jar = new Map<string, string>()
  if (verifier) jar.set(storageKey + "-code-verifier", verifier.value)
  return createBrowserClient(url, key, {
    isSingleton: false,
    auth: { storageKey, autoRefreshToken: false, detectSessionInUrl: false },
    cookies: {
      getAll: () => Array.from(jar, ([name, value]) => ({ name, value })),
      setAll: (entries) => {
        for (const { name, value } of entries) jar.set(name, value)
      },
    },
  })
}

type Mode = "invite" | "recovery" | "magiclink" | "change"
export function PasswordFlow({
  mode,
  url,
  apiKey,
  userId,
}: {
  mode: Mode
  url: string
  apiKey: string
  userId?: string
}) {
  const [step, setStep] = useState<"loading" | "invalid" | "continue" | "password">(
    mode === "change" ? "password" : "loading",
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [next, setNext] = useState("/panel")
  const session = useRef<ReturnType<typeof temporary> | null>(null)
  const link = useRef({ hash: "", code: "", magic: false })
  const change = mode === "change"
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const query = new URLSearchParams(location.search)
      setNext(destination(query.get("next")))
      if (change || link.current.hash || link.current.code) return
      const fragment = new URLSearchParams(location.hash.slice(1))
      const hash = fragment.get("token_hash") || query.get("token_hash") || ""
      const code = query.get("code") || ""
      link.current = { hash, code, magic: fragment.get("type") === "magiclink" }
      history.replaceState(
        null,
        "",
        location.pathname + "?next=" + destination(query.get("next")),
      )
      setStep(hash || code ? "continue" : "invalid")
    })
    return () => cancelAnimationFrame(frame)
  }, [change])

  async function finish(client: ReturnType<typeof temporary>) {
    const {
      data: { session: active },
    } = await client.auth.getSession()
    if (!active) throw Error()
    const browser = createBrowserClient(url, apiKey, { auth: { detectSessionInUrl: false } })
    const { data, error } = await browser.auth.setSession({
      access_token: active.access_token,
      refresh_token: active.refresh_token,
    })
    if (error || !data.user) throw Error()
    let target = next
    if (mode === "recovery") {
      target = data.user.app_metadata.role === "superadmin" ? "/admin" : "/panel"
      if (target === "/panel" && !(await browser.rpc("panel_properties")).data?.length) {
        const { data: ambassador } = await browser.rpc("referral_dashboard", {
          scope: "ambassador",
          p: null,
        })
        if (ambassador) target = "/embajador"
      }
    }
    location.replace(target)
  }

  async function accept() {
    if (change || busy) return
    setBusy(true)
    setError("")
    try {
      const client = temporary(url, apiKey)
      const { hash, code, magic } = link.current
      const { data, error } = hash
        ? await client.auth.verifyOtp({
            token_hash: hash,
            type: mode === "invite" && magic ? "magiclink" : mode,
          })
        : await client.auth.exchangeCodeForSession(code)
      if (rateLimited(error)) return setError(limited)
      if (error || !data.session) return setStep("invalid")
      session.current = client
      if (mode === "magiclink") await finish(client)
      else setStep("password")
    } catch {
      setStep("invalid")
    } finally {
      setBusy(false)
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const password = String(form.get("password"))
    const issue = passwordError(password, String(form.get("confirm")))
    if (issue) return setError(issue)
    setBusy(true)
    setError("")
    try {
      const current = String(form.get("current") ?? "")
      const client = change ? temporary(url, apiKey) : session.current
      if (!client) return setStep("invalid")
      if (change) {
        const {
          data: { user },
        } = await createBrowserClient(url, apiKey).auth.getUser()
        if (!user?.email || user.id !== userId)
          return setError("La sesión cambió. Volvé a iniciar sesión.")
        const { data, error } = await client.auth.signInWithPassword({
          email: user.email,
          password: current,
        })
        if (rateLimited(error)) return setError(limited)
        if (error || data.user?.id !== userId)
          return setError("La contraseña actual es incorrecta.")
      }
      const { error } = await client.auth.updateUser(
        change ? { password, current_password: current } : { password },
      )
      if (rateLimited(error)) return setError(limited)
      if (error?.status === 401 && !change) return setStep("invalid")
      if (error)
        return setError(
          error.code === "same_password"
            ? "Elegí una contraseña diferente de la actual."
            : "No pudimos guardar la contraseña. Probá con una clave más segura o pedí otro enlace.",
        )
      await finish(client)
    } catch {
      setError(
        "No pudimos completar el acceso. Intentá iniciar sesión con tu nueva contraseña.",
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="mx-auto mt-12 max-w-md space-y-5 rounded-2xl border bg-card p-6 shadow-sm">
      <h1 className="text-2xl font-bold">
        {
          {
            invite: "Invitación al equipo",
            magiclink: "Iniciar sesión",
            recovery: "Restablecer contraseña",
            change: "Cambiar contraseña",
          }[mode]
        }
      </h1>
      {step === "invalid" && (
        <>
          <p role="alert">
            {mode === "invite"
              ? "Tu invitación ya fue usada o venció"
              : "El enlace ya fue usado o venció."}
          </p>
          {mode !== "magiclink" && <Recovery invite={mode === "invite"} />}
        </>
      )}
      {step === "continue" && (
        <>
          <p>Continuá solo si esperabas este correo de Nos Quedamos.</p>
          <Button disabled={busy} onClick={accept}>
            {busy ? "Verificando…" : "Continuar"}
          </Button>
        </>
      )}
      {step === "password" && (
        <form method="post" onSubmit={save} className="grid gap-4">
          {!change && <p>Definí tu contraseña para ingresar.</p>}
          {change && <Field name="current" label="Contraseña actual" />}
          <Field name="password" label="Nueva contraseña" />
          <p className="text-sm">Usá al menos 10 caracteres y evitá contraseñas comunes.</p>
          <Field name="confirm" label="Confirmar nueva contraseña" />
          <Button disabled={busy}>{busy ? "Guardando…" : "Guardar contraseña"}</Button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <Link href={next} className="inline-block text-sm underline">
        {change ? "Volver" : "Volver al inicio de sesión"}
      </Link>
    </main>
  )
}
function Field({ name, label }: { name: string; label: string }) {
  return (
    <label>
      {label}
      <input
        className="mt-2 w-full rounded-xl border p-3"
        type="password"
        required
        minLength={name === "current" ? 1 : 10}
        name={name}
        autoComplete={name === "current" ? "current-password" : "new-password"}
      />
    </label>
  )
}
