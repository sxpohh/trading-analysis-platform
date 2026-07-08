import { useEffect, useMemo, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { AppSidebar } from '@/components/app-sidebar'
import { MobileNav } from '@/components/MobileNav'
import { OnboardingGuide } from '@/components/OnboardingGuide'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Separator } from '@/components/ui/separator'
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { getRunPageTitle } from '@/lib/run-page-meta'
import { cn } from '@/lib/utils'

const PAGE_TITLES: Record<string, string> = {
  '/': '投研工作台',
  '/analyze': '发起分析',
  '/research/agent': '研究台 · 对话',
  '/watchlist': '自选股',
  '/queue': '任务队列',
  '/backtests': '回测',
  '/history': '历史记录',
  '/settings/research': '研究引擎设置',
}

function pageTitle(pathname: string): string {
  if (pathname.startsWith('/report/')) return '研究报告'
  if (pathname.startsWith('/run/')) return getRunPageTitle()
  if (pathname.includes('/history/compare')) return '报告对比'
  if (pathname.startsWith('/research/')) {
    if (pathname.includes('/scheduled')) return '研究台 · 定时任务'
    if (pathname.includes('/swarm')) return '研究台 · 联队'
    if (pathname.includes('/alpha')) return '研究台 · 因子库'
    if (pathname.includes('/shadow')) return '研究台 · 交易复盘'
    if (pathname.startsWith('/research/runs')) return '研究台 · 运行记录'
    return '研究台'
  }
  return PAGE_TITLES[pathname] ?? 'TradingAgents'
}

function mainMaxWidth(pathname: string): string {
  if (pathname === '/') return 'max-w-none'
  if (pathname.startsWith('/report/')) return 'max-w-3xl'
  if (pathname.startsWith('/run/')) return 'max-w-5xl'
  if (pathname.startsWith('/research/')) return 'max-w-7xl'
  if (pathname.includes('compare') || pathname.startsWith('/backtests')) {
    return 'max-w-7xl'
  }
  return 'max-w-6xl'
}

export function AppLayout() {
  const location = useLocation()
  const [, bump] = useState(0)
  const title = useMemo(() => pageTitle(location.pathname), [location.pathname, bump])
  const maxWidth = useMemo(() => mainMaxWidth(location.pathname), [location.pathname])
  const isHome = location.pathname === '/'

  useEffect(() => {
    document.title = `${title} · TradingAgents`
  }, [title])

  useEffect(() => {
    if (!location.pathname.startsWith('/run/')) return
    const id = window.setInterval(() => bump((n) => n + 1), 1000)
    return () => window.clearInterval(id)
  }, [location.pathname])

  return (
    <TooltipProvider>
      <SidebarProvider defaultOpen>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-secondary focus:px-3 focus:py-2 focus:font-bold focus:text-foreground"
        >
          跳到主要内容
        </a>
        <AppSidebar />
        <SidebarInset className="bg-background">
          <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-2 bg-background px-4 shadow-[0_8px_24px_rgba(0,0,0,0.5)] xl:px-6">
            <SidebarTrigger className="-ml-1 text-muted-foreground hover:text-foreground" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink render={<Link to="/" />}>TradingAgents</BreadcrumbLink>
                </BreadcrumbItem>
                {!isHome && (
                  <>
                    <BreadcrumbSeparator className="hidden md:block" />
                    <BreadcrumbItem>
                      <BreadcrumbPage>{title}</BreadcrumbPage>
                    </BreadcrumbItem>
                  </>
                )}
                {isHome && (
                  <BreadcrumbItem className="md:hidden">
                    <BreadcrumbPage>{title}</BreadcrumbPage>
                  </BreadcrumbItem>
                )}
              </BreadcrumbList>
            </Breadcrumb>
          </header>

          <main
            id="main-content"
            className={cn(
              'mx-auto flex w-full flex-1 flex-col',
              isHome ? 'gap-0 p-0 pb-20 xl:pb-10' : 'gap-4 p-4 pb-20 xl:px-6 xl:pb-10',
              maxWidth,
            )}
          >
            <Outlet />
          </main>
        </SidebarInset>

        <MobileNav />
        <OnboardingGuide />
      </SidebarProvider>
    </TooltipProvider>
  )
}
