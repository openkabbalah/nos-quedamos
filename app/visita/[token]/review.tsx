"use client"
import { useState } from "react"
import { Star, Check, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"

export function ReviewForm({
  name,
  guest,
  submit,
}: {
  name: string
  guest: string
  submit: (rating: number, feedback: string) => Promise<{ url?: string | null } | null>
}) {
  const [rating, rate] = useState(0)
  const [hover, setHover] = useState(0)
  const [text, setText] = useState("")
  const [busy, lock] = useState(false)
  const [error, setError] = useState("")
  const [done, finish] = useState<{ url?: string | null }>()
  const [copied, copy] = useState(false)
  if (done)
    return (
      <div className="space-y-4 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-secondary text-primary">
          <Check size={28} />
        </span>
        <h1 className="text-2xl">¡Gracias, {guest.split(" ")[0]}!</h1>
        <p>Tu opinión ya está publicada en la página de {name}.</p>
        {done.url?.startsWith("https://") && (
          <div className="rounded-2xl border bg-card p-5 text-left">
            <strong>¿La publicás también en Google?</strong>
            <p className="mt-1 text-sm text-muted-foreground">
              Ayuda muchísimo a que otros viajeros los encuentren. Copiamos tu texto para que
              solo tengas que pegarlo.
            </p>
            <Button
              className="mt-4 w-full"
              onClick={() => {
                if (text) void navigator.clipboard?.writeText(text).then(() => copy(true))
                window.open(done.url!, "_blank", "noopener")
              }}
            >
              Publicar en Google <ExternalLink />
            </Button>
            {copied && <p className="mt-2 text-xs text-muted-foreground">Texto copiado.</p>}
          </div>
        )}
      </div>
    )
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        if (!rating) return setError("Elegí de 1 a 5 estrellas.")
        lock(true)
        setError("")
        void submit(rating, text.trim())
          .then((r) => (r ? finish(r) : setError("No pudimos guardar tu opinión.")))
          .finally(() => lock(false))
      }}
    >
      <div className="text-center">
        <h1 className="text-2xl">¿Cómo fue tu estadía en {name}?</h1>
        <p className="mt-1 text-muted-foreground">
          Te lleva un minuto, {guest.split(" ")[0]}.
        </p>
      </div>
      <div className="flex justify-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            key={n}
            aria-label={n + " estrellas"}
            onClick={() => rate(n)}
            onMouseEnter={() => setHover(n)}
            className="p-1 text-[#e0a526]"
          >
            <Star size={40} fill={n <= (hover || rating) ? "currentColor" : "none"} />
          </button>
        ))}
      </div>
      <label className="block text-sm font-medium">
        Contanos tu experiencia
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={2000}
          rows={5}
          placeholder="¿Qué fue lo que más disfrutaste? ¿Qué mejorarías?"
          className="mt-1 w-full rounded-xl border bg-card p-3"
        />
      </label>
      <p className="text-xs text-muted-foreground">
        Se publica en la página del alojamiento con tu nombre y la inicial del apellido. El
        alojamiento puede responder, pero no borrarla.
      </p>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={busy} className="w-full">
        {busy ? "Enviando…" : "Publicar mi opinión"}
      </Button>
    </form>
  )
}
