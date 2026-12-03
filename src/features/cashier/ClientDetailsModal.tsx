import { useEffect, useState } from 'react'
import { Printer } from 'lucide-react'
import { Modal } from '../../components/common/Modal'
import { StatusBadge } from '../../components/StatusBadge'
import { useToast } from '../../context/toast'
import { errorMessage, pb } from '../../db/pocketbase'
import { PrintReceiptModal } from '../receipts/PrintReceiptModal'
import { formatContact, formatDateTime, formatPeso, fullName } from '../../utils/formatters'
import type { Payment, Registration } from '../../types'

interface Props { reg: Registration; studioName: string; onClose: () => void }

export function ClientDetailsModal({ reg, studioName, onClose }: Props) {
  const { notify } = useToast()
  const [payments, setPayments] = useState<Payment[] | null>(null)
  const [signatureUrl, setSignatureUrl] = useState('')
  const [queue, setQueue] = useState(String(reg.queue_number))
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [busy, setBusy] = useState(false)
  const [printing, setPrinting] = useState<Payment | null>(null)

  useEffect(() => {
    let alive = true
    const load = async () => {
      try {
        const rows = await pb.collection('payments').getFullList<Payment>({ filter: `registration = "${reg.id}"`, sort: 'created', expand: 'cashier' })
        if (alive) setPayments(rows)
      } catch { if (alive) setPayments([]) }
    }
    void load()
    return () => { alive = false }
  }, [reg.id, reg.paid])

  useEffect(() => {
    let alive = true
    // The signature is a protected file: it needs a short-lived file token.
    pb.files.getToken()
      .then((token) => { if (alive) setSignatureUrl(pb.files.getURL(reg, reg.signature, { token })) })
      .catch(() => {})
    return () => { alive = false }
  }, [reg])

  const act = async (body: Record<string, unknown>, ok: string) => {
    setBusy(true)
    try {
      await pb.send(`/api/pictora/registrations/${reg.id}/action`, { method: 'POST', body })
      notify(ok)
      return true
    } catch (e) {
      notify(errorMessage(e), 'error')
      return false
    } finally {
      setBusy(false)
    }
  }

  const waiting = reg.status === 'submitted' || reg.status === 'confirmed'
  const newQueue = Number(queue)

  if (printing) return <PrintReceiptModal reg={reg} payment={printing} studioName={studioName} onClose={() => setPrinting(null)} />

  return (
    <Modal title={fullName(reg)} onClose={onClose} size="lg" busy={busy}>
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge status={reg.status} balance={reg.balance} />
        <span className="font-semibold">{reg.pictorial_id}</span>
        <span className="text-muted">Queue number {reg.queue_number}</span>
      </div>

      <dl className="mt-4 grid grid-cols-[8rem_1fr] gap-y-1">
        <dt className="text-muted">Contact</dt><dd>{formatContact(reg.contact)}</dd>
        <dt className="text-muted">Client type</dt><dd>{reg.expand?.client_type?.name}</dd>
        {reg.expand?.course && <><dt className="text-muted">Course</dt><dd>{reg.expand.course.code || reg.expand.course.name}</dd></>}
        <dt className="text-muted">Registered</dt><dd>{formatDateTime(reg.created)}</dd>
      </dl>

      <h3 className="mt-6 text-base">Order</h3>
      <table className="mt-1 w-full">
        <tbody className="divide-y divide-line">
          {reg.lines.map((l) => (
            <tr key={l.id}><td className="py-1.5">{l.name}</td><td className="py-1.5 text-right">{formatPeso(l.price)}</td></tr>
          ))}
          <tr><td className="py-1.5 font-bold">Total</td><td className="py-1.5 text-right font-bold">{formatPeso(reg.total)}</td></tr>
          <tr><td className="py-1.5">Paid</td><td className="py-1.5 text-right">{formatPeso(reg.paid)}</td></tr>
          <tr><td className="py-1.5 font-bold">Balance</td><td className="py-1.5 text-right font-bold">{formatPeso(reg.balance)}</td></tr>
        </tbody>
      </table>

      <h3 className="mt-6 text-base">Payments</h3>
      {payments === null ? <p className="mt-1 text-muted">Loading…</p> : payments.length === 0 ? <p className="mt-1 text-muted">No payments yet.</p> : (
        <ul className="divide-line mt-1">
          {payments.map((p) => (
            <li key={p.id} className="flex min-h-12 items-center justify-between gap-3 py-1.5">
              <span>
                <span className="font-semibold">{p.receipt_no}</span> · {formatPeso(p.amount)}
                <span className="block hint">{formatDateTime(p.created)}{p.expand?.cashier ? `, ${p.expand.cashier.name}` : ''}</span>
              </span>
              <button type="button" className="btn btn-sm" onClick={() => setPrinting(p)}><Printer className="size-4" /> Receipt</button>
            </li>
          ))}
        </ul>
      )}

      {signatureUrl && (
        <>
          <h3 className="mt-6 text-base">Signature</h3>
          <img src={signatureUrl} alt={`Signature of ${fullName(reg)}`} className="mt-1 h-24 rounded-lg border border-line bg-white" />
        </>
      )}

      {waiting && (
        <>
          <h3 className="mt-6 text-base">Adjust queue number</h3>
          <form
            className="mt-1 flex items-end gap-2"
            onSubmit={async (e) => { e.preventDefault(); await act({ action: 'move', queueNumber: newQueue }, `Queue number is now ${newQueue}.`) }}
          >
            <div className="w-32">
              <label htmlFor="queue" className="label">New number</label>
              <input id="queue" className="input" type="number" min={1} max={9999} value={queue} onChange={(e) => setQueue(e.target.value)} />
            </div>
            <button type="submit" className="btn" disabled={busy || !Number.isInteger(newQueue) || newQueue === reg.queue_number}>Save</button>
          </form>

          <div className="mt-6 border-t border-line pt-4">
            {!confirmCancel ? (
              <button type="button" className="btn btn-danger" onClick={() => setConfirmCancel(true)}>Cancel registration</button>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-semibold">{reg.paid > 0 ? 'This client has paid. Cancelling needs an administrator and any refund is handled outside this system.' : 'Cancel this registration?'}</span>
                <button type="button" className="btn btn-danger" disabled={busy} onClick={async () => { if (await act({ action: 'cancel' }, 'Registration cancelled.')) onClose() }}>Yes, cancel it</button>
                <button type="button" className="btn btn-quiet" onClick={() => setConfirmCancel(false)}>Keep</button>
              </div>
            )}
          </div>
        </>
      )}
    </Modal>
  )
}
