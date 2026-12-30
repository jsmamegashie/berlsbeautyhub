// Preview backend: the same actions as supabase/01_schema.sql, kept in this browser only.
// Used when no Supabase keys are set. tests/rules.test.js runs the same checks on both.
const DAY = 864e5
const uid = () => crypto.randomUUID()
const iso = d => new Date(d).toISOString().slice(0, 10)          // Ghana runs on UTC all year
export const today = () => iso(Date.now())
export const plus = (day, n) => iso(Date.parse(day) + n * DAY)
const dow = day => new Date(day).getUTCDay()
const at = (day, min) => Date.parse(day) + min * 6e4
const fail = m => { throw new Error(m) }
const BLANK = { note: '', hair: '', birthday: null, tags: [], offers_ok: false, get created_at() { return Date.now() } }
const phoneOf = p => {
  let d = String(p || '').replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  if (/^0\d{9}$/.test(d)) d = '233' + d.slice(1)
  return /^[1-9]\d{8,14}$/.test(d) ? d : fail('Check the WhatsApp number. It should look like 024 123 4567.')
}

export const MENU = [
  ['knotless-braids', 'Braids', 'Knotless braids', 'Feather-light at the root, so there is less pull on your scalp.', 'knotless', 200, 240],
  ['box-braids', 'Braids', 'Box braids', 'Classic squared parts, in the size and length you choose.', 'box', 180, 240],
  ['cornrows', 'Braids', 'Cornrows', 'Neat rows braided close to the scalp, straight back or patterned.', 'cornrows', 120, 120],
  ['closure-install', 'Wigs', 'Closure install', 'A closure wig laid flat and styled to your face.', 'wavy', 180, 120],
  ['frontal-install', 'Wigs', 'Frontal install', 'Ear-to-ear lace, customised hairline, styled any way you like.', 'sleek', 280, 150],
  ['wig-revamp', 'Wigs', 'Wig revamp', 'Wash, treat and restyle a wig you already own.', 'bounce', 120, 90],
  ['twist-out', 'Natural', 'Twist out', 'Defined, soft curls set on your own hair.', 'coils', 90, 90],
  ['wash-and-style', 'Natural', 'Wash and style', 'A proper wash, detangle and simple finish.', 'waves', 80, 60],
  ['silk-press', 'Natural', 'Silk press', 'Straight, glossy and swinging, with heat protection first.', 'press', 150, 90],
  ['loc-retwist', 'Locs', 'Loc retwist', 'Fresh roots, clean parts, dried and set.', 'locs', 130, 90],
  ['loc-styling', 'Locs', 'Loc styling', 'Updos, barrels and braided styles for your locs.', 'locstyle', 150, 90],
  ['starter-locs', 'Locs', 'Starter locs', 'Begin your locs with even parts and a plan for upkeep.', 'starter', 250, 180],
  ['full-colour', 'Colour', 'Full colour', 'One rich, even shade from root to tip.', 'colour', 350, 180],
  ['highlights', 'Colour', 'Highlights', 'Lighter pieces placed where the light would catch them.', 'highlights', 280, 180],
  ['toning', 'Colour', 'Toning', 'Refresh faded colour and take out brass.', 'toning', 200, 90],
]
export const ADDONS = [['Hair wash and blow-dry', 30, 30], ['Deep conditioning', 40, 30], ['Scalp treatment', 35, 20], ['Trim', 25, 15], ['Hair oiling', 20, 10]]

export function emptyState() {
  return {
    photos: {}, clients: [], log: [], quotes: [], bookings: [], reviews: [], staff: [],
    services: MENU.map(([slug, category, name, blurb, look, price, minutes], i) => ({ id: uid(), slug, category, name, blurb, look, price, long_extra: 0, minutes, photo_id: null, active: true, sort: i + 1 })),
    addons: ADDONS.map(([name, price, minutes], i) => ({ id: uid(), name, price, minutes, active: true, sort: i + 1 })),
    settings: { area: 'Laterbiokorshie, Accra', address: '', hours_text: 'Tuesday to Sunday, 9am to 7pm', whatsapp: '', instagram: '', momo_number: '', momo_name: '', deposit_pct: 20, hold_minutes: 120, notice_hours: 3, change_hours: 24, max_days: 45 },
  }
}

