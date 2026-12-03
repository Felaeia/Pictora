import type { ReactNode } from 'react'
import { useAuth } from '../../hooks/useAuth'
import type { Role } from '../../types'

/** Shows `children` only to a signed-in staff member with one of `allowed` roles. */
export function RoleLoginGate({ allowed, children }: { allowed: Role[]; children: ReactNode }) {
  const { user } = useAuth()

  if (!user) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-xl">Sign in to continue</h1>
        <p className="mt-2 text-muted">This page is for studio staff.</p>
        <a href="#/login" className="btn btn-primary mt-5">Staff sign in</a>
      </main>
    )
  }
  if (!allowed.includes(user.role)) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-xl">Not available for your role</h1>
        <p className="mt-2 text-muted">You are signed in as {user.role}. Ask an administrator if you need access.</p>
      </main>
    )
  }
  return <>{children}</>
}
