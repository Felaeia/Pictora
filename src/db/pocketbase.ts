import PocketBase, { ClientResponseError } from 'pocketbase'

// Production: the app and the API share one origin (one port), so the same build works from
// any device on the studio LAN. Dev: Vite runs on :5173 and PocketBase on :8090 of the same host.
const url: string =
  import.meta.env.VITE_PB_URL || (import.meta.env.DEV ? `${location.protocol}//${location.hostname}:8090` : location.origin)

export const pb = new PocketBase(url)
// Many components query at once; do not cancel one request because another started.
pb.autoCancellation(false)

/** A short sentence for an error from PocketBase or the network. */
export function errorMessage(err: unknown): string {
  if (err instanceof ClientResponseError) {
    if (err.status === 0) return 'Cannot reach the studio server. Check that you are on the studio Wi-Fi.'
    const fields = Object.values(err.response?.data ?? {}) as { message?: string }[]
    return (fields[0]?.message && `${fields[0].message}`) || err.response?.message || 'Something went wrong.'
  }
  return err instanceof Error ? err.message : 'Something went wrong.'
}
