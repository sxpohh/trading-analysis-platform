import { Link, useLocation } from 'react-router-dom'
import { isNavActive, NAV_ITEMS } from '@/config/nav'
import { cn } from '@/lib/utils'

export function MobileNav() {
  const location = useLocation()

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around bg-background px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_rgba(0,0,0,0.5)] sp-tablet-lg:hidden"
      aria-label="主导航"
    >
      {NAV_ITEMS.map((item) => {
        const active = isNavActive(location.pathname, item.to)
        return (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              'flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1 text-[0.625rem] transition-colors',
              item.cta
                ? 'text-primary-foreground'
                : active
                  ? 'font-bold text-white'
                  : 'font-normal text-muted-foreground hover:text-white',
            )}
          >
            <span
              className={cn(
                'flex size-8 items-center justify-center rounded-full',
                item.cta && 'bg-primary text-primary-foreground',
                !item.cta && active && 'bg-secondary',
              )}
            >
              <item.icon className="size-4" />
            </span>
            <span className="truncate">{item.mobileLabel}</span>
          </Link>
        )
      })}
    </nav>
  )
}
