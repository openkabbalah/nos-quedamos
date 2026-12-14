type CasoAlmaCalma = {
  publicado: boolean
  cantidadUnidades: number | null
  fechaSalidaEnVivo: string | null
  reservasDirectas: number | null
  comisionAhorradaCentavos: number | null
  ocupacionPorcentaje: number | null
  cita: { texto: string | null; cargo: string | null }
}

export const rutaCasoAlmaCalma = "/casos-de-exito/alma-calma"

export const almaCalma: CasoAlmaCalma = {
  publicado: false,
  cantidadUnidades: null,
  fechaSalidaEnVivo: null,
  reservasDirectas: null,
  comisionAhorradaCentavos: null,
  ocupacionPorcentaje: null,
  cita: { texto: null, cargo: null },
}
