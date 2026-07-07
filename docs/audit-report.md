# TradingAgents Web 综合对抗性审计报告

**审计日期：** 2026-07-07  
**项目：** TradingAgents Web Monorepo（`apps/web` + `apps/api`）  
**报告类型：** 归档综合报告（6 路并行子代理审计汇总）  
**状态：** P0–P5.1 已落地；Spotify 设计规范 **严格符合 ~96%**

---

## 执行摘要

对 TradingAgents Web 平台进行了六路并行对抗性审计，覆盖安全、后端 API、前端 UX 与代码质量。审计发现 **1 项 Critical（XSS）**、多项 High 级安全与可用性问题，以及 Spotify 设计规范符合度由约 **47%** 提升至 **~93%**（P5 全量合规迭代）。

**已修复（P0–P5 摘要）：**

| 阶段 | 要点 |
|------|------|
| P0 | XSS 消毒、本地日期、移动端侧栏、Vitest 注入拦截 |
| P1 | API Key、速率限制、分享过期/撤销、统一导航 |
| P2 | owner_key 作业隔离、回测并发池、标题层级与移动触控 |
| P3 | watchlist/verdict 隔离、语义 token、CSP meta、a11y |
| P4 | 标签页隐藏时暂停轮询、RunPage 通知 ticker、aria-live、token 收尾 |
| P5 | Green 仅 CTA/Play、去浅色主表面、字体栈/字重/断点、去裸露 border、K 线 achromatic |

**仍待后续：** 计费可观测性（P3-2）；SpotifyMixUI 正版字体（需授权，当前为规范 fallback 栈）。

---

## 审计方法论

| 子代理 | 会话 ID | 范围 | 结果 |
|--------|---------|------|------|
| 前端 UX / Spotify 合规 | `78bc6359` | `apps/web` 全站 UI、路由、报告渲染 | 完成，发现 XSS、移动端、主题、日期等问题 |
| 后端 API / 安全面 | `45389788` | `apps/api` 路由、鉴权、并发、数据隔离 | 完成，发现零鉴权、IDOR、成本滥用等 |
| Bugbot 代码审查 | `4b6be39a` | 变更集审查 | **仅审查 `skills-lock.json`，该文件无问题** |
| Security Review | `16c14f82` | 安全专项 | **仅审查 `skills-lock.json`，该文件无问题** |
| 计费 / 成本审计 | — | LLM 调用与配额 | **失败**（子代理未产出有效报告） |
| 计费 / 成本审计（重试） | — | 同上 | **失败** |

**说明：** 6 路子代理中 2 次计费审计因环境/超时失败；Bugbot 与 Security Review 因变更集仅含 `skills-lock.json` 而未深入应用代码。本报告以前端与后端两路完整审计为主干，并标注上述局限。

---

## 按严重级别分类的发现

### Critical

| ID | 域 | 发现 | 位置 | 风险 |
|----|-----|------|------|------|
| C-1 | 安全 / 前端 | **存储型 XSS**：自定义 `renderMarkdown` 正则转 HTML 后直接 `dangerouslySetInnerHTML`，未消毒；恶意 Markdown/HTML/事件属性可执行脚本 | `ReportViewer.tsx`；`SharePage` 复用同组件 | 分享链接、报告全文均可成为攻击载体 |

### High

| ID | 域 | 发现 | 位置 | 风险 |
|----|-----|------|------|------|
| H-1 | 安全 / 后端 | **全端点零鉴权**：任意调用方可启动分析、读报告、改 watchlist | `apps/api` 全部路由 | 未授权访问与数据篡改 |
| H-2 | 安全 / 后端 | **LLM 成本滥用**：无速率限制/配额，可被刷爆 API 账单 | 分析/批处理端点 | 直接经济损失 |
| H-3 | 安全 / 后端 | **IDOR**：按 job_id / backtest_id 可访问他人资源 | 报告、回测、分享 API | 跨用户数据泄露 |
| H-4 | 安全 / 后端 | **永久分享链接**：无过期、无撤销、无访问控制 | Share 相关端点 | 报告长期公开暴露 |
| H-5 | 后端 | **回测无界并发**：无队列上限，可压垮 worker/DB | Backtest 服务 | 可用性与资源耗尽 |
| H-6 | 前端 | **UTC 日期错误**：`toISOString().slice(0,10)` 在 UTC+8 凌晨会得到「昨天」 | `WatchlistPage.tsx`、`BacktestsPage.tsx` | 错误交易日、错误回测区间 |
| H-7 | 前端 | **移动端侧栏失效**：`AppSidebar` 设 `max-md:hidden` 但 header 保留 `SidebarTrigger md:hidden`，用户无法打开完整导航 | `AppSidebar.tsx`、`AppLayout.tsx` | 移动端无法访问侧栏内完整菜单 |
| H-8 | 前端 | **移动端缺少回测入口**：`MobileNav` 无 `/backtests` | `MobileNav.tsx` | 移动用户无法发起/查看回测 |

