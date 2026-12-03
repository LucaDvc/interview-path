import { useEffect, useState } from 'react'
import { LibraryView, ItemView } from './views/LibraryView'
import { PixelMark } from './views/PixelMark'
import { PracticeView } from './views/PracticeView'
import { ReviewView } from './views/ReviewView'
import { RunView } from './views/RunView'
import { StoriesView, StoryView } from './views/StoriesView'
import { WeakView } from './views/WeakView'
import { ScheduleView } from './views/ScheduleView'
import { SessionView } from './views/SessionView'
import { SettingsView } from './views/SettingsView'
import { TodayView } from './views/TodayView'

type Route =
  | { name: 'today' | 'schedule' | 'practice' | 'library' | 'settings' | 'review' | 'stories' | 'weak' }
  | { name: 'item'; code: string }
  | { name: 'session' | 'run' | 'story'; id: string }

const SIMPLE = ['schedule', 'practice', 'library', 'settings', 'review', 'stories', 'weak'] as const

function parseRoute(hash: string): Route {
  const [, name, param] = hash.replace(/^#/, '').split('/')
  if (name === 'item' && param) return { name: 'item', code: decodeURIComponent(param) }
  if ((name === 'session' || name === 'run' || name === 'story') && param) return { name, id: decodeURIComponent(param) }
  const simple = SIMPLE.find((s) => s === name)
  if (simple) return { name: simple }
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
  { name: 'practice', label: 'Practice' },
  { name: 'library', label: 'Library' },
  { name: 'settings', label: 'Settings' },
] as const

const TITLES: Record<Route['name'], string> = {
  today: 'Today',
  schedule: 'Schedule',
  library: 'Library',
  settings: 'Settings',
  practice: 'Practice',
  item: 'Library',
  session: 'Session',
  run: 'Session',
  review: 'Flashcards',
  stories: 'Story bank',
  story: 'Story',
  weak: 'Weak spots',
}

const PARENT_TAB: Partial<Record<Route['name'], Route['name']>> = {
  item: 'library',
  session: 'schedule',
  run: 'schedule',
  review: 'practice',
  stories: 'practice',
  story: 'practice',
  weak: 'practice',
}

export default function App() {
  const route = useRoute()
  const active = PARENT_TAB[route.name] ?? route.name
  const nested = PARENT_TAB[route.name] !== undefined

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
        {route.name === 'run' && <RunView key={route.id} id={route.id} />}
        {route.name === 'practice' && <PracticeView />}
        {route.name === 'review' && <ReviewView />}
        {route.name === 'stories' && <StoriesView />}
        {route.name === 'story' && <StoryView key={route.id} id={route.id} />}
        {route.name === 'weak' && <WeakView />}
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
