import { useMemo, useState } from 'react'
import { StatusBadge } from '../../../components/StatusBadge'
import { STATUS_LABEL } from '../../../constants/studio'
import { useLiveList } from '../../../hooks/useLiveList'
import { formatDateTime, formatPeso, fullName } from '../../../utils/formatters'
import { dayRange, studioDay } from '../../../utils/studioDay'
import type { Payment, RegStatus, Registration } from '../../../types'

const METHOD = { cash: 'Cash', ewallet: 'E-wallet', other: 'Other' } as const
const FLOW: RegStatus[] = ['submitted', 'confirmed', 'shooting', 'done', 'claimed', 'cancelled']

export function OverviewTab() {
  const [day, setDay] = useState(() => studioDay())
  const range = dayRange(day)

  const { items: payments } = useLiveList<Payment>('payments', {
    filter: `created >= "${range.from}" && created < "${range.to}"`,
    sort: '-created',
    expand: 'registration,cashier',
  })
  const { items: registered } = useLiveList<Registration>('registrations', { filter: `queue_day = "${day}"`, sort: 'queue_number' })
  // Money still owed by anyone not cancelled, from any day.
  const { items: owing } = useLiveList<Registration>('registrations', { filter: 'balance > 0 && status != "cancelled"', sort: 'queue_day,queue_number' })

  const collected = useMemo(() => (payments ?? []).reduce((s, p) => s + p.amount, 0), [payments])
  const outstanding = useMemo(() => (owing ?? []).reduce((s, r) => s + r.balance, 0), [owing])
  const byStatus = useMemo(() => {
    const c: Partial<Record<RegStatus, number>> = {}
    for (const r of registered ?? []) c[r.status] = (c[r.status] ?? 0) + 1
    return c
  }, [registered])

  return (
    <div className="space-y-8">
      <div className="max-w-xs">
        <label htmlFor="day" className="label">Studio day</label>
        <input id="day" type="date" className="input" value={day} max={studioDay()} onChange={(e) => e.target.value && setDay(e.target.value)} />
      </div>

      <dl className="panel grid divide-line grid-cols-2 md:grid-cols-4 [&>div]:p-5 [&>div+div]:border-line max-md:[&>div:nth-child(n+3)]:border-t md:[&>div+div]:border-l">
        <div><dt className="hint">Collected</dt><dd className="text-xl font-extrabold">{formatPeso(collected)}</dd></div>
        <div><dt className="hint">Registered</dt><dd className="text-xl font-extrabold">{registered?.length ?? '…'}</dd></div>
        <div><dt className="hint">Payments</dt><dd className="text-xl font-extrabold">{payments?.length ?? '…'}</dd></div>
        <div><dt className="hint">Unpaid balances, all days</dt><dd className="text-xl font-extrabold">{formatPeso(outstanding)}</dd></div>
      </dl>

      <section aria-labelledby="progress">
        <h2 id="progress" className="text-lg">Where today's clients are</h2>
        <ul className="mt-2 flex flex-wrap gap-x-8 gap-y-2">
          {FLOW.map((s) => <li key={s}><span className="text-lg font-bold">{byStatus[s] ?? 0}</span> <span className="text-muted">{STATUS_LABEL[s].toLowerCase()}</span></li>)}
        </ul>
      </section>

      <section aria-labelledby="txns">
        <h2 id="txns" className="text-lg">Transactions</h2>
        {payments && payments.length === 0 ? <p className="mt-2 text-muted">No payments on this day.</p> : (
          <div className="panel mt-2 overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left">
              <thead className="border-b border-line text-muted"><tr>
                <th className="px-4 py-2 font-semibold">Receipt</th><th className="px-4 py-2 font-semibold">Client</th>
                <th className="px-4 py-2 font-semibold">Method</th><th className="px-4 py-2 font-semibold">Cashier</th>
                <th className="px-4 py-2 text-right font-semibold">Amount</th>
              </tr></thead>
              <tbody className="divide-y divide-line">
                {(payments ?? []).map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2"><span className="font-semibold">{p.receipt_no}</span><span className="block hint">{formatDateTime(p.created)}</span></td>
                    <td className="px-4 py-2">{p.expand?.registration ? fullName(p.expand.registration) : ''}</td>
                    <td className="px-4 py-2">{METHOD[p.method]}</td>
                    <td className="px-4 py-2">{p.expand?.cashier?.name}</td>
                    <td className="px-4 py-2 text-right font-bold">{formatPeso(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="owed">
        <h2 id="owed" className="text-lg">Unpaid balances</h2>
        {owing && owing.length === 0 ? <p className="mt-2 text-muted">Nobody owes anything.</p> : (
          <ul className="panel divide-line mt-2">
            {(owing ?? []).map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                <span className="min-w-0 flex-1"><span className="font-bold">{fullName(r)}</span><span className="block hint">{r.pictorial_id}</span></span>
                <StatusBadge status={r.status} balance={r.balance} />
                <span className="w-24 text-right font-bold">{formatPeso(r.balance)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
