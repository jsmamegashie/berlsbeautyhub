// Stand-in photos (Pexels, free licence) show until the salon uploads its own work for a style.
import { memo, useEffect, useState } from 'react'
import { getPhoto } from './api.js'
const files = import.meta.glob('./photos/*.webp', { eager: true, import: 'default' })
export const pic = n => files[`./photos/${n}.webp`]
export const LOOK_NAMES = ['knotless', 'box', 'cornrows', 'wavy', 'sleek', 'bounce', 'coils', 'waves', 'press', 'locs', 'locstyle', 'starter', 'colour', 'highlights', 'toning']
export const Swatch = memo(function Swatch({ service, look, photo, className = '' }) {
  const id = photo || service?.photo_id, [src, setSrc] = useState(null)
  useEffect(() => { let on = true; setSrc(null); if (id) id.startsWith('data:') ? setSrc(id) : getPhoto(id).then(d => on && setSrc(d)).catch(() => {}); return () => { on = false } }, [id])
  return <img className={'swatch ' + className} src={src || pic(service?.look || look) || pic('knotless')} alt={service?.name || ''} />
})
export function Hero() {
  const q = '(min-width: 800px)', [wide, setWide] = useState(() => matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), h = () => setWide(m.matches); m.addEventListener('change', h); return () => m.removeEventListener('change', h) }, [])
  // the name sits between the photo and the cut-out hair
  return <svg className="hero-pic" viewBox={wide ? '160 215 2280 1290' : '700 150 1199 1640'} preserveAspectRatio={wide ? 'xMidYMid slice' : 'xMidYMin slice'} role="img" aria-label="Berls Beauty Hub">
    <image href={pic('hero')} width="2599" height="1798" />
    <text transform={wide ? 'translate(1300 850) scale(1 1.0)' : 'translate(1299 706) scale(1 1.6)'} textAnchor="middle" textLength={wide ? 1960 : 770} lengthAdjust="spacingAndGlyphs" fontFamily="Abril Fatface" fontSize={wide ? 640 : 252} fill="#ffe3ec" stroke="#ffe3ec" strokeWidth={wide ? 14 : 7} strokeLinejoin="round">BERLS</text>
    <image href={pic('hair')} x="700" y="640" width="1199" height="360" />
  </svg>
}
