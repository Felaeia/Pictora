import { createPortal } from 'react-dom'
import { Printer } from 'lucide-react'
import { Modal } from '../../components/common/Modal'
import type { Payment, Registration } from '../../types'
import { ReceiptSheet } from './ReceiptSheet'

interface Props { reg: Registration; payment: Payment; studioName: string; onClose: () => void }

export function PrintReceiptModal({ reg, payment, studioName, onClose }: Props) {
  const sheet = <ReceiptSheet reg={reg} payment={payment} studioName={studioName} cashierName={payment.expand?.cashier?.name ?? ''} />
  return (
    <>
      <Modal
        title={`Receipt ${payment.receipt_no}`}
        onClose={onClose}
        footer={<>
          <button type="button" className="btn" onClick={onClose}>Close</button>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}><Printer className="size-5" /> Print</button>
        </>}
      >
        <div className="rounded-lg border border-line bg-white p-3">{sheet}</div>
      </Modal>
      {/* The copy the browser prints: index.css hides everything except .print-root */}
      {createPortal(<div className="print-root">{sheet}</div>, document.body)}
    </>
  )
}