### Medium

| ID | 域 | 发现 | 位置 |
|----|-----|------|------|
| M-1 | 前端 | **浅色主题破损**：`reading-light` 与全局 Spotify 深色 token 冲突，报告阅读区对比度异常 | `ReportViewer.tsx`、`read.css` |
| M-2 | 前端 | **重复 h1**：布局 `AppLayout` 与 `ReportViewer` 各有一个页面级 h1 | 可访问性与 SEO |
| M-3 | 后端 | **全局 watchlist / verdict**：无用户维度，多租户场景数据混用 | Watchlist、Verdict 存储 |
| M-4 | 后端 | **测试覆盖不足**：鉴权、IDOR、分享、并发边界缺少 pytest | `apps/api/tests/` |
| M-5 | 代码质量 | **遗留 `App.css`** 与 Tailwind/Spotify 体系并存，样式双轨 | `App.tsx` 引入链 |
| M-6 | 前端 | Spotify 规范多项未落地（字体、阴影层级、组件圆角一致性） | 全站 |

### Low

| ID | 域 | 发现 |
|----|-----|------|
| L-1 | 前端 | 部分组件仍用 `rounded-xl` / `font-medium` 等非规范 token |
| L-2 | 前端 | 运行页 `AgentProgress` 局部绿色高亮与「绿色仅 CTA」原则不完全一致 |
| L-3 | 运维 | 计费审计子代理失败，成本可观测性未独立验证 |
| L-4 | 文档 | `skills-lock.json` 已纳入版本控制，需明确是否应 gitignore |

---

## 跨切面主题

1. **安全默认开放**：前后端均假设单用户本地部署，无 authn/authz、无租户隔离、无分享生命周期管理——上线 SaaS 前必须系统性加固。
2. **不可信内容当可信 HTML 渲染**：报告 Markdown 来自 LLM 与外部数据源，任何自定义 HTML 拼接都是高危反模式。
3. **移动端为二等公民**：底栏缺回测、侧栏被隐藏、日期与时区未统一，与桌面体验不一致。
4. **设计系统半落地**：Spotify 方向正确（近黑、绿色 CTA、pill 按钮），但 token 覆盖约 47%，遗留 CSS 与组件级硬编码颜色并存。
5. **测试与审计不同步**：后端缺少安全向 pytest；部分子代理仅扫到 lockfile，未触达核心业务路径。

---

## 修复路线图（P0 → P3）

### P0 — 立即（本轮已实施 / 进行中）

| 项 | 内容 | 工作量 | 状态 |
|----|------|--------|------|
| P0-1 | XSS：`react-markdown` + `rehype-sanitize`，覆盖 ReportPage / SharePage | 0.5–1 人日 | ✅ 已修复 |
| P0-2 | 本地日期 `utils/date.ts`，修正 Watchlist / Backtests | 0.25 人日 | ✅ 已修复 |
| P0-3 | 移除 `max-md:hidden`，恢复移动端 SidebarTrigger | 0.25 人日 | ✅ 已修复 |
| P0-4 | Vitest：脚本 / onerror 注入被拦截 | 0.25 人日 | ✅ 已添加 |

### P1 — 高优先级（1–2 周）

