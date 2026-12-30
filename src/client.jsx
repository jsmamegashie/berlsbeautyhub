import { useEffect, useMemo, useState } from 'react'
import { connected, isPreview, plus, rpc, store, teamURL, today } from './api.js'
import { Hero, Swatch, pic } from './hair.jsx'
import { Check, Chips, DayStrip, Err, Field, Icon, Install, Message, PhotoField, Status, State, clock, date, ghs, go, length, link, near, nicePhone, useAct, useLoad } from './ui.jsx'

const LENGTHS = ['Short', 'Mid', 'Long']
export function Client({ route: [page, arg], site }) {
  const [saved, setSaved] = useState(() => store.get('saved', []))
  const toggle = slug => setSaved(l => { const n = l.includes(slug) ? l.filter(x => x !== slug) : [...l, slug].slice(-8); store.set('saved', n); return n })
  const cx = { site, saved, toggle }, by = s => site.services.find(x => x.slug === s)
  const P = { home: <Home {...cx} />, styles: <Styles {...cx} />, style: by(arg) && <Style s={by(arg)} {...cx} />, book: by(arg) && <Book key={arg} s={by(arg)} {...cx} />, saved: <Saved {...cx} />, mine: <Mine />, booking: <Booking key={arg} token={arg} {...cx} />, quote: <Quote {...cx} />, quoted: <Quoted key={arg} token={arg} />, bookquote: <Book key={arg} quote={arg} {...cx} /> }[page]
  const nav = [['home', 'Home', 'home'], ['styles', 'Styles', 'grid'], ['saved', 'Saved', 'heart'], ['mine', 'Bookings', 'cal']]
  const booking = ['book', 'bookquote'].includes(page), at = { style: 'styles', booking: 'mine', quoted: 'mine' }[page] || page
  return <div className={'client' + (booking ? ' booking' : '')}>
    {page !== 'home' && <header className="bar"><a className="logo" href="#home">berls</a><Nav nav={nav} at={at} /></header>}
    <main>{P || <div className="page"><div className="empty"><h1>That page has moved</h1><a className="btn" href="#styles">See all styles</a></div></div>}</main>
    {!booking && <Foot site={site} />}
    {!booking && <nav className="tabs" aria-label="Main">{nav.map(([h, t, i]) => <a key={h} href={'#' + h} aria-current={at === h ? 'page' : undefined}><Icon n={i} on={at === h && i !== 'cal'} />{t}</a>)}</nav>}
  </div>
}
const Nav = ({ nav, at }) => <nav aria-label="Pages">{nav.slice(1).map(([h, t]) => <a key={h} href={'#' + h} aria-current={at === h ? 'page' : undefined}>{t}</a>)}</nav>
const Save = ({ s, saved, toggle }) => { const on = saved.includes(s.slug); return <button className="round save" aria-pressed={on} aria-label={(on ? 'Remove ' : 'Save ') + s.name} onClick={() => toggle(s.slug)}><Icon n="heart" on={on} /></button> }
const Card = ({ s, ...cx }) => <article className="card"><a href={'#style-' + s.slug}><Swatch service={s} /><div className="cap glass"><h3>{s.name}</h3><p><b>{ghs(s.price)}</b><span>{length(s.minutes)}</span></p></div></a><Save s={s} {...cx} /></article>

