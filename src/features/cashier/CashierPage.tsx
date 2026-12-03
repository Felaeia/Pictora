import { useMemo, useState } from 'react'
import { Banknote, PackageCheck, Search } from 'lucide-react'
import { StatusBadge } from '../../components/StatusBadge'
import { useToast } from '../../context/toast'
import { errorMessage, pb } from '../../db/pocketbase'
import { useLiveList } from '../../hooks/useLiveList'
import { useStudioSettings } from '../../hooks/useStudioSettings'
import { formatPeso, fullName } from '../../utils/formatters'
import { studioDay } from '../../utils/studioDay'
import type { Registration } from '../../types'
import { ClientDetailsModal } from './ClientDetailsModal'
import { PaymentModal } from './PaymentModal'

type TabKey = 'awaiting' | 'queue' | 'owing' | 'release' | 'released' | 'all'

const TABS: { key: TabKey; label: string; match: (r: Registration) => boolean }[] = [
  { key: 'awaiting', label: 'Awaiting payment', match: (r) => r.status === 'submitted' },
  { key: 'queue', label: 'In queue', match: (r) => r.status === 'confirmed' || r.status === 'shooting' },
  { key: 'owing', label: 'Balance due', match: (r) => r.balance > 0 && r.status !== 'submitted' && r.status !== 'cancelled' },
  { key: 'release', label: 'Ready to release', match: (r) => r.status === 'done' && r.balance === 0 },
  { key: 'released', label: 'Released', match: (r) => r.status === 'claimed' },
  { key: 'all', label: 'All', match: () => true },
]

export default function CashierPage() {
  const { notify } = useToast()
  const { studioName } = useStudioSettings()
  const [today] = useState(() => studioDay())
  // Today's clients, plus anyone from an earlier day who still owes money.
  const { items, error } = useLiveList<Registration>('registrations', {
    filter: `queue_day = "${today}" || (balance > 0 && status != "cancelled")`,
    sort: '-queue_day,queue_number',
    expand: 'client_type,course',
  })
  const [tab, setTab] = useState<TabKey>('awaiting')
  const [search, setSearch] = useState('')
  const [paying, setPaying] = useState<string | null>(null)
  const [viewing, setViewing] = useState<string | null>(null)
  const [busyId, setBusyId] = useState('')

  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.key, (items ?? []).filter(t.match).length])), [items])
  const rows = useMemo(() => {
    const match = TABS.find((t) => t.key === tab)!.match
    const q = search.trim().toLowerCase()
    return (items ?? []).filter((r) => match(r) && (!q ||
      `${fullName(r)} ${r.pictorial_id} ${r.contact} ${r.queue_number}`.toLowerCase().includes(q)))
  }, [items, tab, search])

  const payingReg = items?.find((r) => r.id === paying)
  const viewingReg = items?.find((r) => r.id === viewing)

  const release = async (r: Registration) => {
    setBusyId(r.id)
    try {
      await pb.send(`/api/pictora/registrations/${r.id}/action`, { method: 'POST', body: { action: 'claim' } })
      notify(`${fullName(r)} released.`)
    } catch (e) {
      notify(errorMessage(e), 'error')
    } finally {
      setBusyId('')
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-xl">Cashier</h1>
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted" />
          <input className="input !pl-10" type="search" placeholder="Search name, ID, number or phone" aria-label="Search clients" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <div role="tablist" aria-label="Client lists" className="mt-4 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`-mb-px flex min-h-11 items-center gap-2 whitespace-nowrap border-b-2 px-3 font-semibold transition-colors duration-150 ${tab === t.key ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'}`}
          >
            {t.label}
            <span className="text-sm text-muted">{counts[t.key] ?? 0}</span>
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mt-4 font-medium text-bad">{error}</p>}
      {items === null && !error && <p className="mt-6 text-muted">Loading…</p>}
      {items && rows.length === 0 && <p className="mt-8 text-center text-muted">{search ? 'Nobody matches that search.' : 'Nobody in this list.'}</p>}

      {rows.length > 0 && (
        <ul className="panel divide-line mt-4">
          {rows.map((r) => {
            const open = r.status !== 'cancelled' && r.status !== 'claimed'
            return (
              <li key={r.id} className="grid items-center gap-x-4 gap-y-2 p-4 md:grid-cols-[4.5rem_minmax(0,1fr)_9rem_auto]">
                <p className="text-xl font-extrabold leading-none" aria-label={`Queue number ${r.queue_number}`}>{r.queue_number}</p>
                <div className="min-w-0">
                  <button type="button" className="max-w-full truncate text-left text-base font-bold hover:underline" onClick={() => setViewing(r.id)}>{fullName(r)}</button>
                  <p className="truncate hint">{r.pictorial_id} · {r.lines[0]?.name} · {r.expand?.course?.code || r.expand?.client_type?.name}</p>
                </div>
                <div className="md:text-right">
                  <p className="font-bold">{r.balance > 0 ? `${formatPeso(r.balance)} due` : 'Paid in full'}</p>
                  <p className="hint">of {formatPeso(r.total)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 md:justify-end">
                  <StatusBadge status={r.status} balance={r.balance} />
                  {open && r.balance > 0 && (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => setPaying(r.id)}><Banknote className="size-4" /> Take payment</button>
                  )}
                  {r.status === 'done' && r.balance === 0 && (
                    <button type="button" className="btn btn-ink btn-sm" disabled={busyId === r.id} onClick={() => release(r)}><PackageCheck className="size-4" /> Release photos</button>
                  )}
                  <button type="button" className="btn btn-sm" onClick={() => setViewing(r.id)}>Details</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {payingReg && <PaymentModal key={payingReg.id} reg={payingReg} studioName={studioName} onClose={() => setPaying(null)} />}
      {viewingReg && <ClientDetailsModal key={viewingReg.id} reg={viewingReg} studioName={studioName} onClose={() => setViewing(null)} />}
    </main>
  )
}
