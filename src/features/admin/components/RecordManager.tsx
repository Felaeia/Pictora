import { useState, type FormEvent, type ReactNode } from 'react'
import { Pencil, Plus } from 'lucide-react'
import type { RecordModel } from 'pocketbase'
import { Modal } from '../../../components/common/Modal'
import { useToast } from '../../../context/toast'
import { errorMessage, pb } from '../../../db/pocketbase'
import { useLiveList } from '../../../hooks/useLiveList'

export type FieldDef =
  | { key: string; label: string; type: 'text' | 'textarea'; required?: boolean }
  | { key: string; label: string; type: 'number'; hint?: string }
  | { key: string; label: string; type: 'bool' }
  | { key: string; label: string; type: 'multi'; source: string; hint: string }

interface Props {
  collection: string
  /** Singular name for buttons: "package". */
  noun: string
  fields: FieldDef[]
  /** One line under the name in the list. */
  summary: (item: RecordModel) => ReactNode
  defaults?: Record<string, unknown>
}

type Draft = Record<string, unknown>

/** List + add/edit popup for one catalog collection (packages, add-ons, client types, courses). */
export function RecordManager({ collection, noun, fields, summary, defaults = {} }: Props) {
  const { notify } = useToast()
  const { items, error } = useLiveList<RecordModel>(collection, { sort: 'name' })
  const [editing, setEditing] = useState<{ id: string | null; draft: Draft } | null>(null)

  if (error) return <p role="alert" className="font-medium text-bad">{error}</p>

  const open = (item?: RecordModel) =>
    setEditing(item ? { id: item.id, draft: { ...item } } : { id: null, draft: { active: true, ...defaults } })

  return (
    <div>
      <div className="flex justify-end">
        <button type="button" className="btn btn-primary" onClick={() => open()}><Plus className="size-5" /> Add {noun}</button>
      </div>
      {items === null ? <p className="mt-4 text-muted">Loading…</p> : items.length === 0 ? <p className="mt-6 text-center text-muted">Nothing here yet.</p> : (
        <ul className="panel divide-line mt-3">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{String(item.name)}{!item.active && <span className="ml-2 font-semibold text-muted">Hidden from clients</span>}</p>
                <p className="truncate hint">{summary(item)}</p>
              </div>
              <button type="button" className="btn btn-sm" onClick={() => open(item)}><Pencil className="size-4" /> Edit</button>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <EditModal
          key={editing.id ?? 'new'}
          collection={collection}
          noun={noun}
          fields={fields}
          id={editing.id}
          initial={editing.draft}
          onClose={() => setEditing(null)}
          notify={notify}
        />
      )}
    </div>
  )
}

interface EditProps {
  collection: string
  noun: string
  fields: FieldDef[]
  id: string | null
  initial: Draft
  onClose: () => void
  notify: (m: string, k?: 'ok' | 'error') => void
}

function EditModal({ collection, noun, fields, id, initial, onClose, notify }: EditProps) {
  const [draft, setDraft] = useState<Draft>(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const set = (key: string, value: unknown) => setDraft((d) => ({ ...d, [key]: value }))

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const body: Draft = { active: !!draft.active }
      for (const f of fields) {
        const v = draft[f.key]
        body[f.key] = f.type === 'number' ? Number(v || 0) : f.type === 'bool' ? !!v : f.type === 'multi' ? (v ?? []) : String(v ?? '').trim()
      }
      if (id) await pb.collection(collection).update(id, body)
      else await pb.collection(collection).create(body)
      notify(`${noun[0].toUpperCase()}${noun.slice(1)} saved.`)
      onClose()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await pb.collection(collection).delete(id!)
      notify(`${noun[0].toUpperCase()}${noun.slice(1)} deleted.`)
      onClose()
    } catch {
      setError(`This ${noun} is used by registrations, so it cannot be deleted. Hide it from clients instead.`)
      setConfirmDelete(false)
      setBusy(false)
    }
  }

  return (
    <Modal
      title={id ? `Edit ${noun}` : `Add ${noun}`}
      onClose={onClose}
      busy={busy}
      footer={<>
        {id && !confirmDelete && <button type="button" className="btn btn-danger mr-auto" onClick={() => setConfirmDelete(true)} disabled={busy}>Delete</button>}
        {id && confirmDelete && <button type="button" className="btn btn-danger mr-auto" onClick={remove} disabled={busy}>Yes, delete it</button>}
        <button type="button" className="btn" onClick={onClose} disabled={busy}>Cancel</button>
        <button type="submit" form="record-form" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </>}
    >
      <form id="record-form" onSubmit={save} className="space-y-4">
        {fields.map((f) => <Field key={f.key} def={f} value={draft[f.key]} onChange={(v) => set(f.key, v)} />)}
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
          <input type="checkbox" className="size-5 accent-accent" checked={!!draft.active} onChange={(e) => set('active', e.target.checked)} />
          Available to clients
        </label>
        {error && <p role="alert" className="font-medium text-bad">{error}</p>}
      </form>
    </Modal>
  )
}

function Field({ def, value, onChange }: { def: FieldDef; value: unknown; onChange: (v: unknown) => void }) {
  const id = `f-${def.key}`
  if (def.type === 'bool') {
    return (
      <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
        <input type="checkbox" className="size-5 accent-accent" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
        {def.label}
      </label>
    )
  }
  if (def.type === 'multi') return <MultiPick def={def} value={(value as string[]) ?? []} onChange={onChange} />
  return (
    <div>
      <label htmlFor={id} className="label">{def.label}</label>
      {def.type === 'textarea' ? (
        <textarea id={id} className="input" value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input
          id={id}
          className="input"
          type={def.type === 'number' ? 'number' : 'text'}
          inputMode={def.type === 'number' ? 'numeric' : undefined}
          min={def.type === 'number' ? 0 : undefined}
          step={def.type === 'number' ? 1 : undefined}
          required={def.type === 'text' && def.required}
          value={String(value ?? '')}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {def.type === 'number' && def.hint && <p className="hint mt-1">{def.hint}</p>}
    </div>
  )
}

function MultiPick({ def, value, onChange }: { def: Extract<FieldDef, { type: 'multi' }>; value: string[]; onChange: (v: string[]) => void }) {
  const { items } = useLiveList<RecordModel>(def.source, { sort: 'name', live: false })
  return (
    <fieldset>
      <legend className="label">{def.label}</legend>
      <p className="hint mb-1">{def.hint}</p>
      <div className="max-h-48 overflow-y-auto rounded-xl border border-line">
        {(items ?? []).map((o) => (
          <label key={o.id} className="flex min-h-11 cursor-pointer items-center gap-3 border-b border-line px-3 last:border-b-0">
            <input
              type="checkbox"
              className="size-5 accent-accent"
              checked={value.includes(o.id)}
              onChange={(e) => onChange(e.target.checked ? [...value, o.id] : value.filter((x) => x !== o.id))}
            />
            {String(o.name)}
          </label>
        ))}
        {items?.length === 0 && <p className="p-3 text-muted">Nothing to choose from yet.</p>}
      </div>
    </fieldset>
  )
}
