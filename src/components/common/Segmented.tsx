interface Option<T extends string> { value: T; label: string }

interface Props<T extends string> {
  name: string
  legend: string
  options: Option<T>[]
  value: T | ''
  onChange: (v: T) => void
}

/** A connected choice control built on real radio inputs (keyboard and screen reader friendly). */
export function Segmented<T extends string>({ name, legend, options, value, onChange }: Props<T>) {
  return (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className="flex flex-wrap overflow-hidden rounded-xl border border-line bg-panel">
        {options.map((o) => (
          <label
            key={o.value}
            className="relative flex min-h-11 min-w-0 flex-1 cursor-pointer items-center justify-center border-r border-line px-3 text-center font-semibold last:border-r-0 transition-colors duration-150 hover:bg-wash has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-info"
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
