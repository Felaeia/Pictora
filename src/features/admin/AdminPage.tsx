import { useHashNavigation } from '../../hooks/useHashNavigation'
import { useStudioSettings } from '../../hooks/useStudioSettings'
import { RegisterPage } from '../registration/RegisterPage'
import { CatalogTab } from './components/CatalogTab'
import { OverviewTab } from './components/OverviewTab'
import { StaffTab } from './components/StaffTab'
import { StudioTab } from './components/StudioTab'

const TABS = [
  { key: 'overview', label: 'Reports' },
  { key: 'register', label: 'Register a client' },
  { key: 'catalog', label: 'Packages and catalog' },
  { key: 'staff', label: 'Staff' },
  { key: 'studio', label: 'Studio and QR' },
] as const

/** `sub` is the hash after #/admin/, e.g. "catalog" or "catalog/add-ons". */
export default function AdminPage({ sub }: { sub: string }) {
  const { navigate } = useHashNavigation()
  const { studioName } = useStudioSettings()
  const [tab = 'overview', kind = ''] = sub.split('/')
  const current = TABS.some((t) => t.key === tab) ? tab : 'overview'

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6">
      <h1 className="text-xl">Admin</h1>
      <nav aria-label="Admin sections" className="mt-4 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => (
          <a
            key={t.key}
            href={`#/admin/${t.key}`}
            aria-current={current === t.key ? 'page' : undefined}
            className={`-mb-px flex min-h-11 items-center whitespace-nowrap border-b-2 px-3 font-semibold transition-colors duration-150 ${current === t.key ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'}`}
          >
            {t.label}
          </a>
        ))}
      </nav>
      <div className="mt-6">
        {current === 'overview' && <OverviewTab />}
        {current === 'register' && <RegisterPage embedded studioName={studioName} />}
        {current === 'catalog' && <CatalogTab kind={kind} onKind={(k) => navigate('admin', `catalog/${k}`)} />}
        {current === 'staff' && <StaffTab />}
        {current === 'studio' && <StudioTab />}
      </div>
    </main>
  )
}
