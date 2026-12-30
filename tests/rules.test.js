// The same booking rules, checked on real Postgres and on the preview backend.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createPreview, emptyState, plus, today } from '../src/preview.js'

const EMAILS = { owner: 'owner@t.co', linda: 'linda@t.co', joyce: 'joyce@t.co' }
async function preview() {
  const s = emptyState(), b = createPreview({ state: s })
  s.staff.push({ id: 'o', name: 'Owner', email: EMAILS.owner, role: 'admin', bookable: false, active: true, sort: 0, services: [], hours: {}, off: [] })
  return { as: async w => b.as(w ? s.staff.find(x => x.email === EMAILS[w])?.id : null), call: b.call, expire: async t => { s.bookings.find(x => x.token === t).hold_until = Date.now() - 1 } }
}
async function postgres() {
  const { default: pg } = await import('pg')
  pg.types.setTypeParser(1082, v => v)
  const root = new pg.Client({ connectionString: process.env.PGURL }), db = new pg.Client({ connectionString: process.env.PGURL })
  await root.connect(); await db.connect()
  await root.query('truncate staff,clients,quotes,bookings,reviews,photos,auth.users cascade')
  if (!(await root.query('select 1 from services')).rowCount) await root.query((await import('node:fs')).readFileSync(new URL('../supabase/02_starting_menu.sql', import.meta.url), 'utf8'))
  await root.query("insert into staff(name,email,role,bookable) values('Owner',$1,'admin',false)", [EMAILS.owner])
  for (const e of Object.values(EMAILS)) await root.query('insert into auth.users(email,email_confirmed_at) values($1,now())', [e])
  await root.query("insert into auth.users(email) values('fake@t.co')")
  return {
    as: async w => { const { rows } = await root.query('select id from auth.users where email=$1', [EMAILS[w] || '']); await db.query(`reset role; select set_config('app.uid','${w ? rows[0].id : ''}',false); set role ${w ? 'authenticated' : 'anon'}`) },
    call: async (n, a = {}) => { const k = Object.keys(a), r = await db.query(`select ${n}(${k.map((x, i) => `${x}=>$${i + 1}`)}) r`, k.map(x => a[x] !== null && typeof a[x] === 'object' ? JSON.stringify(a[x]) : a[x])); return r.rows[0].r },
    expire: async t => root.query("update bookings set hold_until=now()-interval '1 minute' where token=$1", [t]), db, end: async () => { await root.end(); await db.end() },
  }
}
const hours = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(d => [d, [540, 1020]]))   // 9 to 5
for (const [name, make] of [['preview', preview], ...(process.env.PGURL ? [['postgres', postgres]] : [])]) test(name, async () => {
  const x = await make(), { call, as } = x, D = plus(today(), 5)
  const no = (p, re) => assert.rejects(p, re)
  await as('owner')
  let L = await call('admin_lists'); const sv = g => L.services.find(q => q.slug === g)
  const knot = sv('knotless-braids'), silk = sv('silk-press'), loc = sv('loc-retwist'), wash = L.addons[0]
  const linda = await call('admin_save_staff', { p: { name: 'Linda', email: EMAILS.linda, role: 'stylist', bookable: true, services: [knot.id, loc.id], hours, off: [plus(D, 1)] } })
  const joyce = await call('admin_save_staff', { p: { name: 'Joyce', email: EMAILS.joyce, role: 'stylist', bookable: true, services: [silk.id, loc.id], hours, off: [] } })

  // a visitor can see the menu but none of the team's actions
  await as(null)
  const info = await call('site_info'); assert.equal(info.services.length, 15); assert.equal(info.staff.length, 2); assert.ok(!JSON.stringify(info).includes('@t.co'))
  for (const [f, a] of [['admin_today', {}], ['admin_clients', {}], ['admin_lists', {}], ['my_day', { p_day: D }], ['admin_money', { p_month: D }]]) await no(call(f, a))
  assert.equal(await call('whoami'), null)
  if (x.db) for (const t of ['bookings', 'clients', 'staff', 'settings']) await no(x.db.query('select * from ' + t), /permission denied/)

  // times respect opening hours, length, skills and days off
  let f = await call('free_slots', { p_service: knot.id, p_from: D, p_days: 2 })
  assert.deepEqual([f[0].start, f.at(-1).start, f.length], [540, 780, 9]); assert.ok(f.every(q => q.day === D && q.staff.length === 1))
  f = await call('free_slots', { p_service: knot.id, p_addons: [wash.id], p_from: D, p_days: 1 }); assert.equal(f.at(-1).start, 750)

  const base = { service: knot.id, day: D, start: 600, name: 'Ama T', phone: '024 123 4567', addons: [wash.id], hair_length: 'Long' }
  await no(call('create_booking', { p: { ...base, phone: '123' } }), /WhatsApp/)
  await no(call('create_booking', { p: { ...base, start: 610 } }), /taken/)
  await no(call('create_booking', { p: { ...base, day: plus(today(), -1) } }), /taken/)
  const { token } = await call('create_booking', { p: base })
  let b = await call('my_booking', { p_token: token })
  assert.deepEqual([b.status, b.total, b.deposit, b.end, b.staff, b.can_change], ['pending', 230, 46, 870, 'Linda', true]); assert.ok(!('phone' in b) && !('hair' in b))
  await no(call('create_booking', { p: { ...base, start: 780, phone: '0201111111' } }), /taken/)

  // an unpaid hold frees itself; a claimed deposit does not
  await x.expire(token); assert.equal((await call('my_booking', { p_token: token })).status, 'expired')
  await no(call('claim_deposit', { p_token: token, p_ref: 'Ama' }), /hold has ended/)
  const two = (await call('create_booking', { p: { ...base, phone: '0201111111', name: 'Esi T' } })).token
  await as('owner'); const old = (await call('admin_bookings', { p_from: D, p_to: D })).find(q => q.token === token)
  await no(call('admin_deposit', { p_id: old.id, p_amount: 46 }), /someone else/)
  await as(null); await call('claim_deposit', { p_token: two, p_ref: 'Esi MoMo' })
  await call('move_booking', { p_token: two, p_day: D, p_start: 570 })
  await as('owner'); let t = await call('admin_today'); assert.equal(t.deposits.length, 1); assert.equal(t.deposits[0].deposit_ref, 'Esi MoMo'); assert.equal(t.deposits[0].phone, '233201111111')
  await call('admin_deposit', { p_id: t.deposits[0].id, p_amount: 46 })
  await no(call('finish_booking', { p_id: t.deposits[0].id, p_status: 'completed', p_balance: 184 }), /not happened/)

  // admin moves a booking, but never on top of someone else, and a day off closes the diary
  const mv = t.deposits[0].id; await no(call('admin_move', { p_id: mv, p_day: D, p_start: 1000, p_staff: null }), /taken/)
  await call('admin_move', { p_id: mv, p_day: D, p_start: 540, p_staff: linda }); assert.equal((await call('my_booking', { p_token: two })).start, 540)
  await no(call('admin_move', { p_id: mv, p_day: D, p_start: 540, p_staff: joyce }), /taken/); await call('admin_move', { p_id: mv, p_day: D, p_start: 570, p_staff: null })
  const E5 = plus(D, 6); await call('admin_day_off', { p_staff: linda, p_day: E5, p_off: true }); assert.equal((await call('free_slots', { p_service: knot.id, p_from: E5, p_days: 1 })).length, 0)
  await call('admin_day_off', { p_staff: linda, p_day: E5, p_off: false }); assert.ok((await call('free_slots', { p_service: knot.id, p_from: E5, p_days: 1 })).length)
  await as('linda'); await no(call('admin_move', { p_id: mv, p_day: D, p_start: 600, p_staff: null }), /admin/)

  // any-stylist booking falls through to whoever is free
  await as(null)
  const lr = { service: loc.id, day: D, start: 600, phone: '0202222222', name: 'Naa T' }
  const j = await call('create_booking', { p: lr }); assert.equal((await call('my_booking', { p_token: j.token })).staff, 'Joyce')
  await no(call('create_booking', { p: { ...lr, phone: '0203333333' } }), /taken/)
  await call('cancel_booking', { p_token: j.token }); assert.equal((await call('my_booking', { p_token: j.token })).status, 'cancelled')

  // custom quote, then book with it once
  const q = (await call('request_quote', { p: { name: 'Naa T', phone: '0202222222', details: 'Fulani braids', hair_length: 'Mid' } })).token
  await no(call('create_booking', { p: { quote: q, day: D, start: 900 } }), /quote/)
  await as('owner'); const [Q] = await call('admin_quotes'); await call('admin_reply_quote', { p_id: Q.id, p_price: 300, p_minutes: 60, p_reply: 'Ok' })
  await as(null); assert.equal((await call('my_quote', { p_token: q })).price, 300)
  const qb = await call('create_booking', { p: { quote: q, day: D, start: 900 } }); b = await call('my_booking', { p_token: qb.token }); assert.deepEqual([b.total, b.deposit, b.title], [300, 60, 'Custom style'])
  await no(call('create_booking', { p: { quote: q, day: D, start: 960 } }), /quote/)

  // an admin using the client side still pays a deposit, and a visitor cannot fake a walk-in
  await as('owner'); const ow = await call('create_booking', { p: { ...base, day: plus(D, 2), phone: '0205555555' } }); assert.equal((await call('my_booking', { p_token: ow.token })).status, 'pending')
  await as(null); const fk = await call('create_booking', { p: { ...base, day: plus(D, 4), phone: '0206666666', walkin: true } }); assert.equal((await call('my_booking', { p_token: fk.token })).status, 'pending')

  // walk-in added by admin today, finished only by its own stylist, then reviewed
  await as('owner'); await call('admin_save_staff', { p: { id: joyce, name: 'Joyce', email: EMAILS.joyce, role: 'stylist', bookable: true, services: [silk.id], hours: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(d => [d, [0, 1440]])), off: [] } })
  const s1 = (await call('free_slots', { p_service: silk.id, p_from: today(), p_days: 1, p_walkin: true }))[0]
  if (s1) {
    const w = (await call('create_booking', { p: { service: silk.id, day: today(), walkin: true, start: s1.start, name: 'Walk In', phone: '0204444444' } })).token
    b = await call('my_booking', { p_token: w }); assert.deepEqual([b.status, b.deposit], ['confirmed', 0])
    await as('linda'); await no(call('finish_booking', { p_id: b.id, p_status: 'completed', p_balance: 150 }), /not your/); await no(call('admin_clients'), /admin/)
    await as('joyce'); const day = await call('my_day', { p_day: today() }); assert.equal(day.bookings.length, 1); assert.ok(!('phone' in day.bookings[0]) && 'hair' in day.bookings[0])
    await call('finish_booking', { p_id: b.id, p_status: 'completed', p_balance: 150 }); await no(call('finish_booking', { p_id: b.id, p_status: 'no_show' }), /confirmed/)
    await as(null); await call('add_review', { p_token: w, p_rating: 5, p_body: 'Neat' }); assert.equal((await call('site_info')).reviews.length, 0)
    await as('owner'); await call('admin_show_review', { p_id: b.id, p_shown: true }); await as(null); assert.equal((await call('site_info')).reviews[0].name, 'Walk')
    await as('owner'); const m = await call('admin_money', { p_month: today() }); assert.equal(m.done, 1); assert.equal(+m.staff[0].paid, 150)
  }
  await no(call('add_review', { p_token: two, p_rating: 5, p_body: '' }), /after/)
  await as('owner'); const me = (await call('admin_lists')).staff.find(q => q.role === 'admin')
  await no(call('admin_save_staff', { p: { ...me, role: 'stylist' } }), /own admin/)
  await call('admin_save_settings', { p: { ...L.settings, whatsapp: '0241234567', instagram: 'https://instagram.com/berls.hub', deposit_pct: 0 } })
  L = await call('admin_lists'); assert.deepEqual([L.settings.whatsapp, L.settings.instagram, L.settings.deposit_pct], ['233241234567', 'berls.hub', 0])
  await call('admin_save_settings', { p: { ...L.settings, whatsapp: '', instagram: '', deposit_pct: 20 } })
  // client book: profile, notes, reminders, birthdays, removal
  let C = await call('admin_clients'); assert.ok(C.length >= 3); const naa = C.find(c => c.name === 'Naa T')
  const save = { id: naa.id, name: 'Naa Test', phone: '020 222 2222', hair: 'Tender', birthday: today().slice(5), tags: ['VIP'], offers_ok: true }
  await call('admin_save_client', { p: save }); await no(call('admin_save_client', { p: { ...save, phone: '0201111111' } }), /already has/); await no(call('admin_save_client', { p: { name: 'Copy', phone: '0202222222' } }), /already have/)
  await no(call('admin_log', { p_client: naa.id, p_kind: 'followup', p_body: 'Call' }), /Pick a day/)
  await call('admin_log', { p_client: naa.id, p_kind: 'followup', p_body: 'Call', p_due: today() }); await call('admin_log', { p_client: naa.id, p_kind: 'message', p_body: 'Hi' })
  let T = await call('admin_today'); assert.equal(T.followups[0].client, 'Naa Test'); assert.equal(T.birthdays.length, 1)
  await call('admin_log_done', { p_id: T.followups[0].id, p_done: true }); assert.equal((await call('admin_today')).followups.length, 0)
  let pr = await call('admin_client', { p_id: naa.id }); assert.deepEqual([pr.hair, pr.tags[0], pr.log.length, pr.bookings.length], ['Tender', 'VIP', 2, 2])
  for (const q of pr.bookings) if (['pending', 'confirmed'].includes(q.status)) { await no(call('admin_forget_client', { p_id: naa.id }), /coming up/); await call('admin_cancel', { p_id: q.id }) }
  await call('admin_forget_client', { p_id: naa.id }); C = await call('admin_clients'); assert.ok(!JSON.stringify(C).includes('233202222222'))
  await as('linda'); await no(call('admin_client', { p_id: naa.id }), /admin/); await as(null); await no(call('admin_log', { p_client: naa.id, p_kind: 'note', p_body: 'x' })); await as('owner')
  if (x.db) {                                       // two people tapping the same slot at the same moment
    await as(null); const pg = (await import('pg')).default
    const cs = await Promise.all([1, 2, 3, 4, 5].map(async () => { const c = new pg.Client({ connectionString: process.env.PGURL }); await c.connect(); await c.query('set role anon'); return c }))
    const r = await Promise.allSettled(cs.map((c, i) => c.query('select create_booking($1)', [JSON.stringify({ ...base, day: plus(D, 3), phone: '020555555' + i })])))
    assert.equal(r.filter(q => q.status === 'fulfilled').length, 1); await Promise.all(cs.map(c => c.end()))
    await x.end()
  }
})
