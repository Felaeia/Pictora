import { useCallback, useEffect, useRef, useState } from 'react'
import type { RecordModel } from 'pocketbase'
import { errorMessage, pb } from '../db/pocketbase'

interface Options {
  filter?: string
  sort?: string
  expand?: string
  /** Reload when records change (PocketBase realtime). Respects the collection's API rules. */
  live?: boolean
}

/**
 * Loads a whole collection (filtered) and keeps it fresh. `items` is null until the first load.
 * Realtime events are coalesced so a burst of changes triggers one reload.
 */
export function useLiveList<T extends RecordModel>(collection: string, { filter, sort, expand, live = true }: Options = {}) {
  const [items, setItems] = useState<T[] | null>(null)
  const [error, setError] = useState('')
  const reloadRef = useRef<() => void>(() => {})

  useEffect(() => {
    let alive = true
    let timer: number | undefined

    const load = async () => {
      try {
        const rows = await pb.collection(collection).getFullList<T>({ filter, sort, expand })
        if (alive) { setItems(rows); setError('') }
      } catch (e) {
        if (alive) setError(errorMessage(e))
      }
    }
    reloadRef.current = () => { void load() }
    void load()

    const schedule = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => void load(), 250)
    }
    let unsubscribe: (() => Promise<void>) | undefined
    if (live) {
      pb.collection(collection).subscribe('*', schedule).then((u) => {
        if (alive) unsubscribe = u
        else void u()
      }).catch(() => {})
    }
    // Safety net if a realtime event is missed (Wi-Fi drop): refresh every 30 s.
    const poll = window.setInterval(() => void load(), 30000)

    return () => {
      alive = false
      window.clearTimeout(timer)
      window.clearInterval(poll)
      if (unsubscribe) void unsubscribe()
    }
  }, [collection, filter, sort, expand, live])

  const reload = useCallback(() => reloadRef.current(), [])
  return { items, error, reload }
}
