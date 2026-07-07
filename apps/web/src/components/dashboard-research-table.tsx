import * as React from 'react'
import { Link } from 'react-router-dom'
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type VisibilityState,
} from '@tanstack/react-table'
import { toast } from 'sonner'
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  Columns3Icon,
  EllipsisVerticalIcon,
  PlusIcon,
} from 'lucide-react'

import { saveVerdict } from '@/api/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  type DashboardTab,
  type ResearchTableRow,
  tabCounts,
  verdictLabel,
} from '@/lib/dashboard-metrics'
import { signalVariant } from '@/lib/signals'

const TAB_LABELS: Record<DashboardTab, string> = {
  active: '进行中',
  recent: '最近结论',
  watchlist: '自选待办',
  ignored: '已忽略',
}

const COLUMN_LABELS: Record<string, string> = {
  label: '标的',
  preset: '分析预设',
  status: '状态',
  signal: '信号',
  verdict: '我的裁决',
}

const VERDICT_OPTIONS = [
  { value: 'adopt', label: '采纳' },
  { value: 'doubt', label: '存疑' },
  { value: 'ignore', label: '忽略' },
] as const

type DashboardResearchTableProps = {
  rows: ResearchTableRow[]
  tab: DashboardTab
  onTabChange: (tab: DashboardTab) => void
  dateFilter: string | null
  onDateFilterClear: () => void
  onVerdictSaved?: () => void
}

