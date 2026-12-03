import { useState, type FormEvent } from 'react'
import { useToast } from '../../../context/toast'
import { errorMessage, pb } from '../../../db/pocketbase'
import type { Settings } from '../../../types'
import { registrationUrl, useSettings } from '../studioSettings'

export function StudioTab() {
  const { settings, loaded } = useSettings()
  if (!loaded) return <p className="text-muted">Loading…</p>
  if (!settings) return <p role="alert" className="font-medium text-bad">The settings record is missing. Restore it from the PocketBase dashboard.</p>
  return <StudioForm key={settings.id} initial={settings} />
}

function StudioForm({ initial }: { initial: Settings }) {
  const { notify } = useToast()
  const [form, setForm] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setForm((f) => ({ ...f, [k]: v }))

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await pb.collection('settings').update(form.id, {
        studio_name: form.studio_name.trim(), wifi_ssid: form.wifi_ssid.trim(), wifi_password: form.wifi_password,
        wifi_security: form.wifi_security, base_url: form.base_url.trim(),
      })
      notify('Studio settings saved.')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} className="panel max-w-xl space-y-4 p-5">
      <div>
        <label htmlFor="studio" className="label">Studio name</label>
        <input id="studio" className="input" value={form.studio_name} onChange={(e) => set('studio_name', e.target.value)} />
      </div>
      <div>
        <label htmlFor="ssid" className="label">Wi-Fi name (QR code 1)</label>
        <input id="ssid" className="input" value={form.wifi_ssid} onChange={(e) => set('wifi_ssid', e.target.value)} />
      </div>
      <div>
        <label htmlFor="wifipw" className="label">Wi-Fi password</label>
        <input id="wifipw" className="input" type={showPassword ? 'text' : 'password'} autoComplete="off" value={form.wifi_password} onChange={(e) => set('wifi_password', e.target.value)} disabled={form.wifi_security === 'nopass'} />
        <label className="mt-1 flex min-h-11 cursor-pointer items-center gap-2">
          <input type="checkbox" className="size-5 accent-accent" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} /> Show password
        </label>
      </div>
      <div>
        <label htmlFor="sec" className="label">Wi-Fi security</label>
        <select id="sec" className="input" value={form.wifi_security} onChange={(e) => set('wifi_security', e.target.value as Settings['wifi_security'])}>
          <option value="WPA">WPA or WPA2</option>
          <option value="WEP">WEP</option>
          <option value="nopass">Open network (no password)</option>
        </select>
      </div>
      <div>
        <label htmlFor="base" className="label">Studio address (QR code 2)</label>
        <input id="base" className="input" inputMode="url" autoCapitalize="none" placeholder="http://192.168.1.10:8090" value={form.base_url} onChange={(e) => set('base_url', e.target.value)} />
        <p className="hint mt-1">The address of this PC on the studio Wi-Fi, shown when you start it with run.bat. QR code 2 opens {registrationUrl(form)}</p>
      </div>
      {error && <p role="alert" className="font-medium text-bad">{error}</p>}
      <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button>
    </form>
  )
}
