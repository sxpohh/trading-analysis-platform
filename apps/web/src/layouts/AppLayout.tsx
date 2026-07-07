import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { OnboardingGuide } from '../components/OnboardingGuide'
import { checkApiHealth, fetchQueue } from '../api/client'
import { useRouteTransition } from '../hooks/useGsapReveal'

const AmbientScene = lazy(() =>
  import('../components/AmbientScene').then((m) => ({ default: m.AmbientScene })),
)

const NAV = [
  { to: '/', label: '工作台' },
  { to: '/analyze', label: '分析' },
  { to: '/watchlist', label: '自选' },
  { to: '/queue', label: '队列' },
  { to: '/backtests', label: '回测' },
  { to: '/history', label: '历史' },
] as const

export function AppLayout() {
  const [apiReady, setApiReady] = useState<boolean | null>(null)
  const [queueActive, setQueueActive] = useState(0)
  const location = useLocation()
  const mainRef = useRouteTransition(location.pathname)

  useEffect(() => {
    checkApiHealth().then(setApiReady)
  }, [])

  useEffect(() => {
    const poll = () =>
      fetchQueue()
        .then((res) => setQueueActive(res.stats.total_active))
        .catch(() => setQueueActive(0))
    poll()
    const timer = setInterval(poll, 8000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="app">
      <Suspense fallback={null}>
        <AmbientScene />
      </Suspense>
      <div className="app-shell">
        <nav className="topbar" aria-label="主导航">
          <div className="topbar-brand">
            <Link to="/" className="logo-link">
              <span className="logo">TradingAgents</span>
              <span className="logo-sub">Research Desk</span>
            </Link>
          </div>

          <div className="topbar-nav">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`nav-link${
                  item.to === '/'
                    ? location.pathname === '/'
                      ? ' active'
                      : ''
                    : location.pathname.startsWith(item.to)
                      ? ' active'
                      : ''
                }`}
              >
                {item.label}
                {item.to === '/queue' && queueActive > 0 && (
                  <span className="nav-badge">{queueActive}</span>
                )}
              </Link>
            ))}
          </div>

          <div className="api-status">
            {apiReady === false && <span className="api-warning">API Offline</span>}
            {apiReady === true && <span className="api-ok">Live</span>}
          </div>
        </nav>

        <main className="main" ref={mainRef}>
          <Outlet />
        </main>

        <OnboardingGuide />

        <footer className="footer">
          <span>A-share · HK · US · AKShare</span>
          <span>v0 · Research only</span>
        </footer>
      </div>
    </div>
  )
}