function VerdictSelect({
  row,
  onSaved,
}: {
  row: ResearchTableRow
  onSaved?: () => void
}) {
  const [saving, setSaving] = React.useState(false)

  if (!row.canVerdict || !row.jobId) {
    return <span className="text-muted-foreground">—</span>
  }

  return (
    <Select
      value={row.verdict ?? ''}
      onValueChange={async (value) => {
        if (!value || !row.jobId) return
        setSaving(true)
        try {
          await saveVerdict(row.jobId, value, '')
          toast.success('裁决已保存')
          onSaved?.()
        } catch (err) {
          toast.error(err instanceof Error ? err.message : '保存失败')
        } finally {
          setSaving(false)
        }
      }}
      disabled={saving}
    >
      <SelectTrigger className="h-8 w-28" size="sm" aria-label="选择裁决">
        <SelectValue placeholder="未裁决">
          {row.verdict ? verdictLabel(row.verdict) : '未裁决'}
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="end">
        <SelectGroup>
          {VERDICT_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function ResearchTableView({
  data,
  onVerdictSaved,
}: {
  data: ResearchTableRow[]
  onVerdictSaved?: () => void
}) {
  const [rowSelection, setRowSelection] = React.useState({})
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})

  const columns = React.useMemo<ColumnDef<ResearchTableRow>[]>(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllPageRowsSelected()}
            indeterminate={
              table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected()
            }
            onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
            aria-label="全选"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(v) => row.toggleSelected(!!v)}
            aria-label="选择行"
          />
        ),
        enableSorting: false,
        enableHiding: false,
      },
      {
        accessorKey: 'label',
        header: '标的',
        cell: ({ row }) => (
          <Button
            variant="link"
            className="h-auto p-0 font-mono font-bold"
            render={<Link to={row.original.href} />}
          >
            {row.original.label}
          </Button>
        ),
        enableHiding: false,
      },
      {
        accessorKey: 'preset',
        header: '分析预设',
        cell: ({ row }) => (
          <Badge variant="outline" className="text-muted-foreground">
            {row.original.preset}
          </Badge>
        ),
      },
      {
        accessorKey: 'status',
        header: '状态',
        cell: ({ row }) => <span>{row.original.status}</span>,
      },
      {
        accessorKey: 'signal',
        header: '信号',
        cell: ({ row }) =>
          row.original.signal ? (
            <Badge variant={signalVariant(row.original.signal)}>{row.original.signal}</Badge>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        accessorKey: 'verdict',
        header: '我的裁决',
        cell: ({ row }) => <VerdictSelect row={row.original} onSaved={onVerdictSaved} />,
      },
      {
        id: 'actions',
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" className="size-8 text-muted-foreground" size="icon" />
              }
            >
              <EllipsisVerticalIcon />
              <span className="sr-only">操作菜单</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-36">
              <DropdownMenuItem render={<Link to={row.original.href} />}>
                {row.original.tab === 'active' ? '查看进度' : '查看报告'}
              </DropdownMenuItem>
              <DropdownMenuItem
                render={
                  <Link
                    to={`/analyze?ticker=${encodeURIComponent(row.original.ticker)}`}
                  />
                }
              >
                再分析
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [onVerdictSaved],
  )

  const table = useReactTable({
    data,
    columns,
    state: { rowSelection, columnVisibility },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getRowId: (row) => row.id,
  })

  return (
    <>
      <div className="flex justify-end pb-2">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
            <Columns3Icon data-icon="inline-start" />
            自定义列
            <ChevronDownIcon data-icon="inline-end" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36">
            {table
              .getAllColumns()
              .filter((col) => typeof col.accessorFn !== 'undefined' && col.getCanHide())
              .map((col) => (
                <DropdownMenuCheckboxItem
                  key={col.id}
                  checked={col.getIsVisible()}
                  onCheckedChange={(v) => col.toggleVisibility(!!v)}
                >
                  {COLUMN_LABELS[col.id] ?? col.id}
                </DropdownMenuCheckboxItem>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-muted">
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id}>
                {hg.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} data-state={row.getIsSelected() && 'selected'}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                  暂无数据
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between px-2">
        <p className="hidden flex-1 text-sm text-muted-foreground lg:block">
          已选 {table.getFilteredSelectedRowModel().rows.length} /{' '}
          {table.getFilteredRowModel().rows.length} 行
        </p>
        <div className="flex w-full items-center gap-6 lg:w-fit">
          <div className="hidden items-center gap-2 lg:flex">
            <Label htmlFor="rows-per-page" className="text-sm font-medium">
              每页行数
            </Label>
            <Select
              value={`${table.getState().pagination.pageSize}`}
              onValueChange={(v) => table.setPageSize(Number(v))}
              items={[10, 20, 30].map((n) => ({ label: `${n}`, value: `${n}` }))}
            >
              <SelectTrigger size="sm" className="w-20" id="rows-per-page">
                <SelectValue />
              </SelectTrigger>
              <SelectContent side="top">
                <SelectGroup>
                  {[10, 20, 30].map((n) => (
                    <SelectItem key={n} value={`${n}`}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          <p className="text-sm font-medium">
            第 {table.getState().pagination.pageIndex + 1} / {Math.max(table.getPageCount(), 1)} 页
          </p>
          <div className="ml-auto flex items-center gap-2 lg:ml-0">
            <Button
              variant="outline"
              size="icon"
              className="hidden size-8 lg:flex"
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronsLeftIcon />
              <span className="sr-only">首页</span>
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronLeftIcon />
              <span className="sr-only">上一页</span>
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <ChevronRightIcon />
              <span className="sr-only">下一页</span>
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="hidden size-8 lg:flex"
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
            >
              <ChevronsRightIcon />
              <span className="sr-only">末页</span>
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}

export function DashboardResearchTable({
  rows,
  tab,
  onTabChange,
  dateFilter,
  onDateFilterClear,
  onVerdictSaved,
}: DashboardResearchTableProps) {
  const counts = React.useMemo(() => tabCounts(rows), [rows])

  return (
    <Tabs
      value={tab}
      onValueChange={(v) => onTabChange(v as DashboardTab)}
      className="w-full flex-col justify-start gap-4"
    >
      <div className="flex flex-col gap-3 px-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={tab}
            onValueChange={(v) => v && onTabChange(v as DashboardTab)}
            items={(Object.keys(TAB_LABELS) as DashboardTab[]).map((key) => ({
              label: `${TAB_LABELS[key]} (${counts[key]})`,
              value: key,
            }))}
          >
            <SelectTrigger className="w-44 @4xl/main:hidden" size="sm" aria-label="切换视图">
              <SelectValue placeholder="选择视图">
                {TAB_LABELS[tab]} ({counts[tab]})
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(TAB_LABELS) as DashboardTab[]).map((key) => (
                <SelectItem key={key} value={key}>
                  {TAB_LABELS[key]} ({counts[key]})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <TabsList className="hidden @4xl/main:flex">
            {(Object.keys(TAB_LABELS) as DashboardTab[]).map((key) => (
              <TabsTrigger key={key} value={key}>
                {TAB_LABELS[key]}
                <Badge variant="secondary" className="ml-1">
                  {counts[key]}
                </Badge>
              </TabsTrigger>
            ))}
          </TabsList>
          {dateFilter && (
            <Button variant="outline" size="sm" onClick={onDateFilterClear}>
              日期筛选：{dateFilter} ×
            </Button>
          )}
        </div>
        <Button variant="outline" size="sm" render={<Link to="/analyze" />}>
          <PlusIcon />
          <span className="hidden lg:inline">发起分析</span>
        </Button>
      </div>

      {(Object.keys(TAB_LABELS) as DashboardTab[]).map((key) => (
        <TabsContent key={key} value={key} className="flex flex-col gap-4 px-4 lg:px-6">
          <ResearchTableView
            data={rows.filter(
              (r) => r.tab === key && (!dateFilter || r.sortDate === dateFilter),
            )}
            onVerdictSaved={onVerdictSaved}
          />
        </TabsContent>
      ))}
    </Tabs>
  )
}
