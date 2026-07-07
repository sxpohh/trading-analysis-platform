import { Link, useLocation } from 'react-router-dom'
import { isNavActive, NAV_ITEMS } from '@/config/nav'
import { cn } from '@/lib/utils'

export function MobileNav() {
  const location = useLocation()

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#282828] bg-black px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 md:hidden"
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
            <span className="truncate">{item.mobileLabel}</span>
          </Link>
        )
      })}
    </nav>
  )
}