export function sampleState() {
  const s = emptyState()
  const cat = (...c) => s.services.filter(x => c.includes(x.category)).map(x => x.id)
  const week = (days, o, c) => Object.fromEntries(days.map(d => [d, [o * 60, c * 60]]))
  s.staff = [
    { id: uid(), name: 'Salon owner', email: 'owner@example.com', role: 'admin', bookable: false, active: true, sort: 0, services: [], hours: {}, off: [] },
    { id: uid(), name: 'Linda', email: 'linda@example.com', role: 'stylist', bookable: true, active: true, sort: 1, services: cat('Braids', 'Locs'), hours: week([0, 1, 2, 3, 4, 5, 6], 9, 19), off: [] },
    { id: uid(), name: 'Joyce', email: 'joyce@example.com', role: 'stylist', bookable: true, active: true, sort: 2, services: cat('Wigs', 'Colour'), hours: week([1, 2, 3, 4, 5, 6], 10, 19), off: [] },
    { id: uid(), name: 'Abena', email: 'abena@example.com', role: 'stylist', bookable: true, active: true, sort: 3, services: cat('Natural', 'Braids'), hours: week([0, 2, 3, 4, 5, 6], 9, 17), off: [] },
  ]
  const [, linda, joyce, abena] = s.staff
  const t = today()
  const add = (who, slug, phone, name, day, h, status, x = {}) => {
    const sv = s.services.find(q => q.slug === slug)
    let c = s.clients.find(q => q.phone === phone)
    if (!c) s.clients.push(c = { id: uid(), phone, name, ...BLANK, created_at: Date.now() - 40 * DAY })
    const deposit = Math.ceil(sv.price * .2), paid = ['confirmed', 'completed', 'no_show'].includes(status)
    s.bookings.push({ id: uid(), token: uid(), client_id: c.id, staff_id: who.id, service_id: sv.id, quote_id: null, title: sv.name, day, start_min: h * 60, end_min: h * 60 + sv.minutes, hair_length: 'Mid', addons: [], note: '', inspo: [], photo_id: null, total: sv.price, deposit, deposit_paid: paid ? deposit : 0, balance_paid: status === 'completed' ? sv.price - deposit : 0, deposit_ref: '', photo_ok: false, status, hold_until: null, created_at: Date.now() - 36e5, ...x })
  }
  add(linda, 'knotless-braids', '233200000001', 'Sample client A', t, 9, 'confirmed', { note: 'Medium size, deeper middle part this time.', photo_ok: true, inspo: ['box-braids', 'cornrows'] })
  add(linda, 'loc-retwist', '233200000002', 'Sample client B', t, 14, 'confirmed')
  add(joyce, 'frontal-install', '233200000003', 'Sample client C', t, 11, 'confirmed')
  add(abena, 'silk-press', '233200000004', 'Sample client D', t, 10, 'confirmed', { note: 'Sensitive scalp.' })
  add(linda, 'box-braids', '233200000005', 'Sample client E', plus(t, 1), 10, 'confirmed')
  add(joyce, 'highlights', '233200000006', 'Sample client F', plus(t, 1), 12, 'pending', { deposit_ref: 'Paid from client F MoMo' })
  for (const [w, g, p, n, d] of [[linda, 'cornrows', '233200000001', 'Sample client A', -6], [joyce, 'closure-install', '233200000003', 'Sample client C', -9], [abena, 'twist-out', '233200000004', 'Sample client D', -4], [linda, 'knotless-braids', '233200000005', 'Sample client E', -12]]) add(w, g, p, n, plus(t, d), 10, 'completed')
  add(abena, 'wash-and-style', '233200000006', 'Sample client F', plus(t, -3), 13, 'no_show')
  for (const [i, n, d, g] of [['7', 'G', -64, 'braids'], ['8', 'H', -110, 'silk']]) { add(abena, 'silk-press', '23320000000' + i, 'Sample client ' + n, plus(t, d), 11, 'completed'); add(abena, 'twist-out', '23320000000' + i, 'Sample client ' + n, plus(t, d - 30), 11, 'completed') }
  for (const d of [-40, -68, -96, -125, -150]) add(linda, 'cornrows', '233200000001', 'Sample client A', plus(t, d), 9, 'completed')
  Object.assign(s.clients[0], { hair: 'Tender around the edges. Likes medium parts.', tags: ['Prefers mornings'], offers_ok: true, birthday: plus(t, 3).slice(5) })
  Object.assign(s.clients.at(-2), { offers_ok: true }); Object.assign(s.clients.at(-1), { offers_ok: true })
  s.log.push({ id: uid(), client_id: s.clients[2].id, kind: 'followup', body: 'Ask if the frontal is still laying flat', due: t, done: false, by_name: 'Salon owner', created_at: Date.now() - 5 * DAY })
  s.quotes.push({ id: uid(), token: uid(), client_id: s.clients[1].id, details: 'Fulani braids with beads at the ends, waist length.', hair_length: 'Long', photo_id: null, status: 'open', price: null, minutes: null, reply: '', created_at: Date.now() - 72e5 })
  return s
}