function Home({ site, ...cx }) {
  const cats = [...new Set(site.services.map(s => s.category))], [cat, setCat] = useState(cats[0])
  const free = useLoad('free_slots', { p_days: 7 }), n = free.data?.[0], st = site.settings
  const hrs = st.hold_minutes >= 60 ? length(st.hold_minutes) : st.hold_minutes + ' minutes'
  return <>
    <section className="hero"><Hero /><nav aria-label="Pages"><a href="#styles">Styles</a><a href="#saved">Saved</a><a href="#mine">Bookings</a></nav>
      <div className="hero-card glass"><h1>Hair days start in {st.area.split(',')[0]}.</h1>{n && (connected || isPreview) && <p>Next free chair: <b>{near(n.day)}, {clock(n.start)}</b></p>}<a className="btn hot" href="#styles">Book your style</a></div></section>
    {cats.length > 0 && <section className="band"><div className="in"><div className="head"><h2>Pick your <i>style</i></h2><a className="more" href="#styles">See all {site.services.length}</a></div><Chips label="Type of style" options={cats.map(c => [c, c])} value={cat} onChange={setCat} />
      <div className="rail" key={cat}>{site.services.filter(s => s.category === cat).map(s => <Card key={s.id} s={s} {...cx} />)}</div></div></section>}
    <section className="bento in">
      <div className="b-photo b1"><img src={pic('locs')} alt="A client swinging her locs" /></div>
      <div className="b-text b2"><h2>{st.deposit_pct ? <>Your chair, <i>held.</i></> : <>Your chair, <i>booked.</i></>}</h2><p>{st.deposit_pct ? `We keep your time for ${hrs} while you send a ${st.deposit_pct}% deposit. It comes off your total.` : 'Pick a time and it is yours, with no deposit.'}</p></div>
      <div className="b-text b3"><h2>Plans <i>change.</i></h2><p>Move your appointment online, up to {st.change_hours} hours before.</p></div>
      <div className="b-photo b4"><img src={pic('coils')} alt="Defined natural curls" /></div>
      <div className="b-photo b5"><img src={pic('highlights')} alt="Copper and honey twists" /></div>
    </section>
    <section className="custom in"><div className="pins"><img src={pic('cornrows')} alt="" /><img src={pic('salon')} alt="A stylist braiding a client’s hair" /><img src={pic('wavy')} alt="" /></div><div><h2>Seen a look <i>you love?</i></h2><p>Send us the photo. We reply with a price and how long it takes, then you book it.</p><a className="btn" href="#quote">Get a price</a></div></section>
    {site.reviews.length > 0 && <section className="band"><div className="in"><h2>From <i>the chair</i></h2><div className="reviews">{site.reviews.map((r, i) => <blockquote key={i}><p>{r.body || r.title}</p><footer>{r.name}, {r.title}, {r.rating} out of 5</footer></blockquote>)}</div></div></section>}
  </>
}
function Foot({ site: { settings: s } }) {
  return <footer className="foot"><div className="in"><div><p className="logo">berls</p><h2>Find us</h2><p>{s.address || s.area}</p><p>{s.hours_text}</p></div><div className="foot-links">
    {s.whatsapp && <Message phone={s.whatsapp} text="Hello Berls, " label={'WhatsApp ' + nicePhone(s.whatsapp)} className="text" />}
    {s.instagram && <a href={'https://instagram.com/' + s.instagram} target="_blank" rel="noreferrer">Instagram @{s.instagram}</a>}
    <a href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Berls Beauty Hub ' + (s.address || s.area))} target="_blank" rel="noreferrer">Open in Maps</a><a href={teamURL}>Team sign-in</a></div></div></footer>
}
function Styles({ site, ...cx }) {
  const cats = [...new Set(site.services.map(s => s.category))], [cat, setCat] = useState('')
  return <div className="page"><h1>Styles <i>and prices</i></h1>{cats.length ? <><Chips label="Type of style" options={[['', 'All'], ...cats.map(c => [c, c])]} value={cat} onChange={setCat} />
    {cats.filter(c => !cat || c === cat).map(c => <section key={c} className="group"><h2>{c}</h2><div className="grid">{site.services.filter(s => s.category === c).map(s => <Card key={s.id} s={s} {...cx} />)}</div></section>)}</> : <p className="empty">The menu is being updated. Send us a photo for a price instead.</p>}
    <a className="strip" href="#quote"><b>Not on the list?</b><span>Send a photo and get a price</span><Icon n="right" /></a></div>
}
function Style({ s, site, ...cx }) {
  const team = site.staff.filter(x => x.services.includes(s.id)), dep = Math.ceil(s.price * site.settings.deposit_pct / 100)
  return <div className="page style"><div className="big"><Swatch service={s} /><Save s={s} {...cx} /></div><div><h1>{s.name}</h1><p className="lead">{s.blurb}</p>
    <dl><div><dt>Price</dt><dd>{ghs(s.price)}{s.long_extra > 0 && <small>{ghs(s.long_extra)} more for long hair</small>}</dd></div><div><dt>Time in the chair</dt><dd>{length(s.minutes)}</dd></div>{dep > 0 && <div><dt>Deposit to book</dt><dd>{ghs(dep)}<small>Taken off your total</small></dd></div>}{team.some(x => x.name) && <div><dt>Done by</dt><dd>{team.map(x => x.name).join(', ')}</dd></div>}</dl>
    <a className="btn wide" href={'#book-' + s.slug}>Choose a time</a></div></div>
}
function Saved({ site, saved, toggle }) {
  const l = site.services.filter(s => saved.includes(s.slug))
  return <div className="page"><h1>Saved looks</h1>{l.length ? <><p className="lead">Add these to a booking and your stylist will see them before you arrive.</p><div className="grid">{l.map(s => <Card key={s.id} s={s} saved={saved} toggle={toggle} />)}</div></> : <div className="empty"><p>Tap the heart on any style to keep it here.</p><a className="btn" href="#styles">See styles</a></div>}</div>
}

