import { createContext, useContext } from 'react'

export type ToastTone = 'default' | 'error'

export interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone) => void
}

const NOOP_TOAST: ToastContextValue = {
  showToast: () => {},
}

export const ToastContext = createContext<ToastContextValue>(NOOP_TOAST)

export function useToast() {
  return useContext(ToastContext)
}
