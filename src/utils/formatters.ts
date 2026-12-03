const peso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 })
export const formatPeso = (n: number): string => peso.format(n)

export const fullName = (r: { first_name: string; last_name: string }): string => `${r.first_name} ${r.last_name}`

export const formatTime = (iso: string): string =>
  new Date(iso.replace(' ', 'T')).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })

export const formatDateTime = (iso: string): string =>
  new Date(iso.replace(' ', 'T')).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })

/** 09171234567 -> 0917 123 4567 */
export const formatContact = (c: string): string => (/^0\d{10}$/.test(c) ? `${c.slice(0, 4)} ${c.slice(4, 7)} ${c.slice(7)}` : c)