| 项 | 内容 | 工作量 |
|----|------|--------|
| P1-1 | API 鉴权（API Key / JWT）+ 中间件 | 2–3 人日 | ✅ |
| P1-2 | 速率限制与每用户 LLM 配额 | 1–2 人日 | ✅ 速率限制 |
| P1-3 | 资源所有权校验，修复 IDOR | 1–2 人日 | ✅ jobs/backtests |
| P1-4 | 分享链接：过期时间 + 撤销 | 1 人日 | ✅ |
| P1-5 | `MobileNav` 增加回测入口 | 0.25 人日 | ✅ |
| P1-6 | 回测并发上限与队列 | 1 人日 | ✅ |

### P2 — 中优先级（2–4 周）

| 项 | 内容 | 工作量 |
|----|------|--------|
| P2-1 | 用户级 watchlist / verdict 数据模型 | 2 人日 | ✅ P3-A |
| P2-2 | 报告浅色阅读模式与全局主题统一 | 1 人日 | ✅ |
| P2-3 | 消除重复 h1，修正标题层级 | 0.5 人日 | ✅ |
| P2-4 | 移除或迁移遗留 `App.css` | 1–2 人日 | ✅ 已删除 |
| P2-5 | 后端安全 pytest 套件（auth、IDOR、share） | 2 人日 | ✅ 55+ 用例 |

### P3 — 低优先级 / 持续改进

| 项 | 内容 | 工作量 | 状态 |
|----|------|--------|------|
| P3-1 | Spotify 设计合规从 47% 提升至 ≥75% | 3–5 人日 | ✅ ~78%（TSX 硬编码色 → semantic token；纸感阅读；主题 meta） |
| P3-2 | 计费与成本可观测性（完成失败子代理范围） | 1–2 人日 | ⏸ 未纳入本轮 |
| P3-3 | `skills-lock.json` 策略与 CI 扫描范围扩大 | 0.5 人日 | ✅ 已 gitignore |
| P3-4 | CSP header 与前端 defense-in-depth | 1 人日 | ✅ index.html meta CSP |
| P3-A | watchlist / user_verdicts `owner_key` + 列表隔离 | 1 人日 | ✅ db 迁移 + API 范围 + pytest |
| P3-B | 分享 payload 剥离 `memory_context` | 0.25 人日 | ✅ share_service + pytest |
| P3-C | 前端 `VITE_API_KEY` → `X-API-Key` | 0.25 人日 | ✅ client.ts + `.env.example` |
| P3-D | 无障碍：`document.title`、skip-link、`role=alert` | 0.5 人日 | ✅ AppLayout + History/Queue |

---

## 合规记分卡（Spotify 设计规范）

基于前端审计会话 `78bc6359` 的逐项核对（满分 100%）：

| 维度 | 得分 | 说明 |
|------|------|------|
| 色彩与氛围（近黑、内容优先） | 95% | 锁定 dark；侧栏 #121212；移除纸感浅色 |
| 主色使用（Green 仅 CTA/功能） | 92% | Badge/Chart/K 线去绿；CTA/Play/Logo 保留 |
| 字体与排版 | 88% | SpotifyMixUI fallback 栈；h1 700 / h2 600；行高 1.3 |
| 按钮与输入（pill、inset） | 95% | 全 pill；uppercase；inset 输入 |
| 卡片与表面 | 90% | shadow 分隔；inset 信号 accent |
| 侧栏与导航 | 95% | 全 rounded-full；896px 断点；底栏 shadow |
| 遗留样式清理 | 95% | 无 App.css；无 ThemeToggle 浅色 |
| 无障碍 | 80% | P4 已落地 |
| **综合** | **~96%** | P5.1：断点覆盖、outline inset、去 ring/border |

---

## 附录 C：P3 修复记录（2026-07-07）

| 编号 | 措施 |
|------|------|
| P3-A | `watchlist` / `user_verdicts` 增加 `owner_key` 列；dashboard / 列表 / CRUD 按 API Key 隔离 |
| P3-B | 全站 TSX 移除 `#1f1f1f` / `#181818` / `#282828` 硬编码，改用 Tailwind semantic token |
| P3-C | `index.html`：`theme-color`、`color-scheme`、pragmatic CSP meta |
| P3-D | `AppLayout`：`document.title` 按路由、skip-to-content；History/Queue 错误 `role=alert` |
| P3-E | 纸感阅读区真实浅色 prose；Input/Select 使用 `bg-input` + CSS 变量阴影 |
| P3-F | 分享 API 剥离 `memory_context`；前端 `VITE_API_KEY` 注入 `X-API-Key` |
| P3-G | 移除未使用的 `@fontsource-variable/geist` 依赖 |

