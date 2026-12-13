"use client"
import { createContext, useContext } from "react"
import {
  apply,
  loadBooking,
  loadCalendar,
  loadCleaning,
  loadReport,
  loadSettings,
  saveSetting,
  uploadPhoto,
} from "@/app/(panel)/panel/actions"
import { loadOperations, updateOperation } from "@/app/(panel)/panel/operations"
import { loadPlan, updatePlan, syncNow } from "@/app/(panel)/panel/plan"

// Origen de datos del panel. El panel real usa las acciones del servidor; el panel de
// muestra de las demos usa datos de ejemplo en memoria y nunca escribe en la base.
export type PanelSource = {
  demo: boolean
  loadCalendar: typeof loadCalendar
  loadBooking: typeof loadBooking
  loadCleaning: typeof loadCleaning
  apply: typeof apply
  loadReport: typeof loadReport
  loadSettings: typeof loadSettings
  saveSetting: typeof saveSetting
  uploadPhoto: typeof uploadPhoto
  loadOperations: typeof loadOperations
  updateOperation: typeof updateOperation
  loadPlan: typeof loadPlan
  updatePlan: typeof updatePlan
  syncNow: typeof syncNow
}

const live: PanelSource = {
  demo: false,
  loadCalendar,
  loadBooking,
  loadCleaning,
  apply,
  loadReport,
  loadSettings,
  saveSetting,
  uploadPhoto,
  loadOperations,
  updateOperation,
  loadPlan,
  updatePlan,
  syncNow,
}

const Source = createContext<PanelSource>(live)
export const PanelSourceProvider = Source.Provider
export const useSource = () => useContext(Source)