function Book({ s, quote, site, saved }) {
  const me = store.get('me', {}), looks = site.services.filter(x => saved.includes(x.slug) && x.id !== s?.id)
  const q = useLoad(quote && 'my_quote', { p_token: quote })
  const [v, setV] = useState({ len: 'Mid', addons: [], staff: '', day: '', start: null, name: me.name || '', phone: me.phone || '', note: '', photo: '', inspo: [], photo_ok: false, offers_ok: false }), set = k => x => setV(o => ({ ...o, [k]: x }))
  const [span, setSpan] = useState(14), { busy, error, act } = useAct()
  const slots = useLoad('free_slots', { p_service: s?.id ?? null, p_staff: v.staff || null, p_addons: v.addons, p_days: span, p_quote: quote ?? null })
  const byDay = useMemo(() => (slots.data || []).reduce((g, x) => ((g[x.day] ||= []).push(x), g), {}), [slots.data])
  const day = byDay[v.day] ? v.day : Object.keys(byDay)[0] || '', slot = byDay[day]?.find(x => x.start === v.start)
  const extra = site.addons.filter(a => v.addons.includes(a.id)), total = quote ? q.data?.price || 0 : s.price + extra.reduce((n, a) => n + a.price, 0) + (v.len === 'Long' ? s.long_extra : 0)
  const dep = Math.ceil(total * site.settings.deposit_pct / 100), team = site.staff.filter(x => quote || x.services.includes(s.id)), who = slot && (v.staff ? team.find(x => x.id === v.staff) : slot.staff.length === 1 && team.find(x => x.id === slot.staff[0]))
  const submit = () => act(async () => {
    try {
      const { token } = await rpc('create_booking', { p: { service: s?.id, quote, day, start: slot.start, staff: v.staff, addons: v.addons, hair_length: v.len, name: v.name, phone: v.phone, note: v.note, photo: v.photo, inspo: v.inspo, photo_ok: v.photo_ok, offers_ok: v.offers_ok } })
      store.set('me', { name: v.name, phone: v.phone }); keep('booking', token); go('booking-' + token)
    } catch (e) { slots.reload(); throw e }
  })
  if (quote && (!q.data || q.data.status !== 'quoted')) return <div className="page">{q.loading ? <p className="empty">Loading</p> : <div className="empty"><p>This quote has already been used or is not ready.</p><a className="btn" href="#mine">My bookings</a></div>}</div>
  const ready = slot && (quote || (v.name.trim() && v.phone.trim()))
  return <div className="book-bg"><Backdrop s={s} q={q.data} /><form className="page book" onSubmit={e => { e.preventDefault(); if (ready) submit() }}>
    <div className="book-head"><Swatch service={s} photo={q.data?.photo_id} look={s ? undefined : 'locstyle'} /><div><h1>{s?.name || 'Your custom style'}</h1><p>{s ? ghs(s.price) : ghs(total)}, about {length((s || q.data).minutes + extra.reduce((n, a) => n + a.minutes, 0))}</p></div></div>
    {!quote && <><section><h2>Your hair</h2><Chips label="Hair length" options={LENGTHS.map(l => [l, l === 'Mid' ? 'Medium' : l, l === 'Long' && s.long_extra ? '+' + ghs(s.long_extra) : ''])} value={v.len} onChange={set('len')} /></section>
      {site.addons.length > 0 && <section><h2>Add a little extra</h2><Chips multi label="Add-ons" options={site.addons.map(a => [a.id, a.name, '+' + ghs(a.price)])} value={v.addons} onChange={set('addons')} /></section>}</>}
    <section><h2>Who and when</h2>{team.length > 1 && <Chips label="Stylist" options={[['', 'Anyone free'], ...team.map(x => [x.id, x.name])]} value={v.staff} onChange={set('staff')} />}
      {slots.error ? <Err>{slots.error}</Err> : slots.data && !Object.keys(byDay).length ? <p className="none">{team.length ? `No free times in the next ${span} days.` : 'Online times are not open for this style yet.'}</p> : <><DayStrip from={today()} days={span} value={day} disabled={d => !byDay[d]} onChange={d => setV(o => ({ ...o, day: d, start: null }))} />
        <div className={'times' + (slots.loading ? ' dim' : '')} role="group" aria-label={day && 'Times on ' + date(day)}>{byDay[day]?.map(x => <button type="button" key={x.start} className="chip" aria-pressed={slot === x} onClick={() => setV(o => ({ ...o, day, start: x.start }))}>{clock(x.start)}</button>)}</div></>}
      {span < site.settings.max_days && <button type="button" className="text" onClick={() => setSpan(x => Math.min(x + 14, site.settings.max_days))}>Show later dates</button>}</section>
    <section><h2>Your details</h2>{!quote && <div className="two"><Field id="name" label="Name" autoComplete="name" value={v.name} onChange={set('name')} /><Field id="phone" label="WhatsApp number" type="tel" autoComplete="tel" placeholder="024 123 4567" value={v.phone} onChange={set('phone')} /></div>}
      {looks.length > 0 && <div className="field"><span className="lab">Show your stylist these saved looks</span><div className="picks">{looks.map(x => { const on = v.inspo.includes(x.slug); return <button type="button" key={x.id} aria-pressed={on} aria-label={x.name} onClick={() => set('inspo')(on ? v.inspo.filter(i => i !== x.slug) : [...v.inspo, x.slug])}><Swatch service={x} /><span>{x.name}</span></button> })}</div></div>}
      <Field area id="note" label="Anything we should know? (optional)" placeholder="Sensitive scalp, braid size, colour you like" value={v.note} onChange={set('note')} />
      {!quote && <PhotoField id="ref" label="A photo of the look (optional)" value={v.photo} onChange={set('photo')} />}
      <Check id="pok" checked={v.photo_ok} onChange={set('photo_ok')}>You can photograph my finished hair for Berls’ page (optional)</Check>{!quote && <Check id="ofr" checked={v.offers_ok} onChange={set('offers_ok')}>Send me offers on WhatsApp (optional)</Check>}</section>
    <div className="dock"><div><b>{slot ? `${near(day)}, ${clock(slot.start)}${who?.name ? ' with ' + who.name : ''}` : 'Pick a time'}</b><span>{ghs(total)}{dep > 0 && `, deposit ${ghs(dep)}`}</span></div><button className="btn hot" disabled={!ready || busy}>{busy ? 'Holding' : dep ? 'Hold this time' : 'Book this time'}</button><Err>{error}</Err>{slot && !ready && <p className="hint">Add your name and WhatsApp number to finish.</p>}</div>
  </form></div>
}
const Backdrop = ({ s, q }) => <div className="backdrop" aria-hidden="true"><Swatch service={s} photo={s ? undefined : q?.photo_id} look={s ? undefined : 'locstyle'} /></div>
const keep = (kind, token) => store.set('mine', [{ kind, token }, ...store.get('mine', []).filter(x => x.token !== token)].slice(0, 30))

