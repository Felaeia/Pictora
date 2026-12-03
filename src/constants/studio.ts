import type { RegStatus } from '../types'

/** Fallback studio name until the settings record loads. */
export const STUDIO_NAME = 'Pictora Studio'

/** Shown on the registration page and agreed to with the signature. Edit to match the studio's policy. */
export const TERMS: string[] = [
  'I confirm that the details I entered are correct.',
  'My registration is confirmed only after the cashier receives my payment.',
  'I will pay at least the minimum downpayment for my package. Any balance is paid before I claim my photos.',
  'Photos are released only when my balance is fully paid.',
  'The studio may keep my signature and registration details for its records.',
]

export const STATUS_LABEL: Record<RegStatus, string> = {
  submitted: 'Awaiting payment',
  confirmed: 'In queue',
  shooting: 'Shooting',
  done: 'Shoot done',
  claimed: 'Released',
  cancelled: 'Cancelled',
}
