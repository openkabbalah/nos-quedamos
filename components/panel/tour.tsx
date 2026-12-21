import { useEffect, useRef, useState } from "react"
import { Circle, CircleCheck, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { loadSetup, tourProgress } from "@/app/(panel)/panel/actions"
import { checklist, tourSteps, type Setup, type Step } from "@/lib/tour"

export function SetupList({
  p,
  slug,
  epoch,
  open,
}: {
  p: string
  slug: string
  epoch: number
  open: (key: string) => void
}) {
  const [data, set] = useState<Setup>()
  const [failed, fail] = useState(false)
  useEffect(() => {
    let current = true
    loadSetup(p)
      .then((v) => {
        if (current) {
          set(v)
          fail(!v)
        }
      })
      .catch(() => {
        if (current) fail(true)
      })
    return () => {
      current = false
    }
  }, [p, epoch])
  if (failed)
    return <p role="alert">No pudimos consultar el avance. Volvé a cargar el panel.</p>
  if (!data) return <p role="status">Consultando tu alojamiento…</p>
  const items = checklist(data)
  return (
    <section aria-labelledby="setup-title" className="sheet mb-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id="setup-title">Prepará tu alojamiento</h2>
        <span className="rounded-full bg-secondary px-3 py-1 text-sm font-semibold">
          {items.filter(([, done]) => done).length} de {items.length} listos
        </span>
      </div>
      <ol className="grid gap-2 xl:grid-cols-2">
        {items.map(([label, done, key], i) => {
          const Icon = done ? CircleCheck : Circle
          const content = (
            <>
              <Icon aria-hidden className="size-5 shrink-0 text-link" />
              <span className="grow">
                <span className="block text-xs text-muted-foreground">
                  {done ? "Listo" : "Pendiente"}
                </span>
                {i + 1}. {label}
              </span>
              <ChevronRight aria-hidden className="size-4 shrink-0" />
            </>
          )
          const style =
            "flex h-full w-full items-center gap-3 rounded-xl border p-3 text-left text-sm font-medium hover:bg-secondary focus-visible:outline-2"
          return (
            <li key={key}>
              {key === "publish" ? (
                <a
                  data-guide="publicar"
                  className={style}
                  href={done ? "/" + slug : "/panel/publicar#" + p}
                >
                  {content}
                </a>
              ) : (
                <button className={style} onClick={() => open(key)}>
                  {content}
                </button>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

export function Tour({
  step,
  owner,
  move,
}: {
  step: Step
  owner: boolean
  move: (s?: Step) => void
}) {
  const steps = tourSteps(owner)
  const index = steps.findIndex(([id]) => id === step)
  const [, title, body] = steps[index]
  const dialog = useRef<HTMLDialogElement>(null)
  const [error, fail] = useState(false)
  useEffect(() => {
    const el = dialog.current!
    let target: HTMLElement | null = null
    const position = () => {
      if (!target) return
      target.scrollIntoView({ block: "center", behavior: "instant" })
      const box = target.getBoundingClientRect()
      const width = el.offsetWidth
      const height = el.offsetHeight
      const left = Math.max(
        12,
        Math.min(innerWidth - width - 12, box.left + box.width / 2 - width / 2),
      )
      const below = box.bottom + height + 24 <= innerHeight || box.top < height + 24
      el.style.left = left + "px"
      el.style.top =
        Math.max(
          10,
          Math.min(innerHeight - height - 10, below ? box.bottom + 14 : box.top - height - 14),
        ) + "px"
    }
    const observer = new MutationObserver(find)
    function find() {
      target = document.querySelector<HTMLElement>('[data-guide="' + step + '"]')
      if (!target) return
      observer.disconnect()
      target.classList.add("guide-target")
      el.showModal()
      position()
      void tourProgress(step).catch(() => fail(true))
    }
    observer.observe(document.body, { subtree: true, childList: true })
    find()
    const timer = setTimeout(() => {
      if (!target) {
        observer.disconnect()
        fail(true)
        el.showModal()
      }
    }, 8000)
    window.addEventListener("resize", position)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
      window.removeEventListener("resize", position)
      target?.classList.remove("guide-target")
      el.close()
    }
  }, [step])
  function close(reason: "saltar" | "fin") {
    void tourProgress(reason).catch(() => fail(true))
    move()
  }
  return (
    <dialog
      ref={dialog}
      aria-modal="true"
      aria-labelledby="guide-heading"
      aria-describedby="guide-copy"
      onCancel={(e) => {
        e.preventDefault()
        close("saltar")
      }}
      className="fixed inset-auto top-4 left-3 m-0 max-h-[90dvh] w-[min(22rem,calc(100vw-24px))] overflow-auto rounded-2xl border bg-card p-5 text-foreground shadow-xl backdrop:bg-transparent motion-safe:open:animate-in motion-safe:open:fade-in"
    >
      <div className="flex items-center justify-between gap-2 text-sm">
        <span>
          Paso {index + 1} de {steps.length}
        </span>
        <button
          className="min-h-10 px-2 underline focus-visible:outline-2"
          onClick={() => close("saltar")}
        >
          Saltar guía
        </button>
      </div>
      <h2 id="guide-heading" className="text-xl font-bold">
        {title}
      </h2>
      <p id="guide-copy" className="my-3 text-sm leading-relaxed">
        {body}
      </p>
      {error && (
        <p role="alert">No pudimos cargar o guardar este paso. Podés reabrir la guía.</p>
      )}
      <div className="flex justify-end gap-2">
        {index > 0 && (
          <Button variant="outline" onClick={() => move(steps[index - 1][0])}>
            Anterior
          </Button>
        )}
        <Button
          onClick={() =>
            index + 1 === steps.length ? close("fin") : move(steps[index + 1][0])
          }
        >
          {index + 1 === steps.length ? "Terminar" : "Siguiente"}
        </Button>
      </div>
    </dialog>
  )
}
