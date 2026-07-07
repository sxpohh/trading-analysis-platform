import { Link, useLocation } from 'react-router-dom'
import { History, LayoutDashboard, ListOrdered, Sparkles, Star } from 'lucide-react'
import { cn } from '@/lib/utils'

const ITEMS: {
  to: string
  label: string
  icon: typeof LayoutDashboard
  cta?: boolean
}[] = [
  { to: '/', label: '工作台', icon: LayoutDashboard },
  { to: '/analyze', label: '分析', icon: Sparkles, cta: true },
  { to: '/watchlist', label: '自选', icon: Star },
  { to: '/queue', label: '队列', icon: ListOrdered },
  { to: '/history', label: '历史', icon: History },
] 

function isActive(pathname: string, to: string): boolean {
  if (to === '/') return pathname === '/'
  return pathname === to || pathname.startsWith(`${to}/`)
}

export function MobileNav() {
  const location = useLocation()

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#282828] bg-black px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 md:hidden"
      aria-label="主导航"
    >
      {ITEMS.map((item) => {
        const active = isActive(location.pathname, item.to)
        return (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              'flex min-w-0 flex-1 flex-col items-center gap-0.5 px-1 py-1 text-[0.625rem] transition-colors',
              item.cta
                ? 'text-black'
                : active
                  ? 'font-bold text-white'
                  : 'font-normal text-[#b3b3b3] hover:text-white',
            )}
          >
            <span
              className={cn(
                'flex size-8 items-center justify-center rounded-full',
                item.cta && 'bg-primary text-primary-foreground',
                !item.cta && active && 'bg-[#1f1f1f]',
              )}
            >
              <item.icon className="size-4" />
            </span>
            <span className="truncate">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
