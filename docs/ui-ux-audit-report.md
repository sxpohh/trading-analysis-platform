# TradingAgents Web — UI/UX 对抗式审查报告

> **审查日期：** 2026-07-07  
> **审查范围：** 分析运行页（`/run/:id`）、报告页、工作台、队列/历史导航  
> **审查方式：** 4 路并行子代理对抗式审计（用户视角 / 视觉布局 / 内容渲染 / QA 测试）  
> **触发背景：** 用户反馈「页面太丑、文字挤在一起、按钮失效、不人性化、不统一」

---

## 一、执行摘要

本次审查共识别 **115+ 条可验证问题**，分布在四个维度：

| 维度 | 代理 | 问题数 | 最严重发现 |
|------|------|--------|------------|
| 用户可用性 | [用户旅程审查](69e7c6e9-9db9-44ca-9819-802abb4127ec) | 26 (U-001–U-026) | 失败任务仍显示「分析进行中」；工作台死链到空报告 |
| 视觉布局 | [UI 视觉审查](ca5df2b2-c4a1-46aa-8c86-da874e8dabca) | 30 (V-001–V-030) | 侧栏 11rem + 内联 hint 导致「风控辩论」逐字竖排 |
| 内容渲染 | [内容渲染审查](4044de57-24e5-4517-9180-c43431ade5f7) | 27 (R-001–R-027) | `SafeMarkdown` 无 GFM，表格/代码块以原始文本泄漏 |
| 对抗式 QA | [QA 审查](b26bc87b-d163-4a9b-bcb8-06b1f8e88c21) | 32 (Q-001–Q-032) | SSE 断连无重连/轮询降级；僵尸 running job |

### 跨维度共识（根因聚类）

1. **`AgentProgress.tsx` 是问题中枢** — 标题硬编码、侧栏布局、事件日志纯文本、无滚动、状态与动画未按 `error` 分支处理。
2. **Markdown 管线断裂** — 报告与运行页均未完整支持 GFM 表格；工具输出 800 字截断后以 pipe 文本墙展示。
3. **失败态全链路断裂** — 从 dashboard → run → report → history，失败 job 路由错误、文案矛盾、无重试路径。
4. **Run 页状态机脆弱** — SSE 单点依赖、无轮询降级、`jobId` 切换状态泄漏、事件不落库。

---

## 二、P0 必须立即修复（阻断体验）

| ID | 问题 | 用户可见现象 | 关键文件 | 修复要点 |
|----|------|-------------|----------|----------|
| **U-006** | 失败仍显示「分析进行中」 | 标题与 Badge 矛盾 | `AgentProgress.tsx` L57 | 标题随 `status` 映射 |
| **U-015** | 工作台失败任务链到报告 | 点击后空白/误导 | `dashboard-metrics.ts` L181 | `failed` → `/run/{id}` |
| **V-001** | 阶段侧栏逐字竖排 | 「风/控/辩/论」竖排 | `AgentProgress.tsx` L104–129 | 侧栏加宽至 240px；hint 换行 |
| **R-001** | Markdown 表格未渲染 | `\|评价\|\|------\|` 裸露 | `SafeMarkdown.tsx` | 安装 `remark-gfm` |
| **R-008** | 工具输出文字墙 | 长数字/pipe 数据挤一团 | `AgentProgress.tsx` L141–155 | Tool 用 `<pre>`；Assistant 可选 Markdown |
| **R-011** | 事件日志无法滚动 | 内容被裁切 | `AgentProgress.tsx` + `index.css` | `overflow-y-auto` 或 `ScrollArea` |
| **Q-001** | SSE 断连即永久失败 | 网络抖动后卡死 | `RunPage.tsx` + `client.ts` | 重连 + `fetchJob` 轮询降级 |
| **Q-003** | 切换 jobId 状态泄漏 | A→B 任务串流 | `RunPage.tsx` | `useEffect([jobId])` 重置全部流状态 |

**预估工时：** 2–3 天（可拆为 2 个 PR）

---

## 三、P1 高优先级（显著改善感知）

### 3.1 错误态与恢复路径

