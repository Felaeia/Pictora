import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  size?: 'md' | 'lg'
  /** While true the dialog cannot be closed (a save is running). */
  busy?: boolean
}

export function Modal({ title, onClose, children, footer, size = 'md', busy = false }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || busy) return
      // Only the top dialog closes on Escape.
      const all = document.querySelectorAll('[role=dialog]')
      if (all[all.length - 1] === ref.current) onClose()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previous?.focus()
    }
  }, [onClose, busy])

  return createPortal(
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-ink/55 sm:items-center sm:p-6 print:hidden"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose() }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`flex max-h-[100dvh] w-full flex-col bg-panel shadow-lift outline-none sm:max-h-[90dvh] sm:rounded-2xl ${size === 'lg' ? 'sm:max-w-3xl' : 'sm:max-w-lg'} rounded-t-2xl`}
      >
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <h2 className="text-lg">{title}</h2>
          <button type="button" className="btn btn-quiet size-11 !min-h-0 !p-0" onClick={onClose} disabled={busy} aria-label="Close">
            <X className="size-5" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}
