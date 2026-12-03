import { useEffect, useState } from 'react'
import { pb } from '../db/pocketbase'
import { STUDIO_NAME } from '../constants/studio'

/** The studio's display name, from the public endpoint (falls back to the built-in name offline). */
export function useStudioSettings() {
  const [studioName, setStudioName] = useState(STUDIO_NAME)

  useEffect(() => {
    let alive = true
    pb.send<{ studioName: string }>('/api/pictora/public-info', {})
      .then((r) => { if (alive && r.studioName) setStudioName(r.studioName) })
      .catch(() => {})
    return () => { alive = false }
  }, [])

  return { studioName }
}
