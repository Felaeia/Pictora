// End-to-end check of the server rules: starts a throwaway PocketBase (its own temp data dir, the
// repo's pb_hooks and pb_migrations) and walks one client from registration to claiming.
// Run: npm run test:workflow   (needs pocketbase.exe in the repo root, or POCKETBASE_TEST_BINARY)
const test = require('node:test')
const assert = require('node:assert/strict')
const { spawn, execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const binary = process.env.POCKETBASE_TEST_BINARY || path.join(root, 'pocketbase.exe')
const port = 8099
const base = `http://127.0.0.1:${port}`
const PASSWORD = 'pictora123'
// 1x1 transparent PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')

let server
let dir

async function call(method, url, { token, json, form } = {}) {
  const headers = {}
  if (token) headers.Authorization = token
  let body
  if (json) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(json) }
  if (form) body = form
  const res = await fetch(base + url, { method, headers, body })
  const data = await res.json().catch(() => null)
  return { status: res.status, data }
}

async function login(username) {
  const r = await call('POST', '/api/collections/users/auth-with-password', { json: { identity: username, password: PASSWORD } })
  assert.equal(r.status, 200, `login ${username}`)
  return r.data.token
}

test.before(async () => {
  if (!fs.existsSync(binary)) throw new Error(`PocketBase binary not found: ${binary}`)
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pictora-test-'))
  const common = [
    `--dir=${path.join(dir, 'pb_data')}`, `--hooksDir=${path.join(root, 'pb_hooks')}`,
    `--migrationsDir=${path.join(root, 'pb_migrations')}`,
  ]
  // PocketBase opens the "create your first superuser" page in the browser when the data folder has
  // none. Give the throwaway instance one first so running the test never pops a browser tab.
  execFileSync(binary, ['superuser', 'upsert', 'test@pictora.local', 'throwaway-test-pass', ...common], { stdio: 'ignore' })
  server = spawn(binary, [
    'serve', `--http=127.0.0.1:${port}`, ...common, `--publicDir=${path.join(dir, 'public')}`,
  ], { stdio: 'ignore' })
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch(base + '/api/health')).ok) return } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error('PocketBase did not start')
})

test.after(() => {
  server?.kill()
  setTimeout(() => fs.rmSync(dir, { recursive: true, force: true }), 500)
})