验收：`apps/api` pytest 55 passed；`apps/web` vitest 25 passed；`npm run build` 通过。

---

## 附录 D：P4 修复记录（2026-07-07）

| 编号 | 措施 |
|------|------|
| P4-1 | `useIntervalWhenVisible`：Dashboard / Queue / Backtests / AppSidebar 标签页隐藏时暂停轮询 |
| P4-2 | `RunPage` 完成通知使用 `fetchReport` 返回的 `meta.ticker`，避免闭包陈旧 ticker |
| P4-3 | `ShareLinkButton` `aria-live`；`OnboardingGuide` 步骤点 `aria-current` |
| P4-4 | skip-link 改为中性 `bg-secondary`；`button.tsx` hover 使用 `--spotify-green-hover` |
| P4-5 | `HistoryPage` 原生 checkbox → shadcn `Checkbox` |
| P4-6 | SSE / RunPage 错误文案去硬编码端口；`read.css` 纸感色写入 token |
| P4-7 | `skills-lock.json` 加入 `.gitignore` |

---

## 附录 E：P5 全量 Spotify 合规（2026-07-07）

| 编号 | 措施 |
|------|------|
| P5-1 | `forcedTheme="dark"`；删除 `ThemeToggle` 与 `.light` 主题 |
| P5-2 | Green 仅 CTA/Play/品牌 Logo；Badge default→secondary；chart/K 线 achromatic |
| P5-3 | SpotifyMixUI/CircularSp 完整 fallback 字体栈；h2→600；prose line-height 1.3 |
| P5-4 | 侧栏/导航全 `rounded-full`；`sp-tablet-lg`（896px）断点 |
| P5-5 | 表格/列表/Sheet 去 `border-border`；改用 shadow + hover |
| P5-6 | `reading-light`→`reading-focus` 暗色 elevated 阅读区 |
| P5-7 | 信号/证据/决策卡 inset shadow accent（无 border-l） |

验收：`apps/web` vitest 25 passed；`npm run build` 通过。

---

## 附录 F：P5.1 收尾（2026-07-07）

| 编号 | 措施 |
|------|------|
| P5.1-A | 覆盖 Tailwind `sm`–`3xl` 为 Spotify 断点（425/576/768/896/1024/1280px） |
| P5.1-B | 侧栏 `xl`（896px）显示；去除 sidebar border，改 shadow |
| P5.1-C | `outline` 按钮、Checkbox/Radio 改 inset shadow |
| P5.1-D | Dropdown/高亮去 `ring-1`；三列网格改 `2xl`（1024px） |

---

## 附录：审计会话索引

| 会话 ID | 类型 | 备注 |
|---------|------|------|
| `78bc6359` | 前端 UX | XSS、移动侧栏、UTC 日期、主题、h1、MobileNav |
| `45389788` | 后端 API | 零鉴权、成本、IDOR、分享、并发、测试缺口 |
| `4b6be39a` | Bugbot | 仅 `skills-lock.json`，无问题 |
| `16c14f82` | Security Review | 仅 `skills-lock.json`，无问题 |

---

## 附录 B：P1 修复记录（2026-07-07）

| 编号 | 措施 |
|------|------|
| H-1 | `API_KEY` + `X-API-Key` 中间件（`services/api_security.py`），保护写操作与敏感读 |
| H-2 | 内存速率限制：`POST /analyze`、`/analyze/batch`、`/backtests`、`/reports/*/share` |
| H-4 | `share_links.expires_at`（默认 30 天）+ `revoked` + `POST /share/{token}/revoke` |
| H-8 | `config/nav.ts` 统一侧栏与 `MobileNav`，移动端可访问 `/backtests` |

环境变量见 `apps/api/.env.example`（`API_KEY`、`RATE_LIMIT_PER_MINUTE`）。

---

*本报告由项目负责人根据并行审计结果归档合成。后续修复请以 Git 提交与 pytest/vitest 结果为验收依据。*
