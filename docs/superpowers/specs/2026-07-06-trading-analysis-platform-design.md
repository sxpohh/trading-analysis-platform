# 交易分析平台 — 产品设计规格书

> **状态**: 待评审  
> **日期**: 2026-07-06  
> **流程**: Superpowers brainstorming → writing-plans → executing-plans  
> **对标**: [TradingAgents](https://github.com/tauricresearch/tradingagents)（引擎能力全覆盖 + 自有 Web 差异化）  
> **对标报告**: [`references/2026-07-06-tradingagents-benchmark-analysis.md`](../references/2026-07-06-tradingagents-benchmark-analysis.md)

---

## 1. 产品目标

构建一套**优秀、高效**的智能交易分析 Web 产品：

- **引擎层**：完整复刻 TradingAgents 多智能体投研流程（分析师 → 多空辩论 → 交易方案 → 风控辩论 → 最终决策）
- **体验层**：自研 React 前端，提供 CLI 不具备的产品能力（实时 Agent 剧场、报告中心、图表、自选股、历史对比）
- **市场**：A 股（`.SS` / `.SZ`）、港股（`.HK`）、美股（纯 ticker）全覆盖
- **部署**：MVP 本地可运行，架构预留 SaaS（多用户、任务队列、API Key 托管）

**非目标（YAGNI）**：实盘下单、投资建议合规牌照、高频交易。

---

## 2. 用户与场景

| 用户 | 场景 |
|------|------|
| 个人投资者 | 输入自选股，获取结构化多 Agent 研报 |
| 进阶用户 | 对比同一标的多次分析、查看辩论过程 |
| 未来 SaaS 用户 | 账号、历史、分享报告 |

**成功标准**：

1. 单 ticker 全流程分析可在 Web 发起并完成（真实 LLM 或 Mock）
2. SSE 实时展示 Agent 进度与工具调用
3. 报告可读、可检索、可导出 Markdown
4. K 线区展示分析日上下文（Phase 2）
5. A 股数据质量可接受（Phase 3 增强）

---

## 3. 架构

```
┌─────────────────────────────────────────────────────────┐
│ apps/web — Vite + React + TypeScript                    │
│ Impeccable 设计 · GSAP 动效 · lightweight-charts K线   │
│ three.js（可选：交易室氛围 / 3D 数据 viz）               │
└──────────────────────────┬──────────────────────────────┘
                           │ REST + SSE
┌──────────────────────────▼──────────────────────────────┐
│ apps/api — FastAPI                                      │
│ 任务编排 · SSE 推送 · 报告持久化 · 行情缓存             │
└──────────────────────────┬──────────────────────────────┘
                           │ TradingAgentsGraph.propagate()
┌──────────────────────────▼──────────────────────────────┐
│ tradingagents (pip) — LangGraph 多 Agent 引擎            │
│ 分析师 / 辩论 / 风控 / memory / checkpoint              │
└──────────────────────────┬──────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────┐
│ 数据：yfinance（默认）→ AKShare/Tushare（A 股增强）     │
└─────────────────────────────────────────────────────────┘
```

**原则**：

- 不 fork 整仓 TradingAgents；`pip install tradingagents`，插件式扩展 dataflows
- LLM 通过环境变量配置；支持 deep_think + quick_think 双模型
- 密钥仅存后端，不暴露前端

---

## 4. TradingAgents 能力对标清单（必须实现）

| 模块 | 能力 | 阶段 |
|------|------|------|
| 分析师 | 基本面 / 技术 / 新闻 / 情绪 | P1–P2 |
| 研究 | 多空辩论 N 轮、研究经理裁决 | P1–P2 |
| 交易 | Trader 综合方案 | P1–P2 |
| 风控 | 三方辩论、投资组合经理终审 | P1–P2 |
| 编排 | LangGraph、辩论轮次配置 | P2 |
| 数据 | yfinance + 扩展 vendor | P1–P3 |
| 记忆 | 反思写入 memory、下次注入 | P2 |
| 持久化 | Checkpoint 断点续跑 | P2 |
| 模型 | 多 LLM 提供商切换 | P1 |
| 输出 | 结构化报告树 + decision | P1 |

---

## 5. 差异化功能

| 功能 | 说明 | 阶段 |
|------|------|------|
| Agent Theater | SSE 实时展示 agent/工具/阶段（GSAP） | P1 |
| 报告阅读器 | 分 tab：分析师 / 辩论 / 决策 | P1 |
| K 线 + 标注 | lightweight-charts，分析日标记 | P2 |
| 自选股 Watchlist | 列表 + 一键分析 | P2 |
| 历史与对比 | 同 ticker 不同日期 | P2 |
| 批量/队列 | 后台任务、定时 | P3 |
| A 股数据增强 | AKShare 等 | P3 |
| 成本/耗时面板 | LLM 调用统计 | P3 |
| 多用户 SaaS | 账号、权限 | P4 |
| 视觉差异化 | Impeccable 设计系统 + 可选 three.js | P1–P4 |

---

## 6. 技术栈

| 层 | 选型 |
|----|------|
| 前端 | Vite, React 19, TypeScript |
| 动画 | GSAP（Cursor gsap-skills 插件） |
| 图表 | lightweight-charts |
| 3D | three.js（按需） |
| 设计 | Impeccable Skill（全局） |
| 后端 | FastAPI, uvicorn, sse-starlette |
| 引擎 | tradingagents 0.7.x |
| 存储 | SQLite（MVP）→ Postgres（SaaS） |
| 容器 | docker-compose（已有骨架） |

---

## 7. API 契约（MVP 已有，扩展）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/health` | 健康检查 |
| POST | `/analyze` | `{ ticker, date }` → `{ job_id }` |
| GET | `/stream/{job_id}` | SSE：agent 事件流 |
| GET | `/reports/{job_id}` | 完整报告 JSON/Markdown |
| GET | `/market/{ticker}` | 行情缓存（P2） |
| GET | `/watchlist` | 自选股（P2） |

---

## 8. 错误处理

- 无 LLM Key → Mock 模式（中文演示报告），UI 提示配置 `.env`
- 分析超时 → SSE `error` 事件 + 可重试
- 数据拉取失败 → agent 工具层错误写入报告 section
- 抖音式 CDN 403 不适用本项

---

## 9. 测试策略（Superpowers TDD）

- **API**：pytest — `/health`, `/analyze`, SSE 事件格式, Mock/真实分支
- **前端**：Vitest + Testing Library — 表单校验、ticker 格式、SSE 解析
- **集成**：可选 e2e（Playwright）— 发起分析 → 看到报告

每个 Phase 交付前：测试绿 → commit。

---

## 10. 分期路线图

### Phase 1（当前 → 4 周）

- 真实 TradingAgents 接入（替换 Mock）
- SSE 回调映射真实 agent 事件
- 报告结构化 JSON
- Agent Theater UI 打磨（GSAP）
- Impeccable init + 设计 token

### Phase 2

- K 线、watchlist、历史列表
- memory + checkpoint UI
- 辩论轮次/分析师配置面板

### Phase 3

- A 股 AKShare、队列、成本面板

### Phase 4

- 多用户 SaaS、分享、移动端

---

## 11. 依赖与约束

- 遵守根目录 `AGENTS.md`：非必要不 `git clone` 上游仓
- TradingAgents 为研究框架，非投资建议；产品需展示免责声明
- 开发流程遵循 Superpowers：brainstorming → writing-plans → executing-plans → TDD

---

## 12. 开放问题（实现前默认）

| 问题 | 默认决策 |
|------|----------|
| 默认 LLM | DeepSeek（可 env 切换 OpenAI/Qwen） |
| 仓库可见性 | GitHub private（可改 public） |
| 数据库 | SQLite 文件 `apps/api/data/app.db` |
