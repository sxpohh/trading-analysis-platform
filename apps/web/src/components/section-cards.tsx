import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { DashboardMetrics } from '@/lib/dashboard-metrics'
import { ActivityIcon, CheckCircle2Icon, ListIcon, UsersIcon } from 'lucide-react'

type SectionCardsProps = {
  metrics: DashboardMetrics
}

export function SectionCards({ metrics }: SectionCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs @xl/main:grid-cols-2 @5xl/main:grid-cols-4 lg:px-6 dark:*:data-[slot=card]:bg-card">
      <Card className="@container/card">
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
          <div className="text-muted-foreground">当前活跃分析任务</div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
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
            {metrics.adoptCount} 条已采纳结论
          </div>
          <div className="text-muted-foreground">近期完成的分析报告</div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription>自选标的</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {metrics.watchlistCount}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <ListIcon />
              跟踪中
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">自选列表快照</div>
          <div className="text-muted-foreground">快速再分析与查看报告</div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription>完成率</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {metrics.completionRate}%
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <UsersIcon />
              近期
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            近期任务完成比例
          </div>
          <div className="text-muted-foreground">基于最近结论任务统计</div>
        </CardFooter>
      </Card>
    </div>
  )
}
