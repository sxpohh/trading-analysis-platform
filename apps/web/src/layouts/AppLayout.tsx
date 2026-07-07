import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { OnboardingGuide } from '../components/OnboardingGuide'
import { checkApiHealth, fetchQueue } from '../api/client'
import { useRouteTransition } from '../hooks/useGsapReveal'

const AmbientScene = lazy(() =>
  import('../components/AmbientScene').then((m) => ({ default: m.AmbientScene })),
)

type NavItem = {
  to: string
  label: string
  icon: 'desk' | 'spark' | 'star' | 'queue' | 'chart' | 'history'
  cta?: boolean
}

const NAV: NavItem[] = [
  { to: '/', label: '工作台', icon: 'desk' },
  { to: '/analyze', label: '发起分析', icon: 'spark', cta: true },
  { to: '/watchlist', label: '自选股', icon: 'star' },
  { to: '/queue', label: '任务队列', icon: 'queue' },
  { to: '/backtests', label: '回测', icon: 'chart' },
  { to: '/history', label: '历史', icon: 'history' },
]

const PAGE_TITLES: Record<string, string> = {
  '/': '投研工作台',
  '/analyze': '发起分析',
  '/watchlist': '自选股',
  '/queue': '任务队列',
  '/backtests': '回测',
  '/history': '历史记录',
}

function NavIcon({ name }: { name: NavItem['icon'] }) {
  switch (name) {
    case 'spark':
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M10 2l1.4 5.2L17 9l-5.6 1.8L10 16l-1.4-5.2L3 9l5.6-1.8L10 2z" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      )
    case 'star':
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M10 3.5l1.8 3.7 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4L4.2 7.8l4-.6L10 3.5z" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      )
    case 'queue':
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M4 5h12M4 10h12M4 15h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'chart':
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M4 15V9M8 15V5M12 15v-4M16 15V7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'history':
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M10 4.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11z" stroke="currentColor" strokeWidth="1.4" />
          <path d="M10 7v3.2l2.2 1.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M4 7.5 10 4l6 3.5V15a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7.5z" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      )
  }
}

function CollapseIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">
      {collapsed ? (
        <path
          d="M7 5l5 5-5 5M3 5v10"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M13 5l-5 5 5 5M17 5v10"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  )
}

function isActive(pathname: string, to: string): boolean {
  if (to === '/') return pathname === '/'
  return pathname === to || pathname.startsWith(`${to}/`)
}

function containerClass(pathname: string): string {
  if (pathname.startsWith('/report/') || pathname.startsWith('/run/')) return 'container--read'
  if (pathname.includes('compare') || pathname.startsWith('/backtests')) return 'container--wide'
  return 'container--app'
}

function pageTitle(pathname: string): string {
  if (pathname.startsWith('/report/')) return '研究报告'
  if (pathname.startsWith('/run/')) return '分析进行中'
  return PAGE_TITLES[pathname] ?? 'TradingAgents'
}

export function AppLayout() {
  const [apiReady, setApiReady] = useState<boolean | null>(null)
  const [queueActive, setQueueActive] = useState(0)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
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

  useEffect(() => {
    setDrawerOpen(false)
  }, [location.pathname])

  const shellClass = useMemo(() => {
    const parts = ['app-shell']
    if (collapsed) parts.push('app-shell--collapsed')
    if (drawerOpen) parts.push('app-shell--drawer-open')
    return parts.join(' ')
  }, [collapsed, drawerOpen])

  return (
    <div className="app">
      <Suspense fallback={null}>
        <AmbientScene />
      </Suspense>
      <div className={shellClass}>
        {drawerOpen && (
          <button
            type="button"
            className="sidebar-overlay"
            aria-label="关闭导航"
            onClick={() => setDrawerOpen(false)}
          />
        )}

        <aside className="sidebar" aria-label="主导航">
          <div className="sidebar-head">
            <Link to="/" className="sidebar-brand">
              <strong>TradingAgents</strong>
              <span>Research Desk</span>
            </Link>
            <button
              type="button"
              className="sidebar-collapse-btn"
              aria-label={collapsed ? '展开侧栏' : '收起侧栏'}
              aria-expanded={!collapsed}
              onClick={() => setCollapsed((v) => !v)}
            >
              <CollapseIcon collapsed={collapsed} />
            </button>
          </div>

          <nav className="sidebar-nav">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`sidebar-link${item.cta ? ' sidebar-link--cta' : ''}${
                  isActive(location.pathname, item.to) ? ' active' : ''
                }`}
                title={collapsed ? item.label : undefined}
              >
                <span className="sidebar-icon">
                  <NavIcon name={item.icon} />
                </span>
                <span className="sidebar-label">{item.label}</span>
                {item.to === '/queue' && queueActive > 0 && (
                  <span className="sidebar-badge">{queueActive}</span>
                )}
              </Link>
            ))}
          </nav>

          <div className="sidebar-footer">
            <div
              className={`sidebar-status${apiReady === true ? ' is-live' : ''}${
                apiReady === false ? ' is-offline' : ''
              }`}
              title={apiReady === false ? 'API 离线' : apiReady === true ? '服务在线' : '连接中'}
            >
              {apiReady === false ? 'API 离线' : apiReady === true ? '服务在线' : '连接中'}
            </div>
            <p className="sidebar-disclaimer">仅供研究，不构成投资建议</p>
          </div>
        </aside>

        <div className="shell-body">
          <header className="content-header">
            <button
              type="button"
              className="icon-btn sidebar-mobile-toggle"
              aria-label="打开导航"
              onClick={() => setDrawerOpen(true)}
            >
              <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
                <path d="M4 6h12M4 10h12M4 14h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
            <span className="content-header-title">{pageTitle(location.pathname)}</span>
            <span className="content-header-spacer" />
          </header>

          <main className={`main ${containerClass(location.pathname)}`} ref={mainRef}>
            <Outlet />
          </main>
        </div>
      </div>

      <OnboardingGuide />
    </div>
  )
}
