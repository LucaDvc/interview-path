import { useEffect, useState } from 'react'
import { LibraryView, ItemView } from './views/LibraryView'
import { PixelMark } from './views/PixelMark'
import { ScheduleView } from './views/ScheduleView'
import { SessionView } from './views/SessionView'
import { SettingsView } from './views/SettingsView'
import { TodayView } from './views/TodayView'

type Route = { name: 'today' | 'schedule' | 'library' | 'settings' } | { name: 'item'; code: string } | { name: 'session'; id: string }

function parseRoute(hash: string): Route {
  const [, name, param] = hash.replace(/^#/, '').split('/')
  if (name === 'item' && param) return { name: 'item', code: decodeURIComponent(param) }
  if (name === 'session' && param) return { name: 'session', id: decodeURIComponent(param) }
  if (name === 'schedule' || name === 'library' || name === 'settings') return { name }
  return { name: 'today' }
}

function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash))
  useEffect(() => {
    const onChange = () => {
      setRoute(parseRoute(window.location.hash))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

const TABS = [
  { name: 'today', label: 'Today' },
  { name: 'schedule', label: 'Schedule' },
  { name: 'library', label: 'Library' },
  { name: 'settings', label: 'Settings' },
] as const

const TITLES: Record<Route['name'], string> = {
  today: 'Today',
  schedule: 'Schedule',
  library: 'Library',
  settings: 'Settings',
  item: 'Library',
  session: 'Session',
}

export default function App() {
  const route = useRoute()
  const active = route.name === 'item' ? 'library' : route.name === 'session' ? 'schedule' : route.name
  const nested = route.name === 'item' || route.name === 'session'

  return (
    <div className="app">
      <header className="top-bar">
        {nested ? (
          <button type="button" className="back" onClick={() => window.history.back()} aria-label="Back">
            ‹ Back
          </button>
        ) : (
          <span className="brand">
            <PixelMark />
            <span>
              <span className="brand-name">Interview path</span>
              <span className="brand-sub">Stay interview-ready</span>
            </span>
          </span>
        )}
        <span className="top-title">{nested ? TITLES[route.name] : ''}</span>
      </header>
      <main>
        {route.name === 'today' && <TodayView />}
        {route.name === 'schedule' && <ScheduleView />}
        {route.name === 'library' && <LibraryView />}
        {route.name === 'settings' && <SettingsView />}
        {route.name === 'item' && <ItemView code={route.code} />}
        {route.name === 'session' && <SessionView id={route.id} />}
      </main>
      <nav className="tab-bar">
        {TABS.map((tab) => (
          <a key={tab.name} href={`#/${tab.name}`} className={active === tab.name ? 'active' : ''}>
            {tab.label}
          </a>
        ))}
      </nav>
    </div>
  )
}
