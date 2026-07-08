import type { NewsItem, ParsedToolOutput, TableData } from '@/lib/tool-output-parser'
import { SafeMarkdown } from '@/components/SafeMarkdown'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

type ToolOutputViewProps = {
  parsed: ParsedToolOutput
  className?: string
}

function NewsList({ items }: { items: NewsItem[] }) {
  return (
    <ul className="mt-2 flex flex-col gap-2" role="list">
      {items.map((item, i) => (
        <li
          key={`${item.title}-${i}`}
          className="rounded-md border border-border/40 bg-background/50 px-3 py-2"
        >
          <p className="text-sm font-medium leading-snug [overflow-wrap:anywhere]">{item.title}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            {item.source && item.url ? (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline-offset-2 hover:underline [overflow-wrap:anywhere]"
              >
                {item.source}
              </a>
            ) : item.source ? (
              <span>{item.source}</span>
            ) : null}
            {item.date && <span className="tabular-nums">{item.date}</span>}
          </div>
        </li>
      ))}
    </ul>
  )
}

function DataTable({ table }: { table: TableData }) {
  return (
    <div className="mt-2 min-w-0 max-w-full">
      {table.title && (
        <p className="mb-2 text-xs font-medium text-muted-foreground">{table.title}</p>
      )}
      <Table className="table-fixed w-full text-xs">
        <TableHeader>
          <TableRow>
            {table.columns.map((col) => (
              <TableHead key={col} className="break-words px-2 py-1.5">
                {col}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.rows.map((row, ri) => (
            <TableRow key={ri}>
              {row.map((cell, ci) => (
                <TableCell key={ci} className="break-words px-2 py-1.5 [overflow-wrap:anywhere]">
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export function ToolOutputView({ parsed, className }: ToolOutputViewProps) {
  if (parsed.kind === 'news') {
    return (
      <div className={cn('min-w-0 max-w-full', className)}>
        <NewsList items={parsed.items} />
      </div>
    )
  }

  if (parsed.kind === 'table') {
    return (
      <div className={cn('min-w-0 max-w-full', className)}>
        <DataTable table={parsed.table} />
      </div>
    )
  }

  return (
    <div
      className={cn(
        'report-prose mt-1 min-w-0 max-w-full text-sm break-words [overflow-wrap:anywhere]',
        className,
      )}
    >
      <SafeMarkdown content={parsed.content} />
    </div>
  )
}
