import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'

type Props = {
  title: string
  description: string
  phase: number
}

export function ResearchPlaceholderPage({ title, description, phase }: Props) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border/60 bg-card/40 p-8 text-center">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Phase {phase} 开发中
      </p>
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="max-w-md text-sm text-muted-foreground">{description}</p>
      <Button variant="outline" render={<Link to="/research/agent" />}>
        先去 Agent 对话
      </Button>
    </div>
  )
}
