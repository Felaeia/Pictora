import { useEffect, useState } from 'react'
import { pb } from '../../db/pocketbase'
import type { Settings } from '../../types'

/** The address QR code 2 opens: the studio address saved in settings, else the address this page was opened from. */
export function registrationUrl(settings: Settings | null): string {
  const base = (settings?.base_url || window.location.origin).replace(/\/+$/, '')
  return `${base}/#/register`
}

/** The single settings record (staff only: it holds the Wi-Fi password). */
export function useSettings() {
  const [settings, setSettings] = useState<Settings | null>(null)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    let alive = true
    pb.collection('settings').getFullList<Settings>({ perPage: 1 })
      .then((r) => { if (alive) setSettings(r[0] ?? null) })
      .catch(() => {})
      .finally(() => { if (alive) setLoaded(true) })
    return () => { alive = false }
  }, [])
  return { settings, setSettings, loaded }
}
