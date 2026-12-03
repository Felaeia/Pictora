import { useCallback, useSyncExternalStore } from 'react'

export type Page = 'register' | 'login' | 'cashier' | 'photographer' | 'admin' | 'qr'
const PAGES: Page[] = ['register', 'login', 'cashier', 'photographer', 'admin', 'qr']

export interface Route { page: Page; sub: string }

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}
const snapshot = () => window.location.hash

/** Hash routing without a router library: #/cashier, #/admin/catalog. No hash = the public register page. */
export function useHashNavigation() {
  const hash = useSyncExternalStore(subscribe, snapshot)
  const [first = '', sub = ''] = hash.replace(/^#\/?/, '').split('/')
  const route: Route = { page: (PAGES as string[]).includes(first) ? (first as Page) : 'register', sub }

  const navigate = useCallback((page: Page, sub = '') => {
    window.location.hash = sub ? `/${page}/${sub}` : `/${page}`
  }, [])

  return { route, navigate }
}
