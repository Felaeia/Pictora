import { useEffect, useState, type FormEvent } from 'react'
import { CircleCheck, Printer } from 'lucide-react'
import { Modal } from '../../components/common/Modal'
import { errorMessage, pb } from '../../db/pocketbase'
import { PrintReceiptModal } from '../receipts/PrintReceiptModal'
import { formatPeso, fullName } from '../../utils/formatters'
import type { PayMethod, Payment, Pkg, Registration } from '../../types'

interface Result { paymentId: string; receiptNo: string; kind: string; status: string; paid: number; balance: number }
interface Props { reg: Registration; studioName: string; onClose: () => void }

export function PaymentModal({ reg, studioName, onClose }: Props) {
  const [minFirst, setMinFirst] = useState<number | null>(null)
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<PayMethod>('cash')
  const [remarks, setRemarks] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [printing, setPrinting] = useState<{ payment: Payment; reg: Registration } | null>(null)

  const firstPayment = reg.paid === 0
  // The first payment must reach the package's minimum downpayment (or pay in full).
  useEffect(() => {
    let alive = true
    pb.collection('packages').getOne<Pkg>(reg.package)
      .then((p) => { if (alive) setMinFirst(Math.min(p.min_downpayment, reg.balance)) })
      .catch(() => { if (alive) setMinFirst(1) })
    return () => { alive = false }
  }, [reg.package, reg.balance])

  const min = firstPayment ? Math.max(minFirst ?? 1, 1) : 1
  const value = Number(amount)
  const valid = Number.isInteger(value) && value >= min && value <= reg.balance

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!valid) return
    setBusy(true)
    setError('')
    try {
      setResult(await pb.send<Result>(`/api/pictora/registrations/${reg.id}/payments`, { method: 'POST', body: { amount: value, method, remarks } }))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const openReceipt = async () => {
    if (!result) return
    try {
      const [payment, fresh] = await Promise.all([
        pb.collection('payments').getOne<Payment>(result.paymentId, { expand: 'cashier' }),
        pb.collection('registrations').getOne<Registration>(reg.id),
      ])
      setPrinting({ payment, reg: fresh })
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  if (printing) return <PrintReceiptModal reg={printing.reg} payment={printing.payment} studioName={studioName} onClose={onClose} />

  if (result) {
    return (
      <Modal
        title="Payment recorded"
        onClose={onClose}
        footer={<>
          <button type="button" className="btn" onClick={onClose}>Done</button>
          <button type="button" className="btn btn-primary" onClick={openReceipt}><Printer className="size-5" /> Print receipt</button>
        </>}
      >
        <p className="flex items-center gap-2 font-semibold text-ok"><CircleCheck className="size-5" /> Receipt {result.receiptNo}</p>
        <p className="mt-3">{fullName(reg)} paid {formatPeso(value)}.</p>
        <p className="mt-1">{result.balance > 0 ? `Balance left: ${formatPeso(result.balance)}.` : 'Fully paid.'}</p>
        {result.status === 'confirmed' && <p className="mt-3 rounded-lg bg-info-wash px-3 py-2 font-medium text-info">Confirmed. {reg.first_name} is now in the photographer queue as number {reg.queue_number}.</p>}
        {error && <p role="alert" className="mt-3 font-medium text-bad">{error}</p>}
      </Modal>
    )
  }

  return (
    <Modal
      title={`Take payment: ${fullName(reg)}`}
      onClose={onClose}
      busy={busy}
      footer={<>
        <button type="button" className="btn" onClick={onClose} disabled={busy}>Cancel</button>
        <button type="submit" form="payment-form" className="btn btn-primary" disabled={!valid || busy}>{busy ? 'Saving…' : 'Record payment'}</button>
      </>}
    >
      <dl className="grid grid-cols-2 gap-y-1">
        <dt className="text-muted">Pictorial ID</dt><dd className="text-right font-semibold">{reg.pictorial_id}</dd>
        <dt className="text-muted">Total</dt><dd className="text-right font-semibold">{formatPeso(reg.total)}</dd>
        <dt className="text-muted">Paid so far</dt><dd className="text-right font-semibold">{formatPeso(reg.paid)}</dd>
        <dt className="text-muted">Balance</dt><dd className="text-right text-lg font-bold">{formatPeso(reg.balance)}</dd>
      </dl>

      <form id="payment-form" onSubmit={submit} className="mt-5 space-y-4">
        <div>
          <label htmlFor="amount" className="label">Amount received (pesos)</label>
          <input id="amount" className="input text-lg font-bold" type="number" inputMode="numeric" min={min} max={reg.balance} step={1} value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus required />
          <div className="mt-2 flex flex-wrap gap-2">
            {firstPayment && min < reg.balance && <button type="button" className="btn btn-sm" onClick={() => setAmount(String(min))}>Minimum {formatPeso(min)}</button>}
            <button type="button" className="btn btn-sm" onClick={() => setAmount(String(reg.balance))}>Full balance {formatPeso(reg.balance)}</button>
          </div>
          {firstPayment && <p className="hint mt-2">The first payment must be at least {formatPeso(min)} to confirm this registration.</p>}
        </div>
        <div>
          <label htmlFor="method" className="label">Payment method</label>
          <select id="method" className="input" value={method} onChange={(e) => setMethod(e.target.value as PayMethod)}>
            <option value="cash">Cash</option>
            <option value="ewallet">E-wallet (checked at the counter)</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label htmlFor="remarks" className="label">Remarks (optional)</label>
          <input id="remarks" className="input" value={remarks} onChange={(e) => setRemarks(e.target.value)} maxLength={200} />
        </div>
        {error && <p role="alert" className="font-medium text-bad">{error}</p>}
      </form>
    </Modal>
  )
}
