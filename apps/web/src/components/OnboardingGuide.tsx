import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { hasSeenOnboarding, markOnboardingSeen } from '@/utils/onboarding'

const STEPS = [
  {
    title: '发起分析',
    body: '在「发起分析」页输入股票代码、选择日期与分析深度，一键启动多智能体研究。',
  },
  {
    title: '观看剧场',
    body: '实时查看各分析师进度与 ETA；可先关闭页面，从队列或历史继续跟进。',
  },
  {
    title: '阅读决策',
    body: '简版快速把握信号与证据；详版钻取章节，并记录你的采纳 / 存疑 / 忽略。',
  },
] as const

export function OnboardingGuide() {
  const [open, setOpen] = useState(() => !hasSeenOnboarding())
  const [step, setStep] = useState(0)

  const close = () => {
    markOnboardingSeen()
    setOpen(false)
  }

  const isLast = step === STEPS.length - 1
  const current = STEPS[step]

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close()
      }}
    >
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <DialogHeader>
          <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
            新手上路 · {step + 1} / {STEPS.length}
          </p>
          <DialogTitle>{current.title}</DialogTitle>
          <DialogDescription>{current.body}</DialogDescription>
        </DialogHeader>

        <div className="flex justify-center gap-2 py-2" role="tablist" aria-label="引导步骤">
          {STEPS.map((s, i) => (
            <span
              key={i}
              role="tab"
              aria-current={i === step ? 'step' : undefined}
              aria-label={`${s.title}，第 ${i + 1} 步`}
              className={cn(
                'size-2 rounded-full bg-muted transition-colors',
                i === step && 'bg-white',
              )}
            />
          ))}
        </div>

        <DialogFooter className="border-0 bg-transparent p-0 sm:justify-between">
          <Button variant="ghost" onClick={close}>
            跳过
          </Button>
          {isLast ? (
            <Button render={<Link to="/" onClick={close} />}>开始使用</Button>
          ) : (
            <Button onClick={() => setStep((s) => s + 1)}>下一步</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
