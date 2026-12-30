import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './fonts.css'
import './styles.css'
import { ONE, clientURL, isPreview, net, resetPreview, teamURL } from './api.js'
import { Client } from './client.jsx'
import { Team } from './team.jsx'
import { State, Toasts, useLoad } from './ui.jsx'
const p = location.pathname.replace(/\/$/, ''), TEAM = !ONE && /^\/(team|admin|staff)$/.test(p)
if (TEAM && p !== '/team') history.replaceState(null, '', '/team' + location.hash)
if (!location.hash && p === '/book') { history.replaceState(null, '', '/'); location.hash = 'styles' }
if (isPreview) document.head.append(Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' }))
const read = () => { const h = decodeURIComponent(location.hash.slice(1)) || (TEAM ? 'team' : 'home'), i = h.indexOf('-'); return i < 0 ? [h, ''] : [h.slice(0, i), h.slice(i + 1)] }
function App() {
  const [route, set] = useState(read), site = useLoad('site_info')
  useEffect(() => { const h = () => { set(read()); scrollTo(0, 0) }; addEventListener('hashchange', h); return () => removeEventListener('hashchange', h) }, [])
  const team = TEAM || route[0] === 'team', [stale, setStale] = useState(net.stale)
  useEffect(() => { const h = () => setStale(net.stale); addEventListener('berls-net', h); return () => removeEventListener('berls-net', h) }, [])
  return <>{isPreview && <div className="preview"><span>Preview, not real bookings</span><a href={team ? clientURL : teamURL}>{team ? 'Client side' : 'Team side'}</a><button onClick={resetPreview}>Start over</button></div>}
    {stale && <p className="offline" role="status">You’re offline. This is the last diary we saved.</p>}
    <State q={site}>{site.data && (team ? <Team page={route[0] === 'team' ? route[1] : ''} site={site.data} reloadSite={site.reload} /> : <Client route={route} site={site.data} />)}</State><Toasts /></>
}
createRoot(document.getElementById('root')).render(<App />)
