import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'

export function AuthSidebarFooter() {
  const { user, loading, logout } = useAuth()

  if (loading) {
    return (
      <p className="px-2 text-center text-xs text-muted-foreground">账号加载中…</p>
    )
  }

  if (!user) {
    return (
      <div className="flex flex-col gap-2 px-2">
        <Button size="sm" className="w-full" render={<Link to="/login" />}>
          登录
        </Button>
        <Button size="sm" variant="outline" className="w-full" render={<Link to="/register" />}>
          注册
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-2 px-2">
      <div className="rounded-lg border border-border/60 bg-secondary/30 px-3 py-2 text-xs">
        <p className="truncate font-medium">{user.display_name || user.email}</p>
        <p className="truncate text-muted-foreground">{user.email}</p>
      </div>
      <Button
        size="sm"
        variant="outline"
        className="w-full"
        onClick={() => {
          logout()
        }}
      >
        退出登录
      </Button>
    </div>
  )
}
