import { useState, type FormEvent } from 'react'
import { CircleCheck, Send } from 'lucide-react'
import { Segmented } from '../../components/common/Segmented'
import { SignaturePad } from '../../components/common/SignaturePad'
import { TERMS } from '../../constants/studio'
import { formatPeso } from '../../utils/formatters'
import type { Registration } from '../../types'
import { useCatalog, useRegistrationForm } from './useRegistrationForm'

const SAVED_KEY = 'pictora-last-registration'

type Saved = Pick<Registration, 'pictorial_id' | 'queue_number' | 'first_name' | 'last_name' | 'total'> & { minDown: number }

function loadSaved(): Saved | null {
  try { return JSON.parse(sessionStorage.getItem(SAVED_KEY) ?? 'null') } catch { return null }
}

interface Props {
  studioName: string
  /** Inside the staff app (Admin): no page chrome, staff wording, nothing kept in the browser. */
  embedded?: boolean
}

export function RegisterPage({ studioName, embedded = false }: Props) {
  const [done, setDone] = useState<Saved | null>(() => (embedded ? null : loadSaved()))
  const [round, setRound] = useState(0)

  if (done) {
    const Shell = embedded ? 'div' : 'main'
    const Heading = embedded ? 'h2' : 'h1'
    const another = () => { sessionStorage.removeItem(SAVED_KEY); setDone(null); setRound((n) => n + 1) }
    const pay = done.minDown > 0 ? `at least ${formatPeso(done.minDown)}` : 'the downpayment'
    return (
      <Shell className={embedded ? 'max-w-xl' : 'mx-auto w-full max-w-xl px-4 py-8 sm:py-12'}>
        <p className="flex items-center gap-2 font-semibold text-ok">
          <CircleCheck className="size-5" /> {embedded ? `${done.first_name} is registered` : `You are registered, ${done.first_name}`}
        </p>
        <Heading className="mt-3 text-xl">{embedded ? 'Send the client to the cashier' : 'Show this screen to the cashier'}</Heading>
        <div className="panel mt-5 p-6 text-center">
          <p className="hint">{embedded ? 'Queue number' : 'Your queue number'}</p>
          <p className="text-display font-extrabold tracking-tight">{done.queue_number}</p>
          <p className="mt-4 hint">Pictorial ID</p>
          <p className="text-lg font-bold tracking-wide">{done.pictorial_id}</p>
        </div>
        {embedded ? (
          <ol className="mt-6 list-decimal space-y-2 pl-5">
            <li>Give the client their Pictorial ID and queue number.</li>
            <li>Take the first payment on the <a className="font-semibold underline" href="#/cashier">Cashier page</a>: {pay} of the {formatPeso(done.total)} total. The client joins the photo queue once paid.</li>
          </ol>
        ) : (
          <ol className="mt-6 list-decimal space-y-2 pl-5">
            <li>Go to the cashier counter and give your Pictorial ID.</li>
            <li>Pay {pay} of your {formatPeso(done.total)} total. Your registration is confirmed once you pay.</li>
            <li>Wait for your queue number to be called by the photographer.</li>
            <li>Pay any balance before you claim your photos.</li>
          </ol>
        )}
        <button type="button" className="btn mt-8" onClick={another}>{embedded ? 'Register another client' : 'Register someone else'}</button>
      </Shell>
    )
  }

  // `round` remounts the form, so every new client starts with empty fields.
  return <RegistrationForm key={round} studioName={studioName} embedded={embedded} onDone={setDone} />
}

