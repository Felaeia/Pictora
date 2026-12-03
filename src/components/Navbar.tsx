import { Camera, LogOut } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { ACCESS } from '../constants/access'
import type { Page } from '../hooks/useHashNavigation'

const LINKS: { page: keyof typeof ACCESS; label: string }[] = [
  { page: 'cashier', label: 'Cashier' },
  { page: 'photographer', label: 'Photo queue' },
  { page: 'qr', label: 'QR codes' },
  { page: 'admin', label: 'Admin' },
]

interface Props { page: Page; studioName: string; navigate: (p: Page) => void }

export function Navbar({ page, studioName, navigate }: Props) {
  const { user, logout } = useAuth()
  const links = user ? LINKS.filter((l) => ACCESS[l.page].includes(user.role)) : []

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-panel/95 backdrop-blur print:hidden">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-3 px-4 sm:gap-6">
        <a href="#/" className="flex shrink-0 items-center gap-2 rounded-lg" aria-label={`${studioName} home`}>
          <span className="grid size-9 place-items-center rounded-xl bg-ink text-white"><Camera className="size-5" /></span>
          <span className="text-lg font-bold tracking-tight">Pictora</span>
        </a>

        <nav className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto" aria-label="Stations">
          {links.map((l) => (
            <a
              key={l.page}
              href={`#/${l.page}`}
              aria-current={page === l.page ? 'page' : undefined}
              className={`flex min-h-11 items-center whitespace-nowrap rounded-lg px-3 font-semibold transition-colors duration-150 ${page === l.page ? 'bg-ink text-white' : 'text-muted hover:bg-wash hover:text-ink'}`}
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {user ? (
            <>
              <span className="hidden text-right leading-tight sm:block">
                <span className="block font-semibold">{user.name || user.username}</span>
                <span className="block text-sm capitalize text-muted">{user.role}</span>
              </span>
              <button type="button" className="btn btn-quiet size-11 !min-h-0 !p-0" onClick={() => { logout(); navigate('register') }} aria-label="Sign out">
                <LogOut className="size-5" />
              </button>
            </>
          ) : page !== 'login' ? (
            <a href="#/login" className="btn btn-sm">Staff sign in</a>
          ) : null}
        </div>
      </div>
    </header>
  )
}
