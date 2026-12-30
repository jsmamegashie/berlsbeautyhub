import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './fonts.css'
import './styles.css'
import { isPreview, resetPreview } from './api.js'
import { Client } from './client.jsx'
import { Team } from './team.jsx'
import { State, useLoad } from './ui.jsx'
const p = location.pathname.replace(/\/$/, '')
if (!location.hash && /\/(admin|staff)$/.test(p)) location.hash = 'team'
if (!location.hash && /\/book$/.test(p)) location.hash = 'styles'
if (isPreview) document.head.append(Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' }))
const read = () => { const h = decodeURIComponent(location.hash.slice(1)) || 'home', i = h.indexOf('-'); return i < 0 ? [h, ''] : [h.slice(0, i), h.slice(i + 1)] }
function App() {
  const [route, set] = useState(read), site = useLoad('site_info')
  useEffect(() => { const h = () => { set(read()); scrollTo(0, 0) }; addEventListener('hashchange', h); return () => removeEventListener('hashchange', h) }, [])
  const team = route[0] === 'team'
  return <>{isPreview && <div className="preview"><span>Preview, not real bookings</span><a href={team ? '#home' : '#team'}>{team ? 'Client side' : 'Team side'}</a><button onClick={resetPreview}>Start over</button></div>}
    <State q={site}>{site.data && (team ? <Team page={route[1]} site={site.data} reloadSite={site.reload} /> : <Client route={route} site={site.data} />)}</State></>
}
createRoot(document.getElementById('root')).render(<App />)
