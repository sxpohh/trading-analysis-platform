import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { DashboardCardFilter, DashboardMetrics } from '@/lib/dashboard-metrics'
import { cn } from '@/lib/utils'
import { ActivityIcon, CheckCircle2Icon, ListIcon, TrendingUpIcon } from 'lucide-react'

type SectionCardsProps = {
  metrics: DashboardMetrics
  activeCard?: DashboardCardFilter | null
  onCardClick?: (card: DashboardCardFilter) => void
}

export function SectionCards({ metrics, activeCard, onCardClick }: SectionCardsProps) {
  const cardClass = (id: DashboardCardFilter) =>
    cn(
      '@container/card cursor-pointer transition-colors hover:bg-popover',
      activeCard === id && 'ring-1 ring-primary',
    )

  return (
    <div className="grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs @xl/main:grid-cols-2 @5xl/main:grid-cols-4 lg:px-6 dark:*:data-[slot=card]:bg-card">
      <Card
        className={cardClass('active')}
        onClick={() => onCardClick?.('active')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onCardClick?.('active')}
      >
        <CardHeader>
          <CardDescription>进行中任务</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {metrics.activeCount}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <ActivityIcon />
              {metrics.runningCount} 运行
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            队列 {metrics.queuedCount} · 运行 {metrics.runningCount}
          </div>
          <div className="text-muted-foreground">点击查看进行中列表</div>
        </CardFooter>
      </Card>

      <Card
        className={cardClass('recent')}
        onClick={() => onCardClick?.('recent')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onCardClick?.('recent')}
      >
        <CardHeader>
          <CardDescription>最近结论</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {metrics.recentCount}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <CheckCircle2Icon />
              {metrics.adoptCount} 采纳
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            本周 Buy 信号 {metrics.buySignalWeekCount} 条
          </div>
          <div className="text-muted-foreground">点击查看最近结论</div>
        </CardFooter>
      </Card>

      <Card
        className={cardClass('watchlist')}
        onClick={() => onCardClick?.('watchlist')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onCardClick?.('watchlist')}
      >
        <CardHeader>
          <CardDescription>自选标的</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {metrics.watchlistCount}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <ListIcon />
              {metrics.staleWatchlistCount} 待更新
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {metrics.staleWatchlistCount} 只超过 7 天未分析
          </div>
          <div className="text-muted-foreground">点击查看自选待办</div>
        </CardFooter>
      </Card>

      <Card
        className={cardClass('completion')}
        onClick={() => onCardClick?.('completion')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onCardClick?.('completion')}
      >
        <CardHeader>
          <CardDescription>完成率</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {metrics.completionRate}%
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <TrendingUpIcon />
              近期
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {metrics.adoptCount} 条结论已采纳
          </div>
          <div className="text-muted-foreground">点击查看任务完成详情</div>
        </CardFooter>
      </Card>
    </div>
  )
}
