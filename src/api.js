import { createClient } from '@supabase/supabase-js'
import { createPreview, sampleState, today } from './preview.js'
const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_KEY
export const isPreview = !(url && key)
const sb = isPreview ? null : createClient(url, key)
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('berls-' + k)) ?? d } catch { return d } },
  set(k, v) { try { localStorage.setItem('berls-' + k, JSON.stringify(v)) } catch { /* private mode */ } },
}
let pv
if (isPreview) {
  const old = store.get('preview'), fresh = old && Date.now() - old.at < 3 * 864e5
  const state = fresh ? old.state : sampleState(), at = fresh ? old.at : Date.now()
  pv = createPreview({ state, save: s => store.set('preview', { at, state: s }), me: store.get('preview-me') })
}
export async function rpc(name, args) {
  if (pv) return pv.call(name, args)
  const { data, error } = await sb.rpc(name, args)
  if (error) throw new Error(/fetch/i.test(error.message) ? 'No connection. Check your internet and try again.' : error.message)
  return data
}
const photos = new Map()
export const getPhoto = id => { if (!photos.has(id)) photos.set(id, rpc('get_photo', { p_id: id })); return photos.get(id) }
export const auth = {
  people: () => pv.team(),
  previewAs(id) { store.set('preview-me', id); pv.as(id) },
  async signIn(email, password) { const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw new Error('That email and password do not match.') },
  async signOut() { if (pv) this.previewAs(null); else await sb.auth.signOut() },
}
export const resetPreview = () => { store.set('preview', null); store.set('preview-me', null); store.set('mine', []); location.hash = 'home'; location.reload() }
export { today }
export { plus } from './preview.js'
