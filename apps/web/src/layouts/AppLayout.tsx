import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { checkApiHealth, fetchQueue } from '../api/client'
import { OnboardingGuide } from '../components/OnboardingGuide'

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
      <nav className="topbar" aria-label="主导航">
        <div className="topbar-brand">
          <Link to="/" className="logo-link">
            <span className="logo">TradingAgents</span>
            <span className="logo-sub">智能投研</span>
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

        {apiReady === false && <span className="api-warning">API 未连接 :8001</span>}
        {apiReady === true && <span className="api-ok">API 已连接</span>}
      </nav>

      <main className="main">
        <Outlet />
      </main>

      <OnboardingGuide />

      <footer className="footer">
        <span>A股 · 港股 · 美股 · AKShare</span>
        <span>API :8001</span>
      </footer>
    </div>
  )
}
