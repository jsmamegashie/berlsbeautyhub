import { useCallback, useEffect, useRef, useState } from 'react'
import { install, isPreview, plus, rpc, today } from './api.js'
export const go = h => { location.hash = h }
export const ghs = n => 'GHS ' + Number(n || 0).toLocaleString('en-GB')
export const clock = m => `${(m / 60 | 0) % 12 || 12}:${String(m % 60).padStart(2, '0')} ${m % 1440 < 720 ? 'am' : 'pm'}`
export const length = m => m < 60 ? `${m} min` : `${m / 60 | 0} hr${m >= 120 ? 's' : ''}${m % 60 ? ` ${m % 60} min` : ''}`
export const date = (d, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(d).toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' })
export const near = d => d === today() ? 'Today' : d === plus(today(), 1) ? 'Tomorrow' : date(d)
export const nearly = d => { const t = near(d); return /^To/.test(t) ? t.toLowerCase() : 'on ' + t }
export const nicePhone = p => p?.startsWith('233') ? '0' + p.slice(3, 5) + ' ' + p.slice(5, 8) + ' ' + p.slice(8) : p ? '+' + p : ''
export const link = t => location.origin + (import.meta.env.MODE === 'onefile' ? location.pathname : '/') + '#' + t

export function useLoad(name, args, every) {
  const [s, set] = useState({ data: null, error: null }), key = JSON.stringify(args ?? null), n = useRef(0)
  const load = useCallback(() => { if (!name) return; const i = ++n.current; return rpc(name, JSON.parse(key) ?? undefined).then(data => i === n.current && set({ data, error: null, key }), e => i === n.current && set(o => ({ data: o.key === key ? o.data : null, error: e.message, key }))) }, [name, key])
  useEffect(() => { load(); const seen = () => !document.hidden && load(), t = every && setInterval(seen, every); if (every) document.addEventListener('visibilitychange', seen); return () => { clearInterval(t); document.removeEventListener('visibilitychange', seen); n.current++ } }, [load, every])
  return { ...s, loading: s.key !== key, reload: load }
}
export function useAct() {
  const [busy, setBusy] = useState(false), [error, setError] = useState('')
  const act = async fn => { if (busy) return; setBusy(true); setError(''); try { return await fn() } catch (e) { setError(e.message) } finally { setBusy(false) } }
  return { busy, error, act, setError }
}
export const Err = ({ children }) => children ? <p className="err" role="alert">{children}</p> : null
export const State = ({ q, children }) => q.error && !q.data ? <div className="empty"><p>{q.error}</p><button className="btn line" onClick={q.reload}>Try again</button></div> : q.data == null ? <p className="empty" role="status">Loading</p> : children

const I = { sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4', inbox: 'M4 13l3-8h10l3 8v6H4zM4 13h5l1 2.5h4l1-2.5h5', more: 'M4 7h16M4 12h16M4 17h16', plus: 'M12 5v14M5 12h14', scissors: 'M7 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M7 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M9 8l11 9M9 16L20 7', star: 'M12 4l2.5 5.2 5.7.8-4.1 4 1 5.7L12 17l-5.1 2.7 1-5.7-4.1-4 5.7-.8z', phone: 'M8 3h8v18H8zM11 18h2', out: 'M10 5H5v14h5M14 8l4 4-4 4M18 12H9', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', grid: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z', heart: 'M12 20S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15 12 20 12 20z', cal: 'M5 6h14v14H5zM5 10h14M9 3v5M15 3v5', camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 16.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z', people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-4 2.5-6 6-6s6 2 6 6M16 4.5a3.5 3.5 0 0 1 0 6.5M17.5 14.3c2.3.7 3.5 2.7 3.5 5.7', money: 'M3 7h18v11H3zM12 15a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M6 10v5M18 10v5', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5', left: 'M14 6l-6 6 6 6', right: 'M10 6l6 6-6 6', x: 'M6 6l12 12M18 6L6 18' }
export const Icon = ({ n, on }) => <svg className="icon" viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={I[n]} /></svg>

export function Sheet({ title, onClose, children }) {
  const r = useRef(); useEffect(() => { const d = r.current; d.showModal(); return () => d.close() }, [])
  return <dialog ref={r} className="sheet" aria-label={title} onCancel={e => { e.preventDefault(); onClose() }} onClick={e => e.target === r.current && onClose()}>
    <div className="sheet-in"><header><h2>{title}</h2><button className="round" onClick={onClose} aria-label="Close"><Icon n="x" /></button></header>{children}</div></dialog>
}
export const Chips = ({ label, options, value, onChange, multi }) => <div className="chips" role="group" aria-label={label}>{options.map(([v, t, x]) => { const on = multi ? value.includes(v) : value === v; return <button type="button" key={v} className="chip" aria-pressed={on} onClick={() => onChange(multi ? on ? value.filter(q => q !== v) : [...value, v] : v)}>{t}{x && <small>{x}</small>}</button> })}</div>
export const Field = ({ id, label, hint, area, ...p }) => <div className="field"><label htmlFor={id}>{label}</label>{area ? <textarea id={id} rows="3" {...p} onChange={e => p.onChange(e.target.value)} /> : <input id={id} {...p} onChange={e => p.onChange(e.target.value)} />}{hint && <p className="hint">{hint}</p>}</div>
export const Check = ({ id, checked, onChange, children }) => <label className="check" htmlFor={id}><input id={id} type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} /><span>{children}</span></label>

