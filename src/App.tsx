import { lazy, Suspense } from 'react'
import { Navbar } from './components/Navbar'
import { ACCESS } from './constants/access'
import { RoleLoginGate } from './features/auth/RoleLoginGate'
import { LoginPage } from './features/auth/LoginPage'
import { RegisterPage } from './features/registration/RegisterPage'
import { useHashNavigation } from './hooks/useHashNavigation'
import { useStudioSettings } from './hooks/useStudioSettings'

// Staff pages are loaded on demand, so a client's phone downloads only the registration page.
const CashierPage = lazy(() => import('./features/cashier/CashierPage'))
const PhotographerPage = lazy(() => import('./features/photographer/PhotographerPage'))
const AdminPage = lazy(() => import('./features/admin/AdminPage'))
const QrPage = lazy(() => import('./features/admin/QrPage'))

export default function App() {
  const { route, navigate } = useHashNavigation()
  const { studioName } = useStudioSettings()

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar page={route.page} studioName={studioName} navigate={navigate} />
      <Suspense fallback={<p className="p-8 text-center text-muted">Loading…</p>}>
        {route.page === 'register' && <RegisterPage studioName={studioName} />}
        {route.page === 'login' && <LoginPage navigate={navigate} />}
        {route.page === 'cashier' && <RoleLoginGate allowed={ACCESS.cashier}><CashierPage /></RoleLoginGate>}
        {route.page === 'photographer' && <RoleLoginGate allowed={ACCESS.photographer}><PhotographerPage /></RoleLoginGate>}
        {route.page === 'qr' && <RoleLoginGate allowed={ACCESS.qr}><QrPage /></RoleLoginGate>}
        {route.page === 'admin' && <RoleLoginGate allowed={ACCESS.admin}><AdminPage sub={route.sub} /></RoleLoginGate>}
      </Suspense>
    </div>
  )
}
