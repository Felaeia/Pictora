import type { Page } from '../hooks/useHashNavigation'
import type { Role } from '../types'

/** Which roles may open each staff page. The server enforces the same rules; this only hides links. */
export const ACCESS: Record<Exclude<Page, 'register' | 'login'>, Role[]> = {
  cashier: ['cashier', 'admin'],
  photographer: ['photographer', 'admin'],
  admin: ['admin'],
  qr: ['cashier', 'admin'],
}
