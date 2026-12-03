import { useEffect, useRef, useState } from 'react'
import { Eraser } from 'lucide-react'

interface Props {
  /** Called with a PNG when the client lifts their finger, or null after Clear. */
  onChange: (png: Blob | null) => void
}

const W = 720
const H = 240

/** Touch / mouse signature box. Draws on a white canvas and hands back a PNG. */
export function SignaturePad({ onChange }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const [inked, setInked] = useState(false)

  const paintBackground = () => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = '#0f1b2d'
    ctx.lineWidth = 3.5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
  }

  useEffect(paintBackground, [])

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }
  }

  const start = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = e.currentTarget.getContext('2d')
    if (!ctx) return
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* keep drawing without capture */ }
    drawing.current = true
    const { x, y } = point(e)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 0.01, y) // a dot for a tap
    ctx.stroke()
  }

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    const ctx = e.currentTarget.getContext('2d')
    if (!ctx) return
    const { x, y } = point(e)
    ctx.lineTo(x, y)
    ctx.stroke()
  }

  const end = () => {
    if (!drawing.current) return
    drawing.current = false
    setInked(true)
    canvas.current?.toBlob((b) => onChange(b), 'image/png')
  }

  const clear = () => {
    paintBackground()
    setInked(false)
    onChange(null)
  }

  return (
    <div>
      <div className="relative overflow-hidden rounded-xl border border-line bg-white">
        <canvas
          ref={canvas}
          width={W}
          height={H}
          className="signature-canvas block h-auto w-full cursor-crosshair"
          aria-label="Signature box. Sign with your finger or mouse."
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
        />
        {!inked && <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-base text-muted">Sign here</p>}
      </div>
      <button type="button" className="btn btn-quiet btn-sm mt-1" onClick={clear} disabled={!inked}>
        <Eraser className="size-4" /> Clear signature
      </button>
    </div>
  )
}
