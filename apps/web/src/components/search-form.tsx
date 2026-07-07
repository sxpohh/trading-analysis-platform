import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Label } from '@/components/ui/label'
import { SidebarGroup, SidebarGroupContent, SidebarInput } from '@/components/ui/sidebar'
import { SearchIcon } from 'lucide-react'

export function SearchForm({ ...props }: React.ComponentProps<'form'>) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const ticker = query.trim().toUpperCase()
    if (ticker) {
      navigate(`/analyze?ticker=${encodeURIComponent(ticker)}`)
    } else {
      navigate('/analyze')
    }
  }

  return (
    <form onSubmit={handleSubmit} {...props}>
      <SidebarGroup className="py-0">
        <SidebarGroupContent className="relative">
          <Label htmlFor="sidebar-search" className="sr-only">
            搜索股票代码
          </Label>
          <SidebarInput
            id="sidebar-search"
            placeholder="搜索代码，回车发起分析…"
            className="pl-8"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 text-muted-foreground select-none" />
        </SidebarGroupContent>
      </SidebarGroup>
    </form>
  )
}
