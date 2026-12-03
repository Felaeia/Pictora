import { STATUS_LABEL } from '../constants/studio'
import type { RegStatus } from '../types'

const TONE: Record<RegStatus, string> = {
  submitted: 'bg-warn-wash text-warn',
  confirmed: 'bg-info-wash text-info',
  shooting: 'bg-accent-wash text-accent-strong',
  done: 'bg-ok-wash text-ok',
  claimed: 'bg-wash text-muted',
  cancelled: 'bg-bad-wash text-bad',
}

/** Where a client is in the flow. A finished shoot with money owed reads "Balance due". */
export function StatusBadge({ status, balance = 0 }: { status: RegStatus; balance?: number }) {
  const owing = status === 'done' && balance > 0
  return (
    <span className={`status ${owing ? 'bg-warn-wash text-warn' : TONE[status]}`}>
      {owing ? 'Balance due' : STATUS_LABEL[status]}
    </span>
  )
}