export async function shrink(file) {
  const src = URL.createObjectURL(file)
  try {
    const img = new Image(); img.src = src; await img.decode()
    for (const [side, q] of [[1100, .8], [900, .7], [700, .6]]) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = img.naturalWidth * k; c.height = img.naturalHeight * k
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); const d = c.toDataURL('image/jpeg', q); if (d.length < 410000) return d
    }
    throw 0
  } catch { throw new Error('That photo could not be read. Try a JPG or a screenshot.') } finally { URL.revokeObjectURL(src) }
}
export function PhotoField({ id, label, value, onChange }) {
  const { error, act } = useAct()
  return <div className="field"><span className="lab" id={id + '-l'}>{label}</span><div className="photo-in">{value && <img src={value} alt="Your photo" />}
    <label className="btn line" htmlFor={id}>{value ? 'Change photo' : 'Add a photo'}</label><input id={id} className="vh" type="file" accept="image/*" aria-labelledby={id + '-l'} onChange={e => { const f = e.target.files[0]; e.target.value = ''; if (f) act(async () => onChange(await shrink(f))) }} />
    {value && <button type="button" className="text" onClick={() => onChange('')}>Remove</button>}</div><Err>{error}</Err></div>
}
// WhatsApp message, written for you. The preview never opens a chat because its numbers are made up.
export function Message({ phone, text, label, className = 'btn line', onSent }) {
  const [open, setOpen] = useState(false), [ok, setOk] = useState(false)
  if (!isPreview) return <a className={className} href={`https://wa.me/${phone}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" onClick={onSent}>{label}</a>
  return <><button type="button" className={className} onClick={() => setOpen(true)}>{label}</button>{open && <Sheet title="WhatsApp message" onClose={() => { setOpen(false); setOk(false) }}><p className="bubble">{text}</p><p className="hint">In the live app this opens WhatsApp with the message ready to send.</p><button className="btn" onClick={() => { navigator.clipboard?.writeText(text).catch(() => {}); setOk(true); onSent?.() }}>{ok ? 'Copied' : 'Copy message'}</button></Sheet>}</>
}
const LABEL = { pending: 'Waiting for deposit', confirmed: 'Confirmed', completed: 'Done', no_show: 'No-show', cancelled: 'Cancelled', expired: 'Hold ended' }
export const Status = ({ b }) => <span className={'status ' + b.status}>{b.status === 'pending' && b.claimed ? 'Checking deposit' : LABEL[b.status]}</span>
export function DayStrip({ from, days, value, onChange, count, disabled }) {
  const r = useRef(); useEffect(() => { const w = r.current, a = w?.querySelector('[aria-pressed=true]'); if (a) w.scrollLeft = a.offsetLeft - w.offsetLeft - w.clientWidth / 2 + a.clientWidth / 2 }, [value])
  return <div className="days" ref={r} role="group" aria-label="Choose a day">{Array.from({ length: days }, (_, i) => plus(from, i)).map(d => <button type="button" key={d} aria-pressed={d === value} disabled={disabled?.(d)} aria-label={date(d, { weekday: 'long', day: 'numeric', month: 'long' })} onClick={() => onChange(d)}><span>{d === today() ? 'Today' : date(d, { weekday: 'short' })}</span><b>{+d.slice(8)}</b><span>{count ? (count[d] ? count[d] + ' booked' : 'Free') : date(d, { month: 'short' })}</span></button>)}</div>
}

export const toast = t => dispatchEvent(new CustomEvent('berls-toast', { detail: t }))
export function Toasts() { const [t, set] = useState(''); useEffect(() => { let k; const h = e => { set(e.detail); clearTimeout(k); k = setTimeout(() => set(''), 2800) }; addEventListener('berls-toast', h); return () => { clearTimeout(k); removeEventListener('berls-toast', h) } }, []); return <div className="toast" role="status" data-on={!!t}>{t}</div> }
export function Install({ what }) {
  const [, bump] = useState(0), [how, setHow] = useState(false); useEffect(() => { const h = () => bump(n => n + 1); addEventListener('berls-install', h); return () => removeEventListener('berls-install', h) }, [])
  if (install.done) return null
  return <div className="install"><Icon n="phone" /><div><b>Put {what} on your phone</b><span>{how ? install.ios ? 'In Safari, tap Share, then “Add to Home Screen”.' : 'Open your browser menu, then tap “Install app” or “Add to Home screen”.' : 'Opens like an app, full screen.'}</span></div>{!how && <button className="btn" onClick={() => install.ready ? install.go() : setHow(true)}>Add</button>}</div>
}
