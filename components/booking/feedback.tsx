"use client"
import { useEffect, useRef } from "react"
import { pesos } from "@/lib/money"

export function prepareSound() {
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    void import("./sound").then((m) => m.unlock()).catch(() => {})
}

export function Celebration({
  code,
  color,
  soft = false,
}: {
  code?: string
  color?: string | null
  soft?: boolean
}) {
  useEffect(() => {
    let active = true
    let stop: (() => void) | undefined
    const id = soft ? location.pathname : code
    if (id)
      void import("./celebration")
        .then((m) => {
          if (active) stop = m.celebrate(id, color || "#111111", soft)
        })
        .catch(() => {})
    return () => {
      active = false
      stop?.()
    }
  }, [code, color, soft])
  return null
}

export function Count({
  value,
  currency = false,
}: {
  value: string | number
  currency?: boolean
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const previous = useRef(0n)
  const amount = BigInt(value)
  const format = currency ? pesos : String
  useEffect(() => {
    const node = ref.current
    const from = previous.current
    previous.current = amount
    let active = true
    let cancel: (() => void) | undefined
    if (node && from !== amount && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      void import("./interactions")
        .then((m) => {
          if (active) cancel = m.count(node, from, amount, format)
        })
        .catch(() => {})
    }
    return () => {
      active = false
      cancel?.()
    }
  }, [amount, format])
  return (
    <span className="tabular-nums">
      <span aria-hidden ref={ref}>
        {format(amount)}
      </span>
      <span className="sr-only">{format(amount)}</span>
    </span>
  )
}

export function DrawCheck({
  size = 32,
  className = "",
}: {
  size?: number
  className?: string
}) {
  return (
    <svg
      aria-hidden="true"
      className={"draw-check " + className}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="16" cy="16" r="14" pathLength="1" />
      <path d="M9 16l5 5 9-10" pathLength="1" />
    </svg>
  )
}