test('registration to claiming', async () => {
  const cashier = await login('cashier')
  const photographer = await login('photographer')
  const admin = await login('admin')

  const list = async (name, q = '') => (await call('GET', `/api/collections/${name}/records?perPage=100${q}`)).data.items
  const [student] = (await list('client_types', '&filter=name="Student"'))
  const [course] = await list('courses')
  const [classic] = (await list('packages', '&filter=name="Classic"'))
  const [extraPrint] = (await list('add_ons', '&filter=name="Extra print"'))
  assert.ok(student && course && classic && extraPrint, 'seed catalog is public')

  // A guest cannot read registrations or payments, or use staff routes
  assert.equal((await list('registrations')).length, 0)
  assert.equal((await call('POST', '/api/pictora/registrations/x/payments', { json: { amount: 10 } })).status, 401)

  const register = (over = {}) => {
    const form = new FormData()
    const fields = {
      first_name: 'Ana', last_name: 'Reyes', contact: '0917 123 4567', client_type: student.id, course: course.id,
      package: classic.id, consent: 'true',
      // Values a tampered browser might send. The server must ignore them.
      total: '1', paid: '650', status: 'claimed', queue_number: '99', ...over,
    }
    for (const [k, v] of Object.entries(fields)) form.append(k, v)
    form.append('add_ons', extraPrint.id)
    form.append('signature', new Blob([PNG], { type: 'image/png' }), 'signature.png')
    return call('POST', '/api/collections/registrations/records', { form })
  }

  const created = await register()
  assert.equal(created.status, 200, JSON.stringify(created.data))
  const reg = created.data
  assert.equal(reg.status, 'submitted')
  assert.equal(reg.total, 730, 'package 650 + add-on 80, priced by the server')
  assert.equal(reg.paid, 0)
  assert.equal(reg.balance, 730)
  assert.equal(reg.queue_number, 1)
  assert.match(reg.pictorial_id, /^PIC-\d{6}-001$/)
  assert.equal(reg.contact, '09171234567')

  // Same person again the same day is refused with their existing ID
  const dup = await register()
  assert.equal(dup.status, 409)
  assert.ok(dup.data.message.includes(reg.pictorial_id))

  // A student must name a course
  const noCourse = await register({ first_name: 'Ben', course: '' })
  assert.equal(noCourse.status, 400)

  // Not on the photographer's list until the cashier confirms
  const sees = async () => (await call('GET', '/api/collections/registrations/records', { token: photographer })).data.items
  assert.equal((await sees()).length, 0)

  const pay = (token, amount) => call('POST', `/api/pictora/registrations/${reg.id}/payments`, { token, json: { amount, method: 'cash' } })
  assert.equal((await pay(photographer, 300)).status, 403)
  assert.equal((await pay(cashier, 100)).status, 400, 'below the 300 minimum downpayment')
  assert.equal((await pay(cashier, 731)).status, 400, 'more than the balance')

  const down = await pay(cashier, 300)
  assert.equal(down.status, 200, JSON.stringify(down.data))
  assert.equal(down.data.kind, 'downpayment')
  assert.equal(down.data.status, 'confirmed')
  assert.equal(down.data.balance, 430)
  assert.match(down.data.receiptNo, /^OR-\d{5}$/)
  assert.equal((await sees()).length, 1)

  const act = (token, action, extra = {}) =>
    call('POST', `/api/pictora/registrations/${reg.id}/action`, { token, json: { action, ...extra } })

  assert.equal((await act(cashier, 'call')).status, 403, 'only the photographer calls clients')
  assert.equal((await act(photographer, 'complete')).status, 409, 'must be called first')
  assert.equal((await act(photographer, 'call')).data.status, 'shooting')
  assert.equal((await act(photographer, 'complete')).data.status, 'done')

  // Unpaid balance blocks release
  assert.equal((await act(photographer, 'claim')).status, 403)
  const blocked = await act(cashier, 'claim')
  assert.equal(blocked.status, 409)
  assert.ok(blocked.data.message.includes('430'))

  const final = await pay(cashier, 430)
  assert.equal(final.data.kind, 'final')
  assert.equal(final.data.balance, 0)
  assert.equal((await pay(cashier, 1)).status, 409, 'already fully paid')
  assert.equal((await act(cashier, 'claim')).data.status, 'claimed')

  // The ledger kept both payments; staff can read it, a guest cannot
  const payments = (await call('GET', '/api/collections/payments/records', { token: cashier })).data.items
  assert.equal(payments.length, 2)
  assert.equal(payments.reduce((s, p) => s + p.amount, 0), 730)
  assert.equal((await call('GET', '/api/collections/payments/records')).data.items.length, 0)

  // Direct edits are closed: a cashier cannot rewrite a registration
  const edit = await call('PATCH', `/api/collections/registrations/records/${reg.id}`, { token: cashier, json: { balance: 0 } })
  assert.ok([403, 404].includes(edit.status))

  // Queue adjustment: second client, move to a free number, refuse a taken one
  const second = (await register({ first_name: 'Cara', last_name: 'Lim', contact: '09180000000' })).data
  assert.equal(second.queue_number, 2)
  const moveTo = (n) => call('POST', `/api/pictora/registrations/${second.id}/action`, { token: cashier, json: { action: 'move', queueNumber: n } })
  assert.equal((await moveTo(1)).status, 409, 'number 1 belongs to Ana')
  assert.equal((await moveTo(7)).data.queueNumber, 7)

  // Cancelling a paid registration is admin-only
  await call('POST', `/api/pictora/registrations/${second.id}/payments`, { token: cashier, json: { amount: 300 } })
  const cancel = (token) => call('POST', `/api/pictora/registrations/${second.id}/action`, { token, json: { action: 'cancel' } })
  assert.equal((await cancel(cashier)).status, 403)
  assert.equal((await cancel(admin)).data.status, 'cancelled')
})