function Mine() {
  const [l, set] = useState(null)
  useEffect(() => { Promise.all(store.get('mine', []).map(async x => ({ ...x, d: await rpc(x.kind === 'booking' ? 'my_booking' : 'my_quote', { p_token: x.token }).catch(() => null) }))).then(r => set(r.filter(x => x.d))) }, [])
  return <div className="page"><h1>Your bookings</h1>{!l ? <p className="empty">Loading</p> : l.length ? <><ul className="list">{l.map(({ kind, token, d }) => <li key={token}><a href={`#${kind === 'booking' ? 'booking' : 'quoted'}-${token}`}>{kind === 'booking' ? <><div><b>{d.title}</b><span>{near(d.day)}, {clock(d.start)} with {d.staff}</span></div><Status b={d} /></> : <><div><b>Custom style</b><span>{d.status === 'quoted' ? ghs(d.price) + ', ready to book' : d.details || 'Photo sent'}</span></div><span className="status">{{ open: 'Waiting for a price', quoted: 'Price ready', booked: 'Booked', declined: 'Not possible' }[d.status]}</span></>}</a></li>)}</ul><p className="hint">These are kept on this phone. Open your booking link to see one on another phone.</p><Install what="Berls" /></> : <div className="empty"><p>Bookings you make on this phone show up here.</p><a className="btn" href="#styles">Book a style</a></div>}</div>
}