| ID | 修复 |
|----|------|
| U-007 | 错误时隐藏 ETA/脉冲动画，进度条冻结 |
| U-010 | 「返回」→「返回工作台」+「重新分析」 |
| U-016 | 自选股 `last_job_id` 失败时链到 run/重试 |
| U-017 | 历史页 failed 增加「查看原因 / 重试」 |
| Q-004 | API 重启后清扫僵尸 `running` job |
| Q-005 | `queue.py` worker 异常标 `failed` |
| Q-009 | 失败任务统一可恢复入口 |

### 3.2 视觉统一与可读性

| ID | 修复 |
|----|------|
| V-004 / V-005 | 阶段列表对齐 `spotify-list-item` 样式 |
| V-006 / V-007 / V-008 | 日志区分隔、行距、`ScrollArea` |
| V-009 / V-010 | 压缩 header 重复信息 |
| R-002 / R-003 | `.report-prose` 补 table/code 样式 |
| R-015 | 数字格式化（2–4 位小数） |
| R-019 | 辩论区去 280 字硬截断，加「展开」 |

### 3.3 功能可靠性

| ID | 修复 |
|----|------|
| Q-002 | instant fail 不卡 0% 进度 |
| Q-006 | debate 阶段最终标 `completed`，进度可达 100% |
| Q-010 | 生产环境 SSE 鉴权（query token） |
| Q-014 | `queued` 显示「排队中」非「运行中」 |
| U-023 | 通知权限说明 + 拒绝后引导 |

---

## 四、P2 体验打磨

- **信息架构：** U-001 工作台 vs `/analyze` 文案统一；U-008 内联链接改为明显 `Button link`
- **布局：** V-020 Run 页 `max-w-4xl`；V-024 移动端日志优先、阶段折叠
- **报告：** R-004 摘要卡片与 markdown 去重；R-006 默认展示章节预览
- **无障碍：** Q-018 `aria-live`；Q-022 进度条播报百分比
- **性能：** Q-025 高频 SSE 滚动节流

---

## 五、分模块修改方案

### 5.1 `AgentProgress.tsx`（核心改造）

```
当前问题：单文件承担 标题 + 阶段侧栏 + 装饰动画 + 事件日志 + 导航链接
建议拆分：
  ├── RunPageHeader（ticker、status、Badge、进度条）
  ├── PhaseStepper（侧栏/移动端 chips，无内联 hint）
  ├── EventLog（ScrollArea + EventMessage 按 role 分样式）
  └── RunPageFooter（条件文案：running=可关页；error=重试）
```

**侧栏布局修复（V-001）：**

```tsx
// 由
sm:grid-cols-[11rem_1fr]
// 改为
sm:grid-cols-[minmax(240px,280px)_1fr] gap-6

// running 阶段：hint 移到 label 下方
{st === 'running' && (
  <span className="block text-xs text-muted-foreground mt-0.5 line-clamp-2">
    {phase.hint}
  </span>
)}
```

**事件消息组件（R-008）：**

```tsx
function EventMessage({ event }: { event: AgentEvent }) {
  if (event.role === 'tool') {
    return <pre className="whitespace-pre-wrap font-mono text-xs ...">{event.message}</pre>
  }
  if (event.role === 'assistant') {
    return <SafeMarkdown className="text-sm">{event.message}</SafeMarkdown>
  }
  return <p className="text-sm leading-relaxed">{event.message}</p>
}
```

### 5.2 `SafeMarkdown.tsx`（GFM 支持）

```bash
cd apps/web && npm install remark-gfm
```

```tsx
import remarkGfm from 'remark-gfm'

<ReactMarkdown remarkPlugins={[remarkGfm]} components={{ table, pre, code }}>
```

`read.css` 补充：

```css
.report-prose table { width: 100%; border-collapse: collapse; }
.report-prose th, .report-prose td { border: 1px solid var(--border); padding: 0.5rem 0.75rem; }
.report-prose pre { overflow-x: auto; font-family: var(--font-mono); }
```

### 5.3 `RunPage.tsx`（状态机加固）

1. `jobId` 变化时重置：`canStream`, `events`, `streamStatus`, `subscribed`
2. SSE `onError` → 启动 `fetchJob` 轮询（3s 间隔，页面可见时）
3. `failed`/`completed` 初始加载不建 SSE
4. 失败态 CTA：`重新分析` → `/analyze?ticker=...&date=...`

### 5.4 `dashboard-metrics.ts`（路由修正）

