import { Link, Outlet, useLocation } from 'react-router-dom'
import { Settings } from 'lucide-react'
import { isResearchNavActive, RESEARCH_NAV_ITEMS } from '@/config/research-nav'
import { cn } from '@/lib/utils'

export function ResearchLayout() {
  const location = useLocation()

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight">研究台</h1>
        <p className="text-sm text-muted-foreground">
          自然语言研究、联队分析、因子检验与回测复盘（原生 UI，不含实盘交易）
        </p>
      </div>

      <nav
        className="flex gap-1 overflow-x-auto border-b border-border/60 pb-px"
        aria-label="研究台导航"
      >
        {RESEARCH_NAV_ITEMS.map((item) => {
          const active = isResearchNavActive(location.pathname, item.to)
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium transition-colors',
                active
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              <item.icon className="size-4" />
              {item.label}
              {item.phase > 1 && (
                <span className="rounded bg-secondary px-1 text-[10px] text-muted-foreground">
                  P{item.phase}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      <div className="min-h-0 flex-1">
        <Outlet />
      </div>

      <div className="border-t border-border/60 pt-3">
        <Link
          to="/settings/research"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <Settings className="size-3.5" />
          研究引擎设置
        </Link>
      </div>
    </div>
  )
}