function RegistrationForm({ studioName, embedded, onDone }: { studioName: string; embedded: boolean; onDone: (saved: Saved) => void }) {
  const { catalog, error: catalogError } = useCatalog()
  const form = useRegistrationForm(catalog)
  const { values: v, set } = form
  const Shell = embedded ? 'div' : 'main'

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const minDown = form.selectedPackage ? Math.min(form.selectedPackage.min_downpayment, form.total) : 0
    const reg = await form.submit()
    if (!reg) return
    const saved: Saved = { pictorial_id: reg.pictorial_id, queue_number: reg.queue_number, first_name: reg.first_name, last_name: reg.last_name, total: reg.total, minDown }
    if (!embedded) sessionStorage.setItem(SAVED_KEY, JSON.stringify(saved))
    onDone(saved)
    window.scrollTo({ top: 0 })
  }

  return (
    <Shell className={embedded ? 'max-w-2xl' : 'mx-auto w-full max-w-2xl px-4 pb-40 pt-8 sm:pt-12'}>
      {embedded ? (
        <>
          <h2 className="text-lg">Register a client</h2>
          <p className="mt-1 max-w-[56ch] text-muted">Fill this in with the client, for example at the counter. They sign on this screen, then pay at the cashier.</p>
        </>
      ) : (
        <>
          <h1 className="text-display font-extrabold">Register for your pictorial</h1>
          <p className="mt-3 max-w-[48ch] text-muted">
            Enter your details, choose a package and sign. The cashier confirms your payment at {studioName}, then you join the photo queue.
          </p>
        </>
      )}

      {catalogError && <p role="alert" className="mt-6 rounded-lg bg-bad-wash px-3 py-2 font-medium text-bad">{catalogError}</p>}
      {!catalog && !catalogError && <p className="mt-8 text-muted">Loading packages…</p>}

      {catalog && (
        <form onSubmit={onSubmit} className="mt-8">
          <section className="space-y-4 border-t border-line py-6" aria-labelledby="about">
            <h2 id="about" className="text-lg">About you</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="first" className="label">First name</label>
                <input id="first" className="input" autoComplete="given-name" value={v.firstName} onChange={(e) => set.setFirstName(e.target.value)} maxLength={80} />
              </div>
              <div>
                <label htmlFor="last" className="label">Last name</label>
                <input id="last" className="input" autoComplete="family-name" value={v.lastName} onChange={(e) => set.setLastName(e.target.value)} maxLength={80} />
              </div>
            </div>
            <div>
              <label htmlFor="contact" className="label">Mobile number</label>
              <input id="contact" className="input" type="tel" inputMode="tel" autoComplete="tel" placeholder="0917 123 4567" value={v.contact} onChange={(e) => set.setContact(e.target.value)} maxLength={40} />
            </div>
            <Segmented
              name="client-type"
              legend="I am a"
              options={catalog.clientTypes.map((c) => ({ value: c.id, label: c.name }))}
              value={v.clientTypeId}
              onChange={set.pickClientType}
            />
            {form.needsCourse && (
              <div>
                <label htmlFor="course" className="label">Course or strand</label>
                <select id="course" className="input" value={v.courseId} onChange={(e) => set.pickCourse(e.target.value)}>
                  <option value="">Choose your course</option>
                  {catalog.courses.map((c) => <option key={c.id} value={c.id}>{c.code ? `${c.code}: ` : ''}{c.name}</option>)}
                </select>
              </div>
            )}
          </section>

          <section className="border-t border-line py-6" aria-labelledby="packages">
            <h2 id="packages" className="text-lg">Package</h2>
            {!v.clientTypeId ? (
              <p className="mt-2 text-muted">Choose who you are above to see your packages.</p>
            ) : form.packages.length === 0 ? (
              <p className="mt-2 text-muted">{form.needsCourse && !v.courseId ? 'Choose your course to see your packages.' : 'No packages are open to you right now. Ask the studio staff.'}</p>
            ) : (
              <div role="radiogroup" aria-labelledby="packages" className="mt-3 overflow-hidden rounded-xl border border-line">
                {form.packages.map((p) => (
                  <label key={p.id} className="flex min-h-14 cursor-pointer items-start gap-3 border-b border-line bg-panel px-4 py-3 last:border-b-0 transition-colors duration-150 hover:bg-wash has-checked:bg-accent-wash">
                    <input type="radio" name="package" className="mt-1.5 size-5 accent-accent" checked={v.packageId === p.id} onChange={() => set.setPackageId(p.id)} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="font-bold">{p.name}</span>
                        <span className="font-bold">{formatPeso(p.price)}</span>
                      </span>
                      {p.description && <span className="mt-0.5 block text-muted">{p.description}</span>}
                      {p.min_downpayment > 0 && p.min_downpayment < p.price && <span className="mt-0.5 block hint">Pay from {formatPeso(p.min_downpayment)} to confirm</span>}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </section>

          {catalog.addOns.length > 0 && (
            <section className="border-t border-line py-6" aria-labelledby="addons">
              <h2 id="addons" className="text-lg">Add-ons</h2>
              <div className="mt-3 overflow-hidden rounded-xl border border-line">
                {catalog.addOns.map((a) => (
                  <label key={a.id} className="flex min-h-14 cursor-pointer items-center gap-3 border-b border-line bg-panel px-4 py-3 last:border-b-0 transition-colors duration-150 hover:bg-wash has-checked:bg-accent-wash">
                    <input type="checkbox" className="size-5 accent-accent" checked={v.addOnIds.includes(a.id)} onChange={() => set.toggleAddOn(a.id)} />
                    <span className="flex-1 font-semibold">{a.name}</span>
                    <span className="font-bold">{formatPeso(a.price)}</span>
                  </label>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-4 border-t border-line py-6" aria-labelledby="terms">
            <h2 id="terms" className="text-lg">Terms and signature</h2>
            <ul className="list-disc space-y-1 pl-5 text-muted">{TERMS.map((t) => <li key={t}>{t}</li>)}</ul>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
              <input type="checkbox" className="size-5 accent-accent" checked={v.agreed} onChange={(e) => set.setAgreed(e.target.checked)} />
              I have read and agree to these terms
            </label>
            <div>
              <p className="label">Your signature</p>
              <SignaturePad onChange={set.setSignature} />
            </div>
          </section>

          <div className={`z-20 border-t border-line bg-panel/95 backdrop-blur ${embedded ? 'sticky bottom-0' : 'fixed inset-x-0 bottom-0'}`}>
            <div className={`flex items-center gap-4 py-3 ${embedded ? '' : 'mx-auto max-w-2xl px-4'}`}>
              <div className="min-w-0 flex-1">
                <p className="hint">Total</p>
                <p className="text-lg font-bold leading-tight">{formatPeso(form.total)}</p>
              </div>
              <button type="submit" className="btn btn-primary" disabled={form.busy || form.missing.length > 0}>
                <Send className="size-5" /> {form.busy ? 'Submitting…' : 'Submit registration'}
              </button>
            </div>
            <p aria-live="polite" className={`pb-3 hint ${embedded ? '' : 'mx-auto max-w-2xl px-4'}`}>
              {form.error ? <span className="font-semibold text-bad">{form.error}</span> : form.missing.length ? `Still needed: ${form.missing.join(', ')}.` : 'Ready to submit.'}
            </p>
          </div>
        </form>
      )}
    </Shell>
  )
}
