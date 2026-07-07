import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

type EthicsDisclaimerProps = {
  open: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function EthicsDisclaimer({ open, onConfirm, onCancel }: EthicsDisclaimerProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel()
      }}
    >
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <DialogHeader>
          <p className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
            研究伦理
          </p>
          <DialogTitle>真实分析前请确认</DialogTitle>
          <DialogDescription>
            本平台输出由多智能体模型生成，仅供学术研究与学习交流，
            <strong className="text-foreground">不构成任何投资建议</strong>
            。市场有风险，决策需独立判断。继续即表示你已理解并同意上述声明。
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="border-0 bg-transparent p-0 sm:justify-end">
          <Button variant="outline" onClick={onCancel}>
            取消
          </Button>
          <Button onClick={onConfirm}>我已理解，开始分析</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