export function createPreview({ state, save = () => {}, me: initial = null }) {
  const s = state
  let userId = initial
  const by = (l, id) => s[l].find(x => x.id === id)
  const me = () => s.staff.find(x => x.id === userId && x.active) || null
  const isAdmin = () => me()?.role === 'admin'
  const admin = () => isAdmin() || fail('Sign in as an admin to do this.')
  const blocks = b => ['confirmed', 'completed'].includes(b.status) || (b.status === 'pending' && (b.hold_until == null || b.hold_until > Date.now()))
  const photo = d => {
    if (!d) return null
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(d) || d.length >= 420000) fail('That photo could not be used.')
    const id = uid(); s.photos[id] = d; return id
  }
  const client = (name, phone) => {
    const n = String(name || '').trim(), ph = phoneOf(phone)
    if (n.length < 2 || n.length > 80) fail('Enter your name.')
    let c = s.clients.find(x => x.phone === ph)
    if (!c) s.clients.push(c = { id: uid(), phone: ph, name: n, ...BLANK })
    return c.id
  }
  const addons = ids => s.addons.filter(a => a.active && (ids || []).includes(a.id))
  const free = (svc, staff, m, from, days, skip, adm) => {
    const out = [], st = s.settings, min = Date.now() + (adm ? -30 * 6e4 : st.notice_hours * 36e5), last = plus(today(), st.max_days)
    for (let i = 0; i < Math.min(Math.max(days, 1), 62); i++) {
      const day = plus(from, i); if (day > last) break
      for (const w of s.staff) {
        if (!w.active || !w.bookable || (staff && w.id !== staff) || (svc && !w.services.includes(svc)) || w.off.includes(day)) continue
        const h = w.hours[dow(day)]; if (!h) continue
        const taken = s.bookings.filter(b => b.staff_id === w.id && b.day === day && b.id !== skip && blocks(b))
        for (let t = h[0]; t <= h[1] - m; t += 30)
          if (at(day, t) >= min && !taken.some(b => b.start_min < t + m && b.end_min > t)) out.push({ day, start: t, staff: w.id })
      }
    }
    return out
  }
  const json = (b, adm) => {
    const c = by('clients', b.client_id)
    return {
      id: b.id, title: b.title, service_id: b.service_id, day: b.day, start: b.start_min, end: b.end_min, staff_id: b.staff_id, staff: by('staff', b.staff_id).name,
      client: c.name, hair: c.hair, hair_length: b.hair_length, addons: b.addons, note: b.note, inspo: b.inspo, photo_id: b.photo_id, total: b.total, deposit: b.deposit,
      deposit_paid: b.deposit_paid, balance_paid: b.balance_paid, photo_ok: b.photo_ok, hold_until: b.hold_until && new Date(b.hold_until).toISOString(), claimed: b.deposit_ref !== '',
      status: b.status === 'pending' && !blocks(b) ? 'expired' : b.status,
      visits: s.bookings.filter(x => x.client_id === b.client_id && x.status === 'completed').length,
      ...(adm ? { phone: c.phone, client_id: c.id, token: b.token, deposit_ref: b.deposit_ref } : {}),
    }
  }
  const live = b => ['confirmed', 'completed', 'no_show'].includes(b.status) || blocks(b)
  const early = (a, b) => a.day.localeCompare(b.day) || a.start_min - b.start_min
  const tok = t => s.bookings.find(b => b.token === t)
  const canChange = b => !!b && ['pending', 'confirmed'].includes(b.status) && blocks(b) && at(b.day, b.start_min) > Date.now() + s.settings.change_hours * 36e5
  const pick = (l, ...k) => l.map(x => Object.fromEntries(Object.entries(x).filter(([n]) => !k.includes(n))))

  const api = {
    site_info: () => ({
      settings: { ...s.settings }, services: pick(s.services.filter(x => x.active), 'active'), addons: pick(s.addons.filter(x => x.active), 'active'),
      staff: s.staff.filter(x => x.active && x.bookable).map(x => ({ id: x.id, name: x.name, services: x.services })),
      reviews: s.reviews.filter(r => r.shown).slice(-12).reverse().map(r => { const b = by('bookings', r.booking_id); return { rating: r.rating, body: r.body, title: b.title, name: by('clients', b.client_id).name.split(' ')[0] } }),
    }),
    get_photo: ({ p_id }) => s.photos[p_id] || null,
    free_slots: ({ p_service, p_staff, p_addons, p_from, p_days = 14, p_token, p_quote, p_walkin }) => {
      let m, skip, svc = p_service
      if (p_token) { const b = tok(p_token); m = b && b.end_min - b.start_min; skip = b?.id; svc = b?.service_id }
      else if (p_quote) { m = s.quotes.find(q => q.token === p_quote && q.status === 'quoted')?.minutes; svc = null }
      else if (!svc) m = 60
      else { const v = s.services.find(x => x.id === svc && x.active); m = v && v.minutes + addons(p_addons).reduce((a, x) => a + x.minutes, 0) }
      if (!m) fail('That style is not available.')
      const g = {}
      for (const f of free(svc, p_staff, m, p_from && p_from > today() ? p_from : today(), p_days, skip, !!p_walkin && isAdmin())) (g[f.day + '|' + String(f.start).padStart(4, 0)] ||= { day: f.day, start: f.start, staff: [] }).staff.push(f.staff)
      return Object.keys(g).sort().map(k => g[k])
    },
    create_booking: ({ p }) => {
      const adm = !!p.walkin && isAdmin(), st = s.settings
      let q, sv, c, m, total, ads = [], len = String(p.hair_length || '')
      if (p.quote) {
        q = s.quotes.find(x => x.token === p.quote && x.status === 'quoted') || fail('This quote has already been used or is not ready.')
        c = q.client_id; m = q.minutes; total = q.price; len = q.hair_length
      } else {
        sv = s.services.find(x => x.id === p.service && x.active) || fail('That style is not available.')
        c = client(p.name, p.phone)
        if (!adm && s.bookings.filter(b => b.client_id === c && b.status === 'pending' && blocks(b)).length >= 2) fail('You already have bookings waiting for a deposit. Pay or cancel those first.')
        if (p.offers_ok) by('clients', c).offers_ok = true
        const a = addons(p.addons); ads = a.map(({ name, price }) => ({ name, price }))
        total = sv.price + a.reduce((n, x) => n + x.price, 0) + (len === 'Long' ? sv.long_extra : 0); m = sv.minutes + a.reduce((n, x) => n + x.minutes, 0)
      }
      const load = id => s.bookings.filter(b => b.staff_id === id && b.day === p.day && blocks(b)).length
      const f = free(sv?.id, p.staff || null, m, p.day, 1, null, adm).filter(x => x.start === +p.start).sort((a, b) => load(a.staff) - load(b.staff))[0] || fail('That time has just been taken. Pick another one.')
      const dep = Math.ceil(total * st.deposit_pct / 100), ok = adm || !dep
      const b = { id: uid(), token: uid(), client_id: c, staff_id: f.staff, service_id: sv?.id || null, quote_id: q?.id || null, title: sv?.name || 'Custom style', day: p.day, start_min: f.start, end_min: f.start + m, hair_length: len, addons: ads, note: String(p.note || '').slice(0, 600), inspo: Array.isArray(p.inspo) && p.inspo.length <= 8 ? p.inspo : [], photo_id: q?.photo_id || photo(p.photo), total, deposit: adm ? 0 : dep, deposit_paid: 0, balance_paid: 0, deposit_ref: '', photo_ok: !!p.photo_ok, status: ok ? 'confirmed' : 'pending', hold_until: ok ? null : Date.now() + st.hold_minutes * 6e4, created_at: Date.now() }
      s.bookings.push(b); if (q) q.status = 'booked'
      return { token: b.token }
    },
    my_booking: ({ p_token }) => {
      const b = tok(p_token); if (!b) return null
      const { visits, hair, ...j } = json(b), r = s.reviews.find(x => x.booking_id === b.id)
      return { ...j, token: b.token, can_change: canChange(b), review: r ? { rating: r.rating, body: r.body } : null }
    },
    claim_deposit: ({ p_token, p_ref }) => {
      if (String(p_ref || '').trim().length < 2) fail('Enter the name on the MoMo account you paid from.')
      const b = tok(p_token); if (!b || b.status !== 'pending' || !blocks(b)) fail('This hold has ended. Message the salon so they can sort out your payment.')
      b.deposit_ref = p_ref.trim().slice(0, 80); b.hold_until = null
    },
    move_booking: ({ p_token, p_day, p_start }) => {
      const b = tok(p_token); if (!canChange(b)) fail('It is too late to change this online. Message the salon.')
      const f = free(b.service_id, null, b.end_min - b.start_min, p_day, 1, b.id, false).filter(x => x.start === p_start).sort((x, y) => (y.staff === b.staff_id) - (x.staff === b.staff_id))[0] || fail('That time has just been taken. Pick another one.')
      Object.assign(b, { day: p_day, end_min: p_start + b.end_min - b.start_min, start_min: p_start, staff_id: f.staff })
    },
    cancel_booking: ({ p_token }) => { const b = tok(p_token); if (!canChange(b)) fail('It is too late to cancel this online. Message the salon.'); b.status = 'cancelled'; b.hold_until = null },
    add_review: ({ p_token, p_rating, p_body }) => {
      const b = tok(p_token); if (b?.status !== 'completed') fail('You can review after your appointment.')
      s.reviews = s.reviews.filter(r => r.booking_id !== b.id); s.reviews.push({ booking_id: b.id, rating: p_rating, body: String(p_body || '').trim().slice(0, 500), shown: false })
    },
    request_quote: ({ p }) => {
      const c = client(p.name, p.phone); if (String(p.details || '').trim().length < 5 && !p.photo) fail('Add a photo or describe the style.')
      if (s.quotes.filter(q => q.client_id === c && q.status === 'open').length >= 3) fail('You already have quotes waiting. The salon will reply soon.')
      const q = { id: uid(), token: uid(), client_id: c, details: String(p.details || '').slice(0, 600), hair_length: p.hair_length || '', photo_id: photo(p.photo), status: 'open', price: null, minutes: null, reply: '', created_at: Date.now() }
      s.quotes.push(q); return { token: q.token }
    },
    my_quote: ({ p_token }) => { const q = s.quotes.find(x => x.token === p_token); return q ? pick([q], 'id', 'client_id')[0] : null },
    whoami: () => { const m = me(); return m && { id: m.id, name: m.name, role: m.role } },
    my_day: ({ p_day }) => {
      const m = me() || fail('Sign in first.'), mine = s.bookings.filter(b => b.staff_id === m.id), week = {}
      for (const b of mine) if (b.day >= plus(p_day, -7) && b.day <= plus(p_day, 21) && ['confirmed', 'completed'].includes(b.status)) week[b.day] = (week[b.day] || 0) + 1
      const h = m.hours[dow(p_day)]
      return { bookings: mine.filter(b => b.day === p_day && live(b)).sort(early).map(b => json(b)), week, off: m.off.includes(p_day), hours: h ? { open: h[0], close: h[1] } : null, month_done: mine.filter(b => b.status === 'completed' && b.day.slice(0, 7) === p_day.slice(0, 7)).length }
    },
    finish_booking: ({ p_id, p_status, p_balance = 0 }) => {
      const m = me(), b = by('bookings', p_id); if (!m || !b || (m.role !== 'admin' && b.staff_id !== m.id)) fail('This is not your booking.')
      if (!['completed', 'no_show'].includes(p_status)) fail('Unknown status.')
      if (b.status !== 'confirmed') fail('Only a confirmed booking can be finished.')
      if (b.day > today()) fail('This appointment has not happened yet.')
      if (!(p_balance >= 0 && p_balance <= b.total * 3)) fail('Check the balance amount.')
      b.status = p_status; b.balance_paid = p_status === 'completed' ? p_balance : 0
    },
    admin_today: () => {
      admin(); const t = today(), on = d => s.bookings.filter(b => b.day === d).sort(early)
      return { day: t, bookings: on(t).filter(live).map(b => json(b, 1)), deposits: s.bookings.filter(b => b.status === 'pending' && blocks(b)).sort((a, b) => (a.deposit_ref === '') - (b.deposit_ref === '')).map(b => json(b, 1)), tomorrow: on(plus(t, 1)).filter(b => b.status === 'confirmed').map(b => json(b, 1)), quotes: s.quotes.filter(q => q.status === 'open').length, reviews: s.reviews.filter(r => !r.shown).length,
        followups: s.log.filter(l => l.kind === 'followup' && !l.done && l.due <= t).sort((a, b) => a.due.localeCompare(b.due)).map(l => { const c = by('clients', l.client_id); return { id: l.id, body: l.body, due: l.due, client_id: c.id, client: c.name, phone: c.phone } }),
        birthdays: [0, 1, 2, 3, 4, 5, 6].flatMap(i => s.clients.filter(c => c.birthday === plus(t, i).slice(5)).map(c => ({ client_id: c.id, client: c.name, phone: c.phone, day: plus(t, i) }))) }
    },
    admin_bookings: ({ p_from, p_to }) => { admin(); return s.bookings.filter(b => b.day >= p_from && b.day <= p_to).sort(early).map(b => json(b, 1)) },
    admin_deposit: ({ p_id, p_amount }) => {
      admin(); const b = by('bookings', p_id); if (b?.status !== 'pending') fail('This booking is not waiting for a deposit.')
      if (!(p_amount >= 0 && p_amount <= b.total)) fail('Check the deposit amount.')
      if (s.bookings.some(x => x !== b && x.staff_id === b.staff_id && x.day === b.day && blocks(x) && x.start_min < b.end_min && x.end_min > b.start_min)) fail('The hold ended and someone else now has this time.')
      b.status = 'confirmed'; b.deposit_paid = p_amount; b.hold_until = null
    },
    admin_cancel: ({ p_id }) => { admin(); const b = by('bookings', p_id); if (!['pending', 'confirmed'].includes(b?.status)) fail('This booking is already closed.'); b.status = 'cancelled'; b.hold_until = null },
    admin_move: ({ p_id, p_day, p_start, p_staff }) => {
      admin(); const b = by('bookings', p_id); if (!['pending', 'confirmed'].includes(b?.status)) fail('This booking is already closed.')
      const f = free(b.service_id, p_staff, b.end_min - b.start_min, p_day, 1, b.id, true).filter(x => x.start === p_start).sort((x, y) => (y.staff === b.staff_id) - (x.staff === b.staff_id))[0] || fail('That time has just been taken. Pick another one.')
      Object.assign(b, { day: p_day, end_min: p_start + b.end_min - b.start_min, start_min: p_start, staff_id: f.staff })
    },
    admin_day_off: ({ p_staff, p_day, p_off }) => { admin(); const w = by('staff', p_staff); w.off = w.off.filter(d => d !== p_day).concat(p_off ? [p_day] : []).sort() },
    admin_quotes: () => { admin(); return s.quotes.map(q => ({ ...q, client: by('clients', q.client_id).name, phone: by('clients', q.client_id).phone })).sort((a, b) => (a.status !== 'open') - (b.status !== 'open') || b.created_at - a.created_at) },
    admin_reply_quote: ({ p_id, p_price, p_minutes, p_reply, p_decline }) => {
      admin(); const q = by('quotes', p_id); if (!p_decline && !(p_price > 0 && p_minutes >= 15 && p_minutes <= 720)) fail('Enter a price and how long it takes.')
      if (!['open', 'quoted'].includes(q?.status)) fail('This quote is already closed.')
      Object.assign(q, { price: p_price, minutes: p_minutes, reply: p_reply || '', status: p_decline ? 'declined' : 'quoted' })
    },
    admin_lists: () => { admin(); return { services: s.services, addons: s.addons, staff: s.staff, settings: s.settings, reviews: [...s.reviews].reverse().map(r => { const b = by('bookings', r.booking_id); return { id: r.booking_id, rating: r.rating, body: r.body, shown: r.shown, client: by('clients', b.client_id).name, title: b.title } }) } },
    admin_save_service: ({ p }) => {
      admin(); if (!String(p.name || '').trim()) fail('Give the style a name.')
      const ph = photo(p.photo), v = { category: p.category, name: p.name.trim(), blurb: p.blurb || '', price: +p.price, long_extra: +p.long_extra || 0, minutes: +p.minutes, active: p.active !== false }
      if (p.id) { const x = by('services', p.id); Object.assign(x, v, { look: p.look || x.look, photo_id: ph || x.photo_id }); return p.id }
      const id = uid(); s.services.push({ id, slug: v.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + id.slice(0, 4), look: p.look || 'sleek', photo_id: ph, sort: 99, ...v })
      s.staff.filter(x => x.bookable).forEach(x => x.services.push(id)); return id
    },
    admin_save_addon: ({ p }) => {
      admin(); if (!String(p.name || '').trim()) fail('Give the add-on a name.')
      const v = { name: p.name.trim(), price: +p.price, minutes: +p.minutes || 0 }
      p.id ? Object.assign(by('addons', p.id), v, { active: p.active !== false }) : s.addons.push({ id: uid(), active: true, sort: 99, ...v })
    },
    admin_save_staff: ({ p }) => {
      admin(); const m = me(), email = String(p.email || '').trim().toLowerCase() || null; if (!String(p.name || '').trim()) fail('Enter a name.')
      if (p.id === m.id && (p.role !== 'admin' || p.active === false || email !== m.email)) fail('You cannot remove your own admin access or change your own sign-in email.')
      const v = { name: p.name.trim(), email, role: p.role, bookable: !!p.bookable, active: p.active !== false, services: p.services || [], hours: p.hours || {}, off: [...new Set(p.off || [])] }
      if (p.id) { Object.assign(by('staff', p.id), v); return p.id }
      const id = uid(); s.staff.push({ id, sort: 99, ...v }); return id
    },
    admin_save_settings: ({ p }) => { admin(); Object.assign(s.settings, p, { whatsapp: p.whatsapp ? phoneOf(p.whatsapp) : '', instagram: String(p.instagram || '').replace(/^.*\/|[^A-Za-z0-9._]/g, '') }); for (const k of ['deposit_pct', 'hold_minutes', 'notice_hours', 'change_hours', 'max_days']) s.settings[k] = +s.settings[k] },
    admin_clients: () => { admin(); return s.clients.filter(c => !c.phone.startsWith('removed')).map(c => { const b = s.bookings.filter(x => x.client_id === c.id), done = b.filter(x => x.status === 'completed').map(x => x.day).sort(), msg = s.log.filter(l => l.client_id === c.id && l.kind === 'message').map(l => l.created_at); return { id: c.id, name: c.name, phone: c.phone, birthday: c.birthday, tags: c.tags, offers_ok: c.offers_ok, since: iso(c.created_at), visits: done.length, spent: b.filter(x => ['completed', 'no_show', 'confirmed'].includes(x.status)).reduce((n, x) => n + x.deposit_paid + x.balance_paid, 0), no_shows: b.filter(x => x.status === 'no_show').length, last: done.at(-1) || null, next: b.filter(x => x.status === 'confirmed' && x.day >= today()).map(x => x.day).sort()[0] || null, gap: done.length > 1 ? Math.round((Date.parse(done.at(-1)) - Date.parse(done[0])) / DAY / (done.length - 1)) : null, messaged: msg.length ? new Date(Math.max(...msg)).toISOString() : null } }).sort((a, b) => (b.last || '').localeCompare(a.last || '') || a.name.localeCompare(b.name)) },
    admin_client: ({ p_id }) => { admin(); const c = by('clients', p_id); return c ? { ...c, bookings: s.bookings.filter(b => b.client_id === p_id).sort(early).reverse().map(b => json(b, 1)), log: s.log.filter(l => l.client_id === p_id).sort((a, b) => b.created_at - a.created_at) } : null },
    admin_save_client: ({ p }) => {
      admin(); if (String(p.name || '').trim().length < 2) fail('Enter a name.')
      const ph = phoneOf(p.phone), same = s.clients.find(c => c.phone === ph && c.id !== p.id); if (same) fail(p.id ? 'Another client already has this number.' : 'You already have a client with this number.')
      const id = p.id || client(p.name, p.phone); Object.assign(by('clients', id), { phone: ph, name: p.name.trim(), note: p.note || '', hair: p.hair || '', birthday: p.birthday || null, tags: Array.isArray(p.tags) && p.tags.length <= 12 ? p.tags : [], offers_ok: !!p.offers_ok }); return id
    },
    admin_log: ({ p_client, p_kind, p_body, p_due = null }) => { admin(); if (!String(p_body || '').trim()) fail('Write something first.'); if (p_kind === 'followup' && !p_due) fail('Pick a day for the reminder.'); s.log.push({ id: uid(), client_id: p_client, kind: p_kind, body: p_body.trim().slice(0, 600), due: p_due, done: false, by_name: me().name, created_at: Date.now() }) },
    admin_log_done: ({ p_id, p_done }) => { admin(); by('log', p_id).done = p_done },
    admin_forget_client: ({ p_id }) => {
      admin(); const mine = s.bookings.filter(b => b.client_id === p_id); if (mine.some(b => b.day >= today() && ['confirmed', 'pending'].includes(b.status) && blocks(b))) fail('They still have a booking coming up. Cancel it first.')
      for (const x of [...mine, ...s.quotes.filter(q => q.client_id === p_id)]) if (x.photo_id) { delete s.photos[x.photo_id]; x.photo_id = null }
      s.quotes = s.quotes.filter(q => q.client_id !== p_id); s.log = s.log.filter(l => l.client_id !== p_id); s.reviews = s.reviews.filter(r => !mine.some(b => b.id === r.booking_id)); mine.forEach(b => Object.assign(b, { note: '', deposit_ref: '', inspo: [], photo_ok: false, token: uid() }))
      Object.assign(by('clients', p_id), { name: 'Removed client', phone: 'removed-' + p_id, note: '', hair: '', birthday: null, tags: [], offers_ok: false })
    },
    admin_money: ({ p_month }) => {
      admin(); const b = s.bookings.filter(x => x.day.slice(0, 7) === p_month.slice(0, 7) && ['confirmed', 'completed', 'no_show', 'cancelled'].includes(x.status)), paid = x => x.deposit_paid + x.balance_paid, sum = (l, f) => l.reduce((n, x) => n + f(x), 0), done = b.filter(x => x.status === 'completed')
      const group = f => { const g = {}; for (const x of done) { const k = f(x); (g[k] ||= { name: k, paid: 0, n: 0 }).paid += paid(x); g[k].n++ } return Object.values(g).sort((a, c) => c.paid - a.paid) }
      return { received: sum(b, paid), still_due: sum(b.filter(x => x.status === 'confirmed'), x => x.total - paid(x)), done: done.length, no_shows: b.filter(x => x.status === 'no_show').length, services: group(x => x.title), staff: group(x => by('staff', x.staff_id).name) }
    },
    admin_show_review: ({ p_id, p_shown }) => { admin(); s.reviews.find(r => r.booking_id === p_id).shown = p_shown },
  }
  return {
    call: async (name, args = {}) => { const r = structuredClone(api[name](structuredClone(args)) ?? null); save(s); return r },
    as: id => { userId = id }, team: () => s.staff.filter(x => x.active).map(({ id, name, role }) => ({ id, name, role })), state: s,
  }
}
