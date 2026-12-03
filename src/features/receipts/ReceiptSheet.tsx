import type { Payment, Registration } from '../../types'
import { formatDateTime, formatPeso, fullName } from '../../utils/formatters'

const KIND: Record<Payment['kind'], string> = { downpayment: 'Downpayment', full: 'Full payment', final: 'Final payment' }
const METHOD: Record<Payment['method'], string> = { cash: 'Cash', ewallet: 'E-wallet', other: 'Other' }

interface Props { reg: Registration; payment: Payment; studioName: string; cashierName: string }

/** One receipt, printed twice on a sheet: client copy and studio copy, with a cut line between. */
export function ReceiptSheet({ reg, payment, studioName, cashierName }: Props) {
  const copy = (label: string) => (
    <section className="px-1 py-4 text-[13px] leading-5 text-black" style={{ breakInside: 'avoid' }}>
      <header className="flex items-start justify-between gap-4 border-b border-black pb-2">
        <div>
          <h2 className="text-base font-bold">{studioName}</h2>
          <p>Official receipt</p>
        </div>
        <div className="text-right">
          <p className="font-bold">{payment.receipt_no}</p>
          <p>{formatDateTime(payment.created)}</p>
          <p className="font-semibold">{label}</p>
        </div>
      </header>

      <dl className="mt-2 grid grid-cols-[7rem_1fr] gap-x-3">
        <dt>Client</dt><dd className="font-semibold">{fullName(reg)}</dd>
        <dt>Pictorial ID</dt><dd>{reg.pictorial_id}</dd>
        <dt>Queue number</dt><dd>{reg.queue_number}</dd>
      </dl>

      <table className="mt-2 w-full border-collapse">
        <tbody>
          {reg.lines.map((l) => (
            <tr key={l.id} className="border-t border-black/30">
              <td className="py-0.5">{l.name}</td>
              <td className="py-0.5 text-right">{formatPeso(l.price)}</td>
            </tr>
          ))}
          <tr className="border-t border-black">
            <td className="py-0.5 font-semibold">Total</td>
            <td className="py-0.5 text-right font-semibold">{formatPeso(reg.total)}</td>
          </tr>
        </tbody>
      </table>

      <dl className="mt-2 grid grid-cols-[7rem_1fr] gap-x-3">
        <dt>This payment</dt>
        <dd className="font-bold">{formatPeso(payment.amount)} ({KIND[payment.kind]}, {METHOD[payment.method]})</dd>
        <dt>Paid so far</dt><dd>{formatPeso(reg.paid)}</dd>
        <dt>Balance</dt><dd className="font-bold">{formatPeso(reg.balance)}</dd>
      </dl>
      {reg.balance > 0 && <p className="mt-2">Photos are released after the balance is fully paid.</p>}
      <p className="mt-3">Received by {cashierName || 'cashier'}</p>
    </section>
  )

  return (
    <div className="bg-white">
      {copy('Client copy')}
      <hr className="border-t border-dashed border-black" />
      {copy('Studio copy')}
    </div>
  )
}
