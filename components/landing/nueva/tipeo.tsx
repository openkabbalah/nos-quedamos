"use client"

import { useEffect, useState } from "react"

// Frases que se escriben y se borran. La primera sale completa en el HTML.
export function Tipeo({ frases }: { frases: string[] }) {
  const [s, setState] = useState({ frase: 0, letras: frases[0].length, borra: false })
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const timer = setInterval(() => {
      setState(({ frase, letras, borra }) => {
        const largo = frases[frase].length
        if (!borra) {
          return letras + 1 > largo + 28
            ? { frase, letras: largo, borra: true }
            : { frase, letras: letras + 1, borra }
        }
        return letras - 2 <= 0
          ? { frase: (frase + 1) % frases.length, letras: 0, borra: false }
          : { frase, letras: letras - 2, borra }
      })
    }, 65)
    return () => clearInterval(timer)
  }, [frases])

  return (
    <>
      {frases[s.frase].slice(0, s.letras)}
      <span className="cur" />
    </>
  )
}
