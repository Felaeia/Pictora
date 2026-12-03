import { createContext, useContext } from 'react'

export type ToastKind = 'ok' | 'error'
export interface ToastApi { notify: (message: string, kind?: ToastKind) => void }

export const ToastContext = createContext<ToastApi>({ notify: () => {} })
export const useToast = (): ToastApi => useContext(ToastContext)
