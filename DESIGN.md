# Design System — TradingAgents Web

> Impeccable DESIGN.md · 产品面：`apps/web`

## Theme

**深色交易终端**（Committed + Restrained）：近黑冷色背景，单一绿色 accent 用于主操作与正向信号，红色/琥珀用于风险与错误。物理场景：用户晚间在显示器前复盘个股，环境光暗，界面不应刺眼。

## Color (OKLCH)

| Token | Value | Usage |
|-------|-------|--------|
| `--color-bg` | `oklch(0.13 0.025 250)` | 页面背景 |
| `--color-surface` | `oklch(0.17 0.028 250)` | 顶栏、卡片 |
| `--color-surface-raised` | `oklch(0.21 0.03 250)` | 输入框、事件块 |
| `--color-border` | `oklch(0.28 0.025 250)` | 分割线、描边 |
| `--color-ink` | `oklch(0.93 0.01 250)` | 主文字 |
| `--color-ink-secondary` | `oklch(0.72 0.02 250)` | 正文次级 |
| `--color-ink-muted` | `oklch(0.58 0.02 250)` | 标签、提示 |
| `--color-accent` | `oklch(0.72 0.17 145)` | 主按钮、链接、进行中 |
| `--color-accent-ink` | `oklch(0.18 0.03 145)` | accent 按钮文字 |
| `--color-danger` | `oklch(0.65 0.2 25)` | 错误、SELL |
| `--color-info` | `oklch(0.65 0.15 250)` | 完成态 |

语义信号色：`--signal-buy` / `--signal-sell` / `--signal-hold` 映射 accent / danger / muted。

## Typography

- **UI**：`"DM Sans", system-ui, sans-serif`
- **代码/代码类 ticker**：`"JetBrains Mono", ui-monospace, monospace`
- 标题 scale：1rem → 1.35rem → 2rem（固定 rem，非 fluid）
- 正文 16px，行高 1.55，`text-wrap: balance` on h1–h2

## Spacing

4px 基准：`--space-1` 4px … `--space-6` 24px … `--space-10` 40px

## Radius

- `--radius-sm` 6px · 控件
- `--radius-md` 10px · 卡片
- `--radius-full` 999px · 徽章

## Motion

- 150–220ms，`cubic-bezier(0.22, 1, 0.36, 1)`（ease-out-quart）
- GSAP 仅用于 Agent 阶段高亮；`prefers-reduced-motion` 时禁用
- 页面进入：opacity + translateY 8px，单次 220ms

## Components

- **Topbar**：Logo + API 状态徽章
- **Panel**：主内容容器，无嵌套卡片
- **Field**：label + input + hint
- **btn-primary / btn-ghost**：全局一致
- **Phase timeline**：左侧竖向步骤
- **Report tabs**：pill 切换

## Layout

- 主列 `max-width: 56rem`
- Agent 剧场：桌面双栏（阶段轴 + 日志），`<640px` 单栏
