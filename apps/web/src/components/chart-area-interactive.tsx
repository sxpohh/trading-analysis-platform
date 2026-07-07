import * as React from 'react'
import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts'

import { useIsMobile } from '@/hooks/use-mobile'
import type { JobActivityPoint } from '@/lib/dashboard-metrics'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  ToggleGroup,
  ToggleGroupItem,
} from '@/components/ui/toggle-group'

const chartConfig = {
  activity: {
    label: '分析活动',
  },
  completed: {
    label: '已完成',
    color: 'var(--primary)',
  },
  adopted: {
    label: '已采纳',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig

type ChartAreaInteractiveProps = {
  data: JobActivityPoint[]
}

function filterByRange(data: JobActivityPoint[], timeRange: string): JobActivityPoint[] {
  if (data.length === 0) return []
  const latest = new Date(data[data.length - 1].date)
  let daysToSubtract = 90
  if (timeRange === '30d') daysToSubtract = 30
  if (timeRange === '7d') daysToSubtract = 7
  const startDate = new Date(latest)
  startDate.setDate(startDate.getDate() - daysToSubtract)
  return data.filter((item) => new Date(item.date) >= startDate)
}

export function ChartAreaInteractive({ data }: ChartAreaInteractiveProps) {
  const isMobile = useIsMobile()
  const [timeRange, setTimeRange] = React.useState('90d')

  React.useEffect(() => {
    if (isMobile) setTimeRange('7d')
  }, [isMobile])

  const filteredData = React.useMemo(
    () => filterByRange(data, timeRange),
    [data, timeRange],
  )

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>分析活动</CardTitle>
        <CardDescription>
          <span className="hidden @[540px]/card:block">近期完成与采纳趋势</span>
          <span className="@[540px]/card:hidden">完成 / 采纳</span>
        </CardDescription>
        <CardAction>
          <ToggleGroup
            multiple={false}
            value={timeRange ? [timeRange] : []}
            onValueChange={(value) => {
              setTimeRange(value[0] ?? '90d')
            }}
            variant="outline"
            className="hidden *:data-[slot=toggle-group-item]:px-4! @[767px]/card:flex"
          >
            <ToggleGroupItem value="90d">近 3 月</ToggleGroupItem>
            <ToggleGroupItem value="30d">近 30 天</ToggleGroupItem>
            <ToggleGroupItem value="7d">近 7 天</ToggleGroupItem>
          </ToggleGroup>
          <Select
            value={timeRange}
            onValueChange={(value) => {
              if (value !== null) setTimeRange(value)
            }}
          >
            <SelectTrigger
              className="flex w-32 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate @[767px]/card:hidden"
              size="sm"
              aria-label="选择时间范围"
            >
              <SelectValue placeholder="近 3 月" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="90d" className="rounded-lg">
                近 3 月
              </SelectItem>
              <SelectItem value="30d" className="rounded-lg">
                近 30 天
              </SelectItem>
              <SelectItem value="7d" className="rounded-lg">
                近 7 天
              </SelectItem>
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        {filteredData.length === 0 ? (
          <div className="flex aspect-auto h-[250px] items-center justify-center text-sm text-muted-foreground">
            暂无近期分析数据
          </div>
        ) : (
          <ChartContainer config={chartConfig} className="aspect-auto h-[250px] w-full">
            <AreaChart data={filteredData}>
              <defs>
                <linearGradient id="fillCompleted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-completed)" stopOpacity={1.0} />
                  <stop offset="95%" stopColor="var(--color-completed)" stopOpacity={0.1} />
                </linearGradient>
                <linearGradient id="fillAdopted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-adopted)" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="var(--color-adopted)" stopOpacity={0.1} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={32}
                tickFormatter={(value) => {
                  const date = new Date(value)
                  return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
                }}
              />
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    labelFormatter={(value) =>
                      new Date(value).toLocaleDateString('zh-CN', {
                        month: 'short',
                        day: 'numeric',
                      })
                    }
                    indicator="dot"
                  />
                }
              />
              <Area
                dataKey="adopted"
                type="natural"
                fill="url(#fillAdopted)"
                stroke="var(--color-adopted)"
                stackId="a"
              />
              <Area
                dataKey="completed"
                type="natural"
                fill="url(#fillCompleted)"
                stroke="var(--color-completed)"
                stackId="a"
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
