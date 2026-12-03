import { useState, type FormEvent } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { Modal } from '../../../components/common/Modal'
import { useToast } from '../../../context/toast'
import { errorMessage, pb } from '../../../db/pocketbase'
import { useAuth } from '../../../hooks/useAuth'
import { useLiveList } from '../../../hooks/useLiveList'
import type { Role, Staff } from '../../../types'

const ROLES: Role[] = ['admin', 'cashier', 'photographer']

export function StaffTab() {
  const { items, error } = useLiveList<Staff & { collectionId: string; collectionName: string }>('users', { sort: 'username' })
  const [editing, setEditing] = useState<Staff | 'new' | null>(null)

  return (
    <div>
      <div className="flex justify-end">
        <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}><Plus className="size-5" /> Add staff</button>
      </div>
      {error && <p role="alert" className="mt-3 font-medium text-bad">{error}</p>}
      {items && (
        <ul className="panel divide-line mt-3">
          {items.map((u) => (
            <li key={u.id} className="flex items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{u.name || u.username}</p>
                <p className="hint">{u.username} · <span className="capitalize">{u.role}</span></p>
              </div>
              <button type="button" className="btn btn-sm" onClick={() => setEditing(u)}><Pencil className="size-4" /> Edit</button>
            </li>
          ))}
        </ul>
      )}
      {editing && <StaffModal key={editing === 'new' ? 'new' : editing.id} staff={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function StaffModal({ staff, onClose }: { staff: Staff | null; onClose: () => void }) {
  const { notify } = useToast()
  const { user } = useAuth()
  const [username, setUsername] = useState(staff?.username ?? '')
  const [name, setName] = useState(staff?.name ?? '')
  const [role, setRole] = useState<Role>(staff?.role ?? 'cashier')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const self = staff?.id === user?.id

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const body: Record<string, unknown> = { username: username.trim(), name: name.trim(), role }
      if (password) { body.password = password; body.passwordConfirm = password }
      if (staff) await pb.collection('users').update(staff.id, body)
      else await pb.collection('users').create({ ...body, email: `${username.trim().toLowerCase()}@pictora.local`, emailVisibility: false, verified: true })
      notify('Staff account saved.')
      onClose()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await pb.collection('users').delete(staff!.id)
      notify('Staff account deleted.')
      onClose()
    } catch (err) {
      setError(errorMessage(err))
      setConfirmDelete(false)
      setBusy(false)
    }
  }

  return (
    <Modal
      title={staff ? 'Edit staff account' : 'Add staff account'}
      onClose={onClose}
      busy={busy}
      footer={<>
        {staff && !self && !confirmDelete && <button type="button" className="btn btn-danger mr-auto" onClick={() => setConfirmDelete(true)} disabled={busy}>Delete</button>}
        {staff && !self && confirmDelete && <button type="button" className="btn btn-danger mr-auto" onClick={remove} disabled={busy}>Yes, delete it</button>}
        <button type="button" className="btn" onClick={onClose} disabled={busy}>Cancel</button>
        <button type="submit" form="staff-form" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </>}
    >
      <form id="staff-form" onSubmit={save} className="space-y-4">
        <div>
          <label htmlFor="s-username" className="label">Username</label>
          <input id="s-username" className="input" autoCapitalize="none" value={username} onChange={(e) => setUsername(e.target.value)} minLength={3} required />
        </div>
        <div>
          <label htmlFor="s-name" className="label">Full name</label>
          <input id="s-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label htmlFor="s-role" className="label">Role</label>
          <select id="s-role" className="input" value={role} onChange={(e) => setRole(e.target.value as Role)} disabled={self}>
            {ROLES.map((r) => <option key={r} value={r} className="capitalize">{r}</option>)}
          </select>
          {self && <p className="hint mt-1">You cannot change your own role.</p>}
        </div>
        <div>
          <label htmlFor="s-password" className="label">{staff ? 'New password (leave empty to keep)' : 'Password'}</label>
          <input id="s-password" className="input" type="password" autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required={!staff} />
          <p className="hint mt-1">At least 8 characters.</p>
        </div>
        {error && <p role="alert" className="font-medium text-bad">{error}</p>}
      </form>
    </Modal>
  )
}
