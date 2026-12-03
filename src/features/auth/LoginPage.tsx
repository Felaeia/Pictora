import { useState, type FormEvent } from 'react'
import { LogIn } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { errorMessage } from '../../db/pocketbase'
import type { Page } from '../../hooks/useHashNavigation'
import type { Role } from '../../types'

const HOME: Record<Role, Page> = { admin: 'admin', cashier: 'cashier', photographer: 'photographer' }

export function LoginPage({ navigate }: { navigate: (p: Page) => void }) {
  const { login } = useAuth()
  const [identity, setIdentity] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const staff = await login(identity, password)
      navigate(HOME[staff.role])
    } catch (err) {
      setError(/failed to authenticate/i.test(errorMessage(err)) ? 'Wrong username or password.' : errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 py-10 sm:py-16">
      <h1 className="text-xl">Staff sign in</h1>
      <p className="mt-1 text-muted">Cashiers, photographers and administrators sign in here.</p>
      <form onSubmit={submit} className="panel mt-6 space-y-4 p-5">
        <div>
          <label htmlFor="identity" className="label">Username</label>
          <input id="identity" className="input" autoComplete="username" autoCapitalize="none" value={identity} onChange={(e) => setIdentity(e.target.value)} required />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" type="password" className="input" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        {error && <p role="alert" className="rounded-lg bg-bad-wash px-3 py-2 font-medium text-bad">{error}</p>}
        <button type="submit" className="btn btn-primary w-full" disabled={busy}>
          <LogIn className="size-5" /> {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}
