import { createContext } from 'react'
import type { Staff } from '../types'

export interface AuthValue {
  user: Staff | null
  login: (identity: string, password: string) => Promise<Staff>
  logout: () => void
}

export const AuthContext = createContext<AuthValue | null>(null)
