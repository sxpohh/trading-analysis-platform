import { useState } from 'react'
import { Link } from 'react-router-dom'
import { hasSeenOnboarding, markOnboardingSeen } from '../utils/onboarding'

const STEPS = [
  {
    title: '发起分析',
    body: '在工作台输入股票代码、选择日期与分析深度，一键启动多智能体研究。',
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

  if (!open) return null

  const close = () => {
    markOnboardingSeen()
    setOpen(false)
  }

  const isLast = step === STEPS.length - 1
  const current = STEPS[step]

  return (
    <div className="onboarding-backdrop" role="presentation" onClick={close}>
      <div
        className="onboarding-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-title"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="onboarding-kicker">新手上路 · {step + 1} / {STEPS.length}</p>
        <h2 id="onboarding-title">{current.title}</h2>
        <p className="onboarding-body">{current.body}</p>

        <div className="onboarding-dots" aria-hidden="true">
          {STEPS.map((_, i) => (
            <span key={i} className={i === step ? 'active' : undefined} />
          ))}
        </div>

        <div className="onboarding-actions">
          <button type="button" className="btn-ghost" onClick={close}>
            跳过
          </button>
          {isLast ? (
            <Link to="/" className="btn-primary onboarding-cta" onClick={close}>
              开始使用
            </Link>
          ) : (
            <button type="button" className="btn-primary" onClick={() => setStep((s) => s + 1)}>
              下一步
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