```ts
function jobHref(job: { id: string; status: string }) {
  if (job.status === 'failed') return `/run/${job.id}`
  if (job.status === 'completed') return `/report/${job.id}`
  return `/run/${job.id}`
}
```

### 5.5 后端补强

| 文件 | 改动 |
|------|------|
| `stream_mapper.py` | debate 完成时发 `completed`；tool 输出传 `truncated` 标记 |
| `queue.py` | worker except → `update_job(status='failed')` |
| `analyzer.py` | 可选：events 片段落库，支持重连续传 |
| `main.py` | GET `/jobs/{id}` 已含 `error`（保持） |

---

## 六、实施路线图

### Phase A — 止血（1–2 天）

- [ ] P0 全部 8 项
- [ ] 冒烟：新建 `000021.SZ` 分析 → 进度推进 → 报告表格正常渲染
- [ ] 失败路径：故意断网 → 轮询恢复或明确错误

### Phase B — 统一体验（2–3 天）

- [ ] P1 错误恢复 + 视觉统一
- [ ] `PhaseStepper` 与 Report 侧栏对齐
- [ ] History/Queue failed & queued 导航补齐

### Phase C — 打磨（1–2 天）

- [ ] P2 无障碍、移动端、性能
- [ ] 辩论区展开、数字格式化全局
- [ ] 补 E2E 测试（见第七节清单）

---

## 七、回归测试清单（摘自 QA 审查）

### 必须通过

- [ ] 新建分析：connecting → running → done → 跳转 report
- [ ] 直接打开 failed job：显示错误 + 重试按钮
- [ ] 工作台点击 failed 行：进入 run 错误页（非空 report）
- [ ] 报告含 markdown 表格：渲染为 HTML table
- [ ] 工具输出：等宽字体 + 可滚动，非文字墙
- [ ] SSE 断网 5s 恢复：任务继续或轮询追上
- [ ] jobId A→B 切换：无事件串流
- [ ] 正常完成：进度 100%，debate 阶段 completed

### 对抗场景

- [ ] API 中途 kill 重启
- [ ] 无效 API Key instant fail
- [ ] 50+ 长消息事件日志可滚动
- [ ] 多 Tab 同 job 通知不重复

---

## 八、问题索引（完整 ID 对照）

### 用户可用性 U-001 – U-026

| 优先级 | IDs |
|--------|-----|
| Critical | U-006, U-015 |
| High | U-007, U-008, U-010, U-012, U-016, U-023 |
| Medium | U-001–U-005, U-009, U-011, U-013–U-014, U-017–U-021, U-024–U-026 |
| Low | U-020, U-022 |

### 视觉布局 V-001 – V-030

| 优先级 | IDs |
|--------|-----|
| P0 | V-001, V-002 |
| P1 | V-003–V-009, V-028 |
| P2 | V-010–V-027, V-029 |
| P3 | V-030 |

### 内容渲染 R-001 – R-027

| 优先级 | IDs |
|--------|-----|
| Critical | R-001, R-008 |
| High | R-002–R-004, R-009–R-011, R-015, R-019 |
| Medium | R-005–R-007, R-012–R-014, R-016–R-018, R-020–R-024, R-027 |
| Low | R-025, R-026 |

### QA 测试 Q-001 – Q-032

| 优先级 | IDs |
|--------|-----|
| Critical | Q-001 |
| High | Q-002–Q-006 |
| Medium | Q-007–Q-016, Q-023, Q-025–Q-032 |
| Low | Q-017–Q-022, Q-024, Q-029 |

---

## 九、结论

用户截图中「丑、挤、按钮失效、不统一」**不是单一 CSS 问题**，而是四条链路同时失效：

1. **布局层：** 侧栏过窄 + hint 抢空间 → 中文竖排  
2. **渲染层：** 无 GFM + 纯文本日志 → 原始 markdown/数据墙  
3. **状态层：** 失败仍显示进行中 + 死链路由 → 用户以为「还在跑」或「按钮没用」  
4. **可靠层：** SSE 无降级 + 僵尸进程/任务 → 偶发全站假死  

**推荐第一步：** 合并 PR「Run 页 P0 修复包」— `AgentProgress` 布局 + `SafeMarkdown` GFM + `RunPage` 轮询降级 + `dashboard-metrics` 失败路由。改完自动重启 dev server 验收。

---

*报告生成：4 路子代理对抗式审查汇总 · 2026-07-07*
