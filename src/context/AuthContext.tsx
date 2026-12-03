import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { pb } from '../db/pocketbase'
import type { Staff } from '../types'
import { AuthContext, type AuthValue } from './auth'

/** The signed-in staff member, or null. Superuser sessions (PocketBase dashboard) are ignored. */
function currentStaff(): Staff | null {
  const m = pb.authStore.record
  if (!m || m.collectionName !== 'users') return null
  return { id: m.id, username: m.username, name: m.name, role: m.role, email: m.email }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Staff | null>(currentStaff)

  useEffect(() => {
    const stop = pb.authStore.onChange(() => setUser(currentStaff()))
    // Renew a saved login so a station left open all week does not expire mid-shift.
    if (pb.authStore.isValid && currentStaff()) {
      pb.collection('users').authRefresh().catch(() => pb.authStore.clear())
    }
    return stop
  }, [])

  const value = useMemo<AuthValue>(() => ({
    user,
    async login(identity, password) {
      await pb.collection('users').authWithPassword(identity.trim(), password)
      const staff = currentStaff()
      if (!staff) throw new Error('This account cannot sign in here.')
      return staff
    },
    logout: () => pb.authStore.clear(),
  }), [user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
