"use client"
import { useState, useEffect } from "react"
import { requestReset } from "@/app/auth/actions"
import { Button } from "@/components/ui/button"

export function Recovery({
  login = false,
  invite = false,
}: {
  login?: boolean
  invite?: boolean
}) {
  const [message, setMessage] = useState("")
  const [seconds, setSeconds] = useState(0)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    function tick() {
      setSeconds(
        Math.max(
          0,
          Math.ceil((Number(sessionStorage.getItem("reset-until")) - Date.now()) / 1000),
        ),
      )
    }
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [])
  async function send(input: HTMLInputElement) {
    if (!input.reportValidity() || seconds || busy) return
    setBusy(true)
    try {
      setMessage(await requestReset(input.value))
      setSeconds(60)
      sessionStorage.setItem("reset-until", String(Date.now() + 60000))
    } catch {
      setMessage("No pudimos enviar el pedido. Volvé a intentar.")
    } finally {
      setBusy(false)
    }
  }
  const label = login
    ? "Olvidé mi contraseña"
    : invite
      ? "Definir mi contraseña"
      : "Pedir otro enlace"
  const button = (
    <Button
      type={login ? "button" : "submit"}
      variant={login ? "outline" : "default"}
      disabled={busy || seconds > 0}
      onClick={
        login
          ? () => send(document.querySelector<HTMLInputElement>("#login-email")!)
          : undefined
      }
    >
      {busy ? "Enviando…" : label}
      {seconds > 0 && " (" + seconds + " s)"}
    </Button>
  )
  const status = message && <p role="status">{message}</p>
  return login ? (
    <>
      {button}
      {status}
    </>
  ) : (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        void send(e.currentTarget.elements.namedItem("email") as HTMLInputElement)
      }}
    >
      <label>
        Correo electrónico
        <input
          type="email"
          autoComplete="email"
          className="mt-2 w-full rounded-xl border p-3"
          name="email"
          required
        />
      </label>
      {button}
      {status}
    </form>
  )
}
