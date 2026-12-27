"use client"
import { useState, useTransition } from "react"
import { Wizard, Choices, Amount, Place, fieldStyle } from "@/components/intake"
import { collections } from "@/lib/intake"

export function Trial({
  send,
  initialError,
}: {
  send: (form: FormData) => Promise<void>
  initialError: boolean
}) {
  const [pending, start] = useTransition()
  const [error, fail] = useState(initialError)
  return (
    <div className="mt-5">
      <Wizard
        busy={pending}
        finish="Enviar solicitud"
        onFinish={(form) => {
          const data = new FormData(form)
          fail(false)
          start(async () => {
            await send(data)
            fail(true)
          })
        }}
        steps={[
          ["¿Qué tipo de alojamiento tenés?", <Choices key="kind" name="kind" />],
          ["¿Dónde está?", <Place key="place" />],
          [
            "¿Cuántas unidades tenés?",
            <Amount
              key="units"
              name="units"
              label="Cantidad de unidades"
              max={9999}
              values={[1, 2, 3, 4, 5, 6, 8, 10]}
            />,
          ],
          [
            "¿Cuántas personas entran por unidad?",
            <Amount
              key="capacity"
              name="capacity"
              label="Personas por unidad"
              max={999}
              values={[1, 2, 3, 4, 5, 6, 8, 10]}
            />,
          ],
          [
            "¿Cuánto cuesta una noche aproximadamente?",
            <Amount
              key="price"
              name="price"
              label="Precio por noche en pesos"
              max={999999999}
              values={[50000, 80000, 100000, 150000]}
            />,
          ],
          [
            "¿Qué porcentaje pedís de seña?",
            <Amount
              key="deposit"
              name="deposit"
              label="Seña (%)"
              min={0}
              max={100}
              values={[0, 10, 20, 30, 50, 100]}
            />,
          ],
          [
            "¿Cómo cobrás?",
            <Choices key="collection" name="collection" options={collections} />,
          ],
          [
            "¿Cómo te contactamos?",
            <>
              <label>
                Nombre del alojamiento
                <input
                  className={fieldStyle}
                  name="name"
                  required
                  maxLength={100}
                  pattern=".*\S.*"
                />
              </label>
              <label>
                Email del titular
                <input
                  className={fieldStyle}
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={180}
                />
              </label>
              <label>
                WhatsApp
                <input
                  className={fieldStyle}
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  maxLength={30}
                  pattern=".*[0-9].*"
                />
              </label>
              <p>Revisamos tu solicitud y te la activamos en el día.</p>
            </>,
          ],
        ]}
      />
      {error && (
        <p role="alert" className="mt-4 text-red-800">
          No pudimos guardar la solicitud. Revisá tus datos y el código o escribinos por
          WhatsApp.
        </p>
      )}
    </div>
  )
}
