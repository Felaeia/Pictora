import { useMemo, useState } from 'react'
import { Camera, CircleCheck, Undo2 } from 'lucide-react'
import { useToast } from '../../context/toast'
import { errorMessage, pb } from '../../db/pocketbase'
import { useLiveList } from '../../hooks/useLiveList'
import { formatPeso, fullName } from '../../utils/formatters'
import { studioDay } from '../../utils/studioDay'
import type { Action, Registration } from '../../types'

export default function PhotographerPage() {
  const { notify } = useToast()
  const [today] = useState(() => studioDay())
  // The server only sends cashier-confirmed clients to this role (collection API rule).
  const { items, error } = useLiveList<Registration>('registrations', {
    filter: `status = "confirmed" || status = "shooting" || (status = "done" && queue_day = "${today}")`,
    sort: 'queue_number',
    expand: 'client_type,course',
  })
  const [busyId, setBusyId] = useState('')

  const { shooting, waiting, finished } = useMemo(() => {
    const all = items ?? []
    return {
      shooting: all.filter((r) => r.status === 'shooting'),
      waiting: all.filter((r) => r.status === 'confirmed'),
      finished: all.filter((r) => r.status === 'done').reverse(),
    }
  }, [items])

  const run = async (r: Registration, action: Action, message: string) => {
    setBusyId(r.id)
    try {
      await pb.send(`/api/pictora/registrations/${r.id}/action`, { method: 'POST', body: { action } })
      notify(message)
    } catch (e) {
      notify(errorMessage(e), 'error')
    } finally {
      setBusyId('')
    }
  }

  const next = waiting[0]

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-xl">Photo queue</h1>
        <p className="text-muted">{waiting.length} waiting · {shooting.length} on set · {finished.length} done today</p>
      </div>

      {error && <p role="alert" className="mt-4 font-medium text-bad">{error}</p>}
      {items === null && !error && <p className="mt-6 text-muted">Loading…</p>}

      {items && (
        <>
          <section aria-labelledby="on-set" className="mt-6">
            <h2 id="on-set" className="text-lg">On set</h2>
            {shooting.length === 0 ? (
              <div className="panel mt-2 flex flex-wrap items-center justify-between gap-4 p-5">
                <p className="text-muted">{next ? `Next up is number ${next.queue_number}, ${fullName(next)}.` : 'Nobody is waiting yet. Clients appear here once the cashier confirms payment.'}</p>
                {next && (
                  <button type="button" className="btn btn-primary" disabled={busyId === next.id} onClick={() => run(next, 'call', `Calling number ${next.queue_number}.`)}>
                    <Camera className="size-5" /> Call number {next.queue_number}
                  </button>
                )}
              </div>
            ) : (
              <ul className="mt-2 space-y-3">
                {shooting.map((r) => (
                  <li key={r.id} className="panel flex flex-wrap items-center gap-x-6 gap-y-3 border-accent p-5">
                    <p className="text-display font-extrabold text-accent" aria-label={`Queue number ${r.queue_number}`}>{r.queue_number}</p>
                    <div className="min-w-0 flex-1">
                      <p className="text-lg font-bold">{fullName(r)}</p>
                      <p className="text-muted">{r.lines.map((l) => l.name).join(' + ')}</p>
                      <p className="hint">{r.pictorial_id} · {r.expand?.course?.code || r.expand?.client_type?.name}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className="btn" disabled={busyId === r.id} onClick={() => run(r, 'requeue', 'Back in the queue.')}><Undo2 className="size-5" /> Back to queue</button>
                      <button type="button" className="btn btn-primary" disabled={busyId === r.id} onClick={() => run(r, 'complete', `${r.first_name} is done.`)}><CircleCheck className="size-5" /> Shoot done</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="waiting" className="mt-8">
            <h2 id="waiting" className="text-lg">Waiting</h2>
            {waiting.length === 0 ? <p className="mt-2 text-muted">The queue is empty.</p> : (
              <ul className="panel divide-line mt-2">
                {waiting.map((r, i) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
                    <p className="w-14 text-xl font-extrabold leading-none" aria-label={`Queue number ${r.queue_number}`}>{r.queue_number}</p>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{fullName(r)}{i === 0 && <span className="ml-2 font-semibold text-accent">Next</span>}</p>
                      <p className="truncate hint">{r.lines[0]?.name} · {r.expand?.course?.code || r.expand?.client_type?.name}{r.balance > 0 ? ` · ${formatPeso(r.balance)} balance` : ''}</p>
                    </div>
                    <button type="button" className="btn btn-sm" disabled={busyId === r.id} onClick={() => run(r, 'call', `Calling number ${r.queue_number}.`)}>Call now</button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {finished.length > 0 && (
            <section aria-labelledby="finished" className="mt-8">
              <h2 id="finished" className="text-lg">Done today</h2>
              <ul className="panel divide-line mt-2">
                {finished.map((r) => (
                  <li key={r.id} className="flex items-center gap-4 px-4 py-3">
                    <span className="w-14 font-bold text-muted">{r.queue_number}</span>
                    <span className="flex-1 truncate">{fullName(r)}</span>
                    <span className="hint">{r.balance > 0 ? `${formatPeso(r.balance)} due at cashier` : 'Paid'}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </main>
  )
}
