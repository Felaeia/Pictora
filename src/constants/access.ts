import type { Page } from '../hooks/useHashNavigation'
import type { Role } from '../types'

/** Which roles may open each staff page. The server enforces the same rules; this only hides links. */
export const ACCESS: Record<Exclude<Page, 'register' | 'login'>, Role[]> = {
  cashier: ['cashier', 'admin'],
  photographer: ['photographer', 'admin'],
  admin: ['admin'],
  qr: ['cashier', 'admin'],
}

/** Where each role lands after signing in, and where a signed-in user is sent instead of the login page. */
export const HOME_PAGE: Record<Role, Page> = { admin: 'admin', cashier: 'cashier', photographer: 'photographer' }