function Booking({ token, site }) {
  const q = useLoad('my_booking', { p_token: token }, 30000), b = q.data, st = site.settings, { busy, error, act } = useAct()
  const [ref, setRef] = useState(''), [mode, setMode] = useState(''), [rate, setRate] = useState(0), [say, setSay] = useState(''), [ok, setOk] = useState(false)
  useEffect(() => { if (b) keep('booking', token) }, [!!b])
  const run = (n, a) => act(async () => { await rpc(n, { p_token: token, ...a }); await q.reload(); setMode('') })
  if (!b) return <div className="page">{q.loading ? <p className="empty">Loading</p> : <div className="empty"><h1>We can’t find that booking</h1><p>{q.error || 'Check the link, or book again.'}</p><a className="btn" href="#styles">Book a style</a></div>}</div>
  const waits = b.status === 'pending' && !b.claimed, left = b.hold_until && new Date(b.hold_until), mine = site.services.find(s => s.id === b.service_id)
  const title = { pending: b.claimed ? 'We’re checking your deposit' : 'Your time is held', confirmed: 'You’re booked', completed: 'Thanks for coming', no_show: 'We missed you', cancelled: 'This booking is cancelled', expired: 'The hold has ended' }[b.status]
  return <div className="book-bg"><div className="backdrop" aria-hidden="true"><Swatch service={mine} photo={mine ? undefined : b.photo_id} look={mine ? undefined : 'locstyle'} /></div><div className="page ticket-page"><div className="ticket"><Swatch service={mine} photo={mine ? undefined : b.photo_id} look={mine ? undefined : 'locstyle'} /><div className="ticket-in"><h1>{title}</h1><p className="when">{date(b.day, { weekday: 'long', day: 'numeric', month: 'long' })}<br />{clock(b.start)} to about {clock(b.end)}</p>
    <dl><div><dt>Style</dt><dd>{b.title}</dd></div><div><dt>Stylist</dt><dd>{b.staff}</dd></div>{b.addons.map(a => <div key={a.name}><dt>{a.name}</dt><dd>{ghs(a.price)}</dd></div>)}<div><dt>Total</dt><dd>{ghs(b.total)}</dd></div>{b.deposit_paid > 0 && <div><dt>Deposit received</dt><dd>{ghs(b.deposit_paid)}</dd></div>}{b.status === 'confirmed' && <div><dt>To pay at the salon</dt><dd>{ghs(b.total - b.deposit_paid)}</dd></div>}</dl></div></div>
    <div className="ticket-side">
      {waits && <section className="pay"><h2>Send {ghs(b.deposit)} by {left.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Africa/Accra' })}{left.toISOString().slice(0, 10) !== today() && ' ' + near(left.toISOString().slice(0, 10)).toLowerCase()}</h2>
        {st.momo_number ? <p>MoMo to <b>{st.momo_number}</b>{st.momo_name && <>, name <b>{st.momo_name}</b></>}. The deposit is not refunded if you cancel, but you can move your time.</p> : <p>The salon will send you the MoMo number on WhatsApp. The deposit is not refunded if you cancel, but you can move your time.</p>}
        <form onSubmit={e => { e.preventDefault(); run('claim_deposit', { p_ref: ref }) }}><Field id="momo" label="Name on the MoMo you paid from" value={ref} onChange={setRef} /><button className="btn wide" disabled={busy || ref.trim().length < 2}>I’ve sent it</button></form></section>}
      {b.status === 'pending' && b.claimed && <p className="lead">Your time is safe. This page changes to “You’re booked” once the salon sees the money.</p>}
      {['expired', 'cancelled'].includes(b.status) && mine && <a className="btn wide" href={'#book-' + mine.slug}>Book again</a>}
      {b.status === 'completed' && (b.review && mode !== 'review' ? <p className="lead">You gave this {b.review.rating} out of 5. <button className="text" onClick={() => { setRate(b.review.rating); setSay(b.review.body); setMode('review') }}>Change it</button></p> : <form className="pay" onSubmit={e => { e.preventDefault(); run('add_review', { p_rating: rate, p_body: say }) }}><h2>How was it?</h2><Chips label="Rating out of 5" options={[1, 2, 3, 4, 5].map(n => [n, String(n)])} value={rate} onChange={setRate} /><Field area id="say" label="Tell others about it (optional)" value={say} onChange={setSay} /><button className="btn" disabled={!rate || busy}>Send review</button></form>)}
      <Err>{error}</Err>
      {mode === 'move' ? <Move b={b} onPick={(d, s) => run('move_booking', { p_day: d, p_start: s })} busy={busy} onClose={() => setMode('')} /> : mode === 'cancel' ? <div className="pay"><h2>Cancel this booking?</h2><p>{b.deposit_paid ? 'Your deposit will not be refunded. Moving to another day keeps it.' : 'Your time will go to someone else.'}</p><div className="row"><button className="btn" disabled={busy} onClick={() => run('cancel_booking')}>Cancel booking</button><button className="btn line" onClick={() => setMode('')}>Keep it</button></div></div> : b.can_change && <div className="row"><button className="btn line" onClick={() => setMode('move')}>Move to another time</button><button className="text" onClick={() => setMode('cancel')}>Cancel booking</button></div>}
      <div className="row">{st.whatsapp && <Message phone={st.whatsapp} text={`Hello Berls, about my ${b.title} on ${date(b.day)} at ${clock(b.start)}: `} label="Message the salon" className="text" />}<button className="text" onClick={() => navigator.clipboard?.writeText(link('booking-' + token)).then(() => setOk(true), () => {})}>{ok ? 'Link copied' : 'Copy booking link'}</button></div>
    </div></div></div>
}
function Move({ b, onPick, busy, onClose }) {
  const [d, setD] = useState(''), q = useLoad('free_slots', { p_token: b.token, p_days: 21 }), g = (q.data || []).reduce((g, x) => ((g[x.day] ||= []).push(x), g), {}), day = g[d] ? d : Object.keys(g)[0]
  return <section className="pay"><h2>Pick a new time</h2><State q={q}>{day ? <><DayStrip from={today()} days={21} value={day} onChange={setD} disabled={x => !g[x]} /><div className="times">{g[day].map(x => <button key={x.start} className="chip" disabled={busy} onClick={() => onPick(day, x.start)}>{clock(x.start)}</button>)}</div></> : <p>No other times are free in the next three weeks.</p>}</State><button className="text" onClick={onClose}>Keep my time</button></section>
}
function Quote() {
  const me = store.get('me', {}), [v, setV] = useState({ name: me.name || '', phone: me.phone || '', details: '', photo: '', hair_length: 'Mid' }), set = k => x => setV(o => ({ ...o, [k]: x })), { busy, error, act } = useAct()
  return <form className="page narrow" onSubmit={e => { e.preventDefault(); act(async () => { const { token } = await rpc('request_quote', { p: v }); store.set('me', { name: v.name, phone: v.phone }); keep('quote', token); go('quoted-' + token) }) }}><h1>Get a price for your look</h1><p className="lead">Show us the style. We’ll reply with the price and how long it takes.</p>
    <PhotoField id="qphoto" label="Photo of the style" value={v.photo} onChange={set('photo')} /><Field area id="details" label="Describe it" placeholder="Length, size, colour, beads or curls" value={v.details} onChange={set('details')} />
    <div className="field"><span className="lab">Your hair now</span><Chips label="Hair length" options={LENGTHS.map(l => [l, l === 'Mid' ? 'Medium' : l])} value={v.hair_length} onChange={set('hair_length')} /></div>
    <div className="two"><Field id="name" label="Name" autoComplete="name" value={v.name} onChange={set('name')} /><Field id="phone" label="WhatsApp number" type="tel" autoComplete="tel" placeholder="024 123 4567" value={v.phone} onChange={set('phone')} /></div><Err>{error}</Err><button className="btn wide" disabled={busy}>Ask for a price</button></form>
}
function Quoted({ token }) {
  const q = useLoad('my_quote', { p_token: token }, 30000), d = q.data
  useEffect(() => { if (d) keep('quote', token) }, [!!d])
  if (!d) return <div className="page">{q.loading ? <p className="empty">Loading</p> : <p className="empty">We can’t find that request.</p>}</div>
  return <div className="page narrow"><h1>{{ open: 'We’ve got your photo', quoted: ghs(d.price), booked: 'This one is booked', declined: 'We can’t do this one' }[d.status]}</h1><p className="lead">{{ open: 'The salon will look at it and send you a price. It will also show here.', quoted: `About ${length(d.minutes || 60)} in the chair.`, booked: 'See it in your bookings.', declined: 'Try a style from our menu.' }[d.status]}</p>{d.reply && <p className="bubble">{d.reply}</p>}
    {d.status === 'quoted' && <a className="btn wide" href={'#bookquote-' + token}>Choose a time</a>}{d.status !== 'quoted' && <a className="btn line" href={d.status === 'booked' ? '#mine' : '#styles'}>{d.status === 'booked' ? 'Your bookings' : 'See our styles'}</a>}{d.photo_id && <div className="ref"><Swatch photo={d.photo_id} /></div>}{d.details && <p>{d.details}</p>}</div>
}
