import { Link } from 'react-router-dom'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { DashboardJobRow } from '@/lib/dashboard-metrics'
import { signalVariant } from '@/lib/signals'

type DashboardJobsTableProps = {
  rows: DashboardJobRow[]
}

function verdictLabel(v: string | null): string {
  if (v === 'adopt') return '已采纳'
  if (v === 'doubt') return '存疑'
  if (v === 'ignore') return '已忽略'
  return '—'
}

function jobHref(row: DashboardJobRow): string {
  return row.kind === 'active' ? `/run/${row.id}` : `/report/${row.id}`
}

export function DashboardJobsTable({ rows }: DashboardJobsTableProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold">任务一览</h2>
          <p className="text-sm text-muted-foreground">进行中与最近结论</p>
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead>标的</TableHead>
              <TableHead>交易日</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>信号</TableHead>
              <TableHead>裁决</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  暂无任务记录
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-mono font-medium">{row.ticker}</TableCell>
                  <TableCell className="text-muted-foreground">{row.tradeDate}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{row.status}</Badge>
                  </TableCell>
                  <TableCell>
                    {row.signal ? (
                      <Badge variant={signalVariant(row.signal)}>{row.signal}</Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {verdictLabel(row.verdict)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="link"
                      size="sm"
                      render={<Link to={jobHref(row)} />}
                    >
                      {row.kind === 'active' ? '查看进度' : '查看报告'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
