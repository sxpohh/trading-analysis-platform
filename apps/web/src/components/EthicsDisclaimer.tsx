type EthicsDisclaimerProps = {
  open: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function EthicsDisclaimer({ open, onConfirm, onCancel }: EthicsDisclaimerProps) {
  if (!open) return null

  return (
    <div className="onboarding-backdrop ethics-backdrop" role="presentation" onClick={onCancel}>
      <div
        className="onboarding-card ethics-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ethics-title"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="onboarding-kicker">研究伦理</p>
        <h2 id="ethics-title">真实分析前请确认</h2>
        <p className="onboarding-body">
          本平台输出由多智能体模型生成，仅供学术研究与学习交流，<strong>不构成任何投资建议</strong>
          。市场有风险，决策需独立判断。继续即表示你已理解并同意上述声明。
        </p>
        <div className="onboarding-actions">
          <button type="button" className="btn-ghost" onClick={onCancel}>
            取消
          </button>
          <button type="button" className="btn-primary" onClick={onConfirm}>
            我已理解，开始分析
          </button>
        </div>
      </div>
    </div>
  )
}
