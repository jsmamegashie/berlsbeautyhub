import { createClient } from '@supabase/supabase-js'
import { createPreview, emptyState, sampleState, today } from './preview.js'
const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_KEY
// connected: real Supabase. demo: sample data, only for trying the app out. Otherwise the site is
// public but closed: it shows the menu and times, and never pretends a booking was made.
export const connected = !!(url && key), isPreview = !connected && (import.meta.env.MODE === 'onefile' || import.meta.env.VITE_DEMO === '1')
const sb = connected ? createClient(url, key) : null
const SOON = 'Online booking opens soon, so nothing has been booked or sent yet. Please check back shortly.'
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('berls-' + k)) ?? d } catch { return d } },
  set(k, v) { try { localStorage.setItem('berls-' + k, JSON.stringify(v)) } catch { /* private mode */ } },
}
let pv
if (isPreview) {
  const old = store.get('preview-2'), fresh = old && Date.now() - old.at < 3 * 864e5
  const state = fresh ? old.state : sampleState(), at = fresh ? old.at : Date.now()
  pv = createPreview({ state, save: s => store.set('preview-2', { at, state: s }), me: store.get('preview-me') })
}
// The team can still read the last diary they saw when the network drops. Signing out clears it.
const KEEP = ['whoami', 'my_day', 'admin_today', 'admin_bookings', 'site_info']
export const net = { stale: false, set(v) { if (net.stale !== v) { net.stale = v; dispatchEvent(new Event('berls-net')) } } }
if (!connected && !isPreview) {
  const state = emptyState(), day = [540, 1140]
  state.staff.push({ id: 'salon', name: '', email: null, role: 'stylist', bookable: true, active: true, sort: 0, services: state.services.map(x => x.id), hours: { 0: day, 2: day, 3: day, 4: day, 5: day, 6: day }, off: [] })
  pv = createPreview({ state })
}
export async function rpc(name, args) {
  if (!connected && !isPreview && !['site_info', 'free_slots', 'my_booking', 'my_quote', 'whoami', 'get_photo'].includes(name)) throw new Error(SOON)
  if (pv) return pv.call(name, args)
  if (!KEEP.includes(name)) return remote(name, args)
  const k = 'seen-' + name + JSON.stringify(args ?? '')
  try { const d = await remote(name, args); net.set(false); if (location.pathname.startsWith('/team')) store.set(k, d); return d }
  catch (e) { const old = /^No connection/.test(e.message) && store.get(k); if (!old) throw e; net.set(true); return old }
}
async function remote(name, args) {
  const { data, error } = await sb.rpc(name, args)
  if (error) throw new Error(/fetch/i.test(error.message) ? 'No connection. Check your internet and try again.' : error.message)
  return data
}
const photos = new Map()
export const getPhoto = id => { if (!photos.has(id)) photos.set(id, rpc('get_photo', { p_id: id })); return photos.get(id) }
export const auth = {
  people: () => pv.team(),
  previewAs(id) { store.set('preview-me', id); pv.as(id) },
  async signIn(email, password) { if (!connected) throw new Error('Team sign-in opens once the salon’s account is connected.'); const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw new Error('That email and password do not match.') },
  async signOut() { try { Object.keys(localStorage).filter(k => k.startsWith('berls-seen-')).forEach(k => localStorage.removeItem(k)) } catch { /* private mode */ } ; if (sb) await sb.auth.signOut(); else this.previewAs(null) },
}
export const resetPreview = () => { store.set('preview-2', null); store.set('preview-me', null); store.set('mine', []); location.href = clientURL; location.reload() }
export { today }
export { plus } from './preview.js'

export const ONE = import.meta.env.MODE === 'onefile'
export const teamURL = ONE ? '#team' : '/team', clientURL = ONE ? '#home' : '/'
// Install to the home screen
let ask = null
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; dispatchEvent(new Event('berls-install')) })
export const install = {
  get done() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true },
  get ready() { return !!ask }, ios: /iphone|ipad/i.test(navigator.userAgent) || (/mac/i.test(navigator.platform) && navigator.maxTouchPoints > 1),
  async go() { if (!ask) return false; ask.prompt(); const r = await ask.userChoice; ask = null; dispatchEvent(new Event('berls-install')); return r.outcome === 'accepted' },
}
if (!ONE && import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})
