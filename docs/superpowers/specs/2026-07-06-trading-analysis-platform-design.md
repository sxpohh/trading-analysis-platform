# 交易分析平台 — 产品设计规格书（Brainstorming）

> **状态**: 已批准（2026-07-06）  
> **日期**: 2026-07-06  
> **流程**: Superpowers brainstorming → writing-plans → executing-plans  
> **对标**: [TradingAgents](https://github.com/tauricresearch/tradingagents)  
> **对标报告**: [`references/2026-07-06-tradingagents-benchmark-analysis.md`](../references/2026-07-06-tradingagents-benchmark-analysis.md)

---

## 0. 文档说明

本文档是 **brainstorming 阶段** 的产品设计规格，聚焦三件事：

1. **功能** — 做什么、不做什么、分几期交付  
2. **页面** — 信息架构、路由、每页模块与交互  
3. **数据流** — 从前端发起到引擎落盘的全链路  

技术栈与测试策略见 §9–§10；实现细节在 `writing-plans` 阶段拆 Task。

---

## 1. 产品愿景与边界

### 1.1 一句话

**用 TradingAgents 多智能体引擎做投研大脑，用自研 Web 做体验外壳**——让个人投资者能在浏览器里完成「发起分析 → 实时看 Agent 工作 → 阅读结构化研报 → 管理自选股与历史」。

### 1.2 目标用户

| 用户 | 核心诉求 |
|------|----------|
| 个人投资者 | 输入代码，获得可读的多 Agent 研报与 BUY/SELL/HOLD 结论 |
| 进阶用户 | 看辩论过程、对比历史分析、调辩论轮次与分析师组合 |
| 未来 SaaS 用户 | 账号、报告库、分享链接、API Key 托管 |

### 1.3 成功标准（MVP / Phase 1）

1. Web 发起单 ticker 全流程分析（真实 LLM 或 Mock）  
2. SSE 实时展示 Agent 阶段与关键消息  
3. 报告分 Tab 可读，支持导出 Markdown  
4. 美股 ticker 端到端可用；A 股/港股格式有文档与预检提示  
5. 全程展示「研究用途、非投资建议」免责声明  

### 1.4 非目标（YAGNI）

- 实盘下单、券商对接  
- 投资建议合规牌照  
- 高频 / 日内策略  
- Fork 整仓 TradingAgents（`pip install` + 插件扩展即可）  

---

## 2. 功能规格

功能按 **引擎能力（对标）** 与 **体验差异化** 两类组织，并标注交付阶段。

### 2.1 引擎能力（TradingAgents 对标，必须覆盖）

| ID | 功能 | 说明 | 阶段 |
|----|------|------|------|
| E-01 | 四分析师流水线 | Market / Social / News / Fundamentals，各带独立工具集 | P1 |
| E-02 | 分析师可选子集 | `selected_analysts` 配置，如仅基本面+新闻 | P2 |
| E-03 | 情境摘要 | Situation Summariser，辩论前压缩四份 report | P1（透传） |
| E-04 | 多空辩论 | Bull ↔ Bear，`max_debate_rounds` 可配 | P1 |
| E-05 | 研究经理裁决 | deep_think LLM + invest_judge memory | P1 |
| E-06 | 交易员方案 | Trader 输出 `trader_investment_plan` | P1 |
| E-07 | 三方风控辩论 | Aggressive ↔ Conservative ↔ Neutral | P1 |
| E-08 | 风险经理终审 | Risk Judge → `TradeRecommendation` | P1 |
| E-09 | 双 LLM 配置 | quick_think + deep_think，env 切换 Provider | P1 |
| E-10 | 报告语言 | `response_language=zh-CN` 默认 | P1 |
| E-11 | BM25 Memory | 历史情境检索，反思写入 | P2 |
| E-12 | Reflection | 基于 realized return 更新 memory | P2 |
| E-13 | 回测 harness | 日期网格 + 指标（复用上游 backtest） | P4 |
| E-14 | 对话全日志 | conversation_log txt/json 可下载 | P2 |

### 2.2 体验差异化（Web 产品价值）

| ID | 功能 | 说明 | 阶段 |
|----|------|------|------|
| W-01 | Agent Theater | SSE 驱动的实时进度剧场（GSAP 动效） | P1 |
| W-02 | 报告阅读器 | 分 Section / Tab 展示四 report + 辩论 + 决策 | P1 |
| W-03 | 决策卡片 | 绑定 `TradeRecommendation` 全字段（信号、仓位、目标价、止损、置信度） | P1 |
| W-04 | Ticker 助手 | 输入校验、市场后缀提示、发起前行情预检 | P1 |
| W-05 | 分析日期策略 | 默认最近交易日，禁止未来日期 | P1 |
| W-06 | Mock 模式 | 无 LLM Key 时中文演示流，引导配置 `.env` | P1 ✅ |
| W-07 | K 线上下文 | lightweight-charts，分析日标记 | P2 |
| W-08 | 自选股 Watchlist | 列表管理 + 一键分析 | P2 |
| W-09 | 分析历史 | 同 ticker 多次 run 列表与对比 | P2 |
| W-10 | 高级分析配置 | 辩论轮次、分析师勾选、模型预设 | P2 |
| W-11 | 成本/耗时面板 | Token 统计、预估费用 | P3 |
| W-12 | 任务队列 | 批量分析、后台排队 | P3 |
| W-13 | A 股数据增强 | AKShare adapter 注入 tool registry | P3 |
| W-14 | 报告分享 | 只读链接 / 导出 PDF | P4 |
| W-15 | 多用户 SaaS | 注册登录、报告库隔离 | P4 |

### 2.3 系统能力

| ID | 功能 | 说明 | 阶段 |
|----|------|------|------|
| S-01 | 任务编排 | `job_id` 生命周期：queued → running → completed / failed | P1 ✅ |
| S-02 | SSE 推送 | 长连接事件流，断线可重连（P2） | P1 |
| S-03 | 报告持久化 | SQLite 存 job 元数据 + report JSON | P1 |
| S-04 | 行情缓存 | `/market/{ticker}` 减少重复拉取 | P2 |
| S-05 | 密钥隔离 | LLM Key 仅后端 `.env`，不暴露前端 | P1 |
| S-06 | CORS / 本地部署 | Vite 5173 + API 8000 | P1 ✅ |

### 2.4 功能依赖关系（简图）

```mermaid
flowchart LR
  subgraph P1["Phase 1"]
    E01[E-01 四分析师]
    W01[W-01 Agent Theater]
    W02[W-02 报告阅读器]
    W03[W-03 决策卡片]
    S01[S-01 任务编排]
  end
  subgraph P2["Phase 2"]
    W07[W-07 K线]
    W08[W-08 自选股]
    W09[W-09 历史对比]
    E11[E-11 Memory]
  end
  subgraph P3["Phase 3"]
    W13[W-13 A股增强]
    W12[W-12 任务队列]
  end
  S01 --> W01
  E01 --> W02
  E01 --> W03
  W08 --> W12
  W13 --> E01
```

---

## 3. 页面规格

### 3.1 信息架构（IA）

```
交易分析平台
├── 首页 / 发起分析          [/]
├── 分析进行中 / Agent 剧场   [/analysis/:jobId]
├── 分析报告                 [/report/:jobId]
├── 自选股                     [/watchlist]          P2
├── 分析历史                   [/history]            P2
├── 分析历史详情 / 对比         [/history/compare]    P2
├── 设置                       [/settings]           P2
└── 关于 / 免责声明             [/about]              P1
```

**MVP（Phase 1）** 可用单页三态（`home` → `progress` → `report`）实现，路由在 P2 升级为 React Router。

### 3.2 全局布局

```
┌──────────────────────────────────────────────────────────────┐
│ Topbar: Logo · Nav(首页/历史/自选股/设置) · 环境状态(Mock/LLM) │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│                      Main Content Area                       │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│ Footer: 市场支持 · Phase 标签 · 免责声明链接                    │
└──────────────────────────────────────────────────────────────┘
```

| 区域 | 元素 | 行为 |
|------|------|------|
| Topbar | Logo「TradingAgents Web」 | 点击回首页 |
| Topbar | Nav 链接 | P2 启用；P1 仅 Logo |
| Topbar | 状态徽章 | `Mock` / `DeepSeek` / `分析中(1)` |
| Footer | 免责声明 | 链到 `/about` |
| Footer | 市场标签 | A股·港股·美股 |

### 3.3 页面详述

---

#### P-01 首页 — 发起分析 `[/]`

**目的**：输入标的与日期，创建分析任务。

| 模块 | 内容 | 交互 |
|------|------|------|
| Hero | 标题、副标题、引擎说明 | 静态 |
| 分析表单 | 股票代码、分析日期 | 提交 → `POST /analyze` |
| Ticker 提示 | `AAPL · 600519.SS · 0700.HK` | placeholder + 校验错误 |
| 高级选项（P2） | 分析师勾选、辩论轮次 | 折叠面板 |
| 快捷入口（P2） | 自选股 chips | 点击填充 ticker |
| 免责声明条 | 研究用途，非投资建议 | 首次访问可 Modal 确认 |

**校验规则**：

- ticker 非空；自动 `trim` + 大写  
- date ≤ 今天；P1 后端再 normalize 为最近交易日  
- P1：格式宽松；P2：`/market/{ticker}` 预检失败则阻止提交  

**空态 / 加载**：按钮 `启动中…`；错误 toast。

**现状**：`Home.tsx` 已实现基础表单 ✅

---

#### P-02 分析进行中 — Agent 剧场 `[/analysis/:jobId]`

**目的**：分析耗时 5–15 分钟，让用户感知进度而非白屏等待。

```
┌─────────────────────────────────────────────────────────────┐
│  AAPL · 2026-07-04                    预计剩余 ~8 分钟       │
├──────────────────────────┬──────────────────────────────────┤
│  阶段时间线 (左侧 30%)    │  实时消息流 (右侧 70%)            │
│  ● 市场分析      ✓       │  [Market Analyst] 调用 get_stock… │
│  ● 情绪分析      ●       │  [Tool] 返回 OHLCV 120 行…        │
│  ○ 新闻分析              │  [Market Analyst] 技术面…         │
│  ○ 基本面分析            │                                   │
│  ○ 情境摘要              │                                   │
│  ○ 多空辩论              │                                   │
│  ○ 研究经理              │                                   │
│  ○ 交易员                │                                   │
│  ○ 风控辩论              │                                   │
│  ○ 最终决策              │                                   │
└──────────────────────────┴──────────────────────────────────┘
```

| 模块 | 数据源 | 交互 |
|------|--------|------|
| 阶段时间线 | SSE `phase` 事件 | GSAP 高亮当前阶段；完成打勾 |
| 进度环 | `progress_pct` | 整体百分比 |
| 消息流 | SSE `message` 事件 | 自动滚动；可暂停滚动 |
| 工具调用卡片 | `message.tool_calls` | 可展开 raw 结果摘要 |
| 取消（P2） | `POST /jobs/{id}/cancel` | 中止任务 |
| 完成跳转 | SSE `complete` | 自动导航 → 报告页 |

**阶段枚举（与引擎对齐）**：

| phase_id | 显示名 | 触发条件（on_state） |
|----------|--------|----------------------|
| `market` | 市场/技术分析 | `market_report` 非空 |
| `social` | 情绪/社媒 | `sentiment_report` 非空 |
| `news` | 新闻分析 | `news_report` 非空 |
| `fundamentals` | 基本面 | `fundamentals_report` 非空 |
| `summary` | 情境摘要 | `situation_summary` 非空 |
| `debate` | 多空辩论 | `investment_debate_state` 更新 |
| `research_manager` | 研究经理 | `investment_plan` 非空 |
| `trader` | 交易员 | `trader_investment_plan` 非空 |
| `risk_debate` | 风控辩论 | `risk_debate_state` 更新 |
| `decision` | 最终决策 | `final_trade_recommendation` 非空 |

**现状**：`AgentProgress.tsx` 有基础事件列表；P1 需升级为双栏 + 阶段轴。

---

#### P-03 分析报告 `[/report/:jobId]`

**目的**：结构化阅读完整投研产出。

```
┌─────────────────────────────────────────────────────────────┐
│  AAPL · 2026-07-04 · 完成于 23:12          [导出 MD] [新分析] │
├─────────────────────────────────────────────────────────────┤
│  ┌─ 决策卡片 ─────────────────────────────────────────┐   │
│  │  BUY · 置信度 72% · 仓位 25% · 目标 $220 · 止损 $195 │   │
│  └────────────────────────────────────────────────────┘   │
├──────────── Tab ────────────────────────────────────────────┤
│  市场 | 情绪 | 新闻 | 基本面 | 多空辩论 | 风控辩论 | 全文   │
├─────────────────────────────────────────────────────────────┤
│  Markdown 渲染区 / 辩论时间线                               │
└─────────────────────────────────────────────────────────────┘
```

| Tab | 数据字段 | 渲染 |
|-----|----------|------|
| 市场 | `market_report` | Markdown |
| 情绪 | `sentiment_report` | Markdown |
| 新闻 | `news_report` | Markdown |
| 基本面 | `fundamentals_report` | Markdown |
| 多空辩论 | `investment_debate_state` | 左右栏 Bull/Bear 时间线 |
| 风控辩论 | `risk_debate_state` | 三方颜色区分 |
| 全文 | 合并 + `final_trade_decision` | 可折叠 |

**决策卡片字段**（`TradeRecommendation`）：

- `signal`：BUY / SELL / HOLD（主色）  
- `confidence`、`size_fraction`  
- `target_price`、`stop_loss`、`entry_reference_price`  
- `horizon_days`、`rationale`  

**操作**：导出 Markdown、返回首页、查看原始 JSON（开发者折叠）。

**现状**：`ReportViewer.tsx` 为纯 Markdown 字符串；P1 改为结构化 sections。

---

#### P-04 自选股 `[/watchlist]` — P2

| 模块 | 说明 |
|------|------|
| 列表 | ticker、市场、备注、上次分析时间 |
| 添加 | 手动输入 / 从报告页「加入自选」 |
| 批量分析 | 勾选 → 队列（P3） |
| 空态 | 引导去首页添加 |

API：`GET/POST/DELETE /watchlist`

---

#### P-05 分析历史 `[/history]` — P2

| 模块 | 说明 |
|------|------|
| 表格 | ticker、date、signal、创建时间、耗时 |
| 筛选 | ticker、日期范围、BUY/SELL/HOLD |
| 行操作 | 查看报告、对比选中两项 |
| 分页 | cursor / page |

API：`GET /jobs?ticker=&limit=`

---

#### P-06 历史对比 `[/history/compare]` — P2

| 模块 | 说明 |
|------|------|
| 双栏报告 | 同 ticker 不同 date 并排 |
| 决策 diff | 信号、目标价、置信度高亮差异 |
| 辩论 diff（P3） | 关键论点提取对比 |

---

#### P-07 设置 `[/settings]` — P2

| 分组 | 项 |
|------|-----|
| 分析预设 | 默认分析师、辩论轮次、语言 |
| 模型（只读提示） | 显示当前 env 配置的 provider（Key 不可在前端编辑） |
| 数据 | 清除本地缓存 |
| 关于 | 版本、引擎版本、链接 GitHub |

---

#### P-08 关于 / 免责声明 `[/about]` — P1

- TradingAgents 论文与仓库链接  
- 「本工具仅供学术研究，不构成投资建议」  
- 非确定性、数据延迟、模型幻觉风险说明  

---

### 3.4 页面流转图

```mermaid
stateDiagram-v2
  [*] --> Home: 访问 /
  Home --> AgentTheater: POST /analyze 成功
  AgentTheater --> Report: SSE complete
  AgentTheater --> Home: 用户取消 / 失败
  Report --> Home: 新分析
  Report --> History: P2 查看历史
  Home --> Watchlist: P2 Nav
  Watchlist --> AgentTheater: 一键分析
  History --> Report: 打开历史 job
  History --> Compare: 选 2 条对比
```

---

## 4. 数据流规格

### 4.1 端到端总览

```mermaid
sequenceDiagram
  participant U as 用户浏览器
  participant W as apps/web
  participant A as apps/api
  participant T as TradingAgentsGraph
  participant D as yfinance/AKShare
  participant DB as SQLite

  U->>W: 填写 ticker + date
  W->>A: POST /analyze
  A->>DB: INSERT job (queued)
  A-->>W: { job_id }
  A->>A: BackgroundTask 启动

  W->>A: GET /stream/{job_id} (SSE)
  A->>T: propagate(ticker, date, on_message, on_state)
  loop 每个 LangGraph 节点
    T->>D: 工具调用拉数据
    D-->>T: OHLCV / 新闻 / 财报
    T-->>A: on_state / on_message
    A->>DB: APPEND job.events
    A-->>W: SSE phase / message
  end
  T-->>A: AgentState + TradeRecommendation
  A->>A: 解析 full_states_log 结构
  A->>DB: UPDATE job report + status=completed
  A-->>W: SSE complete
  W->>A: GET /reports/{job_id}
  A-->>W: report JSON
  W->>U: 渲染报告页
```

### 4.2 分析任务状态机

```
                    POST /analyze
                         │
                         ▼
                    ┌─────────┐
                    │ queued  │
                    └────┬────┘
                         │ BackgroundTask 开始
                         ▼
                    ┌─────────┐
               ┌───│ running │───┐
               │   └────┬────┘   │
          异常  │        │ 成功   │ 用户取消(P2)
               ▼        ▼        ▼
          ┌────────┐ ┌───────────┐ ┌──────────┐
          │ failed │ │ completed │ │ cancelled│
          └────────┘ └───────────┘ └──────────┘
```

| 状态 | 可 GET report | 可 SSE |
|------|---------------|--------|
| queued | status only | 等待事件 |
| running | status only | 是 |
| completed | 完整 report | complete 后关闭 |
| failed | error 对象 | error 后关闭 |

### 4.3 API 数据契约

#### POST `/analyze`

**Request**

```json
{
  "ticker": "AAPL",
  "date": "2026-07-04",
  "options": {
    "selected_analysts": ["market", "news", "fundamentals", "social"],
    "max_debate_rounds": 1,
    "max_risk_discuss_rounds": 1,
    "response_language": "zh-CN"
  }
}
```

`options` 为 P2 字段；P1 仅 `ticker` + `date`。

**Response**

```json
{
  "job_id": "uuid",
  "ticker": "AAPL",
  "date": "2026-07-04",
  "status": "queued"
}
```

#### GET `/stream/{job_id}` — SSE 事件

| event type | 用途 | payload 核心字段 |
|------------|------|------------------|
| `phase` | 阶段进度 | `phase_id`, `status`, `progress_pct`, `label` |
| `message` | 实时消息 | `agent`, `role`, `content`, `tool_calls?` |
| `report_partial` | 某 section 就绪（可选） | `section`, `markdown` |
| `error` | 失败 | `code`, `message`, `retryable` |
| `complete` | 结束 | `job_id`, `duration_sec` |

**示例 `phase`**

```json
{
  "type": "phase",
  "phase_id": "market",
  "status": "completed",
  "progress_pct": 15,
  "label": "市场分析"
}
```

**示例 `message`**

```json
{
  "type": "message",
  "agent": "Market Analyst",
  "role": "assistant",
  "content": "正在分析 AAPL 近 60 日走势…",
  "tool_calls": [{"name": "get_stock_data", "args": {"symbol": "AAPL"}}]
}
```

#### GET `/reports/{job_id}`

**Response（completed）**

```json
{
  "job_id": "uuid",
  "status": "completed",
  "meta": {
    "ticker": "AAPL",
    "date": "2026-07-04",
    "created_at": "ISO8601",
    "duration_sec": 480,
    "mode": "live"
  },
  "decision": {
    "signal": "BUY",
    "size_fraction": 0.25,
    "target_price": 220.0,
    "stop_loss": 195.0,
    "confidence": 0.72,
    "horizon_days": 30,
    "rationale": "…"
  },
  "sections": {
    "market": { "title": "市场分析", "markdown": "…" },
    "sentiment": { "title": "情绪分析", "markdown": "…" },
    "news": { "title": "新闻分析", "markdown": "…" },
    "fundamentals": { "title": "基本面", "markdown": "…" },
    "situation_summary": { "title": "情境摘要", "markdown": "…" },
    "investment_debate": { "bull": "…", "bear": "…", "judge": "…" },
    "trader_plan": { "markdown": "…" },
    "risk_debate": { "aggressive": "…", "neutral": "…", "conservative": "…", "judge": "…" },
    "final_decision": { "markdown": "…" }
  },
  "exports": {
    "markdown": "# AAPL 分析报告\n…",
    "conversation_log_path": "optional"
  }
}
```

### 4.4 后端 → 引擎映射

```python
# analyzer_service.run_analysis(job) 伪代码

config = TradingAgentsConfig(
    llm_provider=os.getenv("LLM_PROVIDER", "litellm"),
    deep_think_llm=os.getenv("DEEP_THINK_LLM"),
    quick_think_llm=os.getenv("QUICK_THINK_LLM"),
    max_debate_rounds=job.options.max_debate_rounds,
    max_risk_discuss_rounds=job.options.max_risk_discuss_rounds,
    response_language=job.options.response_language or "zh-CN",
    results_dir=Path(f"data/jobs/{job.id}/results"),
)

graph = TradingAgentsGraph(config=config, selected_analysts=job.options.analysts)

def on_message(msg):
    job.events.append(map_message_to_sse(msg))

def on_state(state):
    job.events.append(map_state_to_phase(state))
    # 可选：section 就绪时推 report_partial

final_state, recommendation = graph.propagate(
    job.ticker, normalize_trade_date(job.date),
    on_message=on_message, on_state=on_state,
)

job.report = build_report_json(final_state, recommendation)
job.status = "completed"
persist(job)
```

**`normalize_trade_date`**：若 date > today 或为非交易日，回退到最近交易日（对齐 TradingAgents CLI）。

### 4.5 存储数据流

```
apps/api/data/
├── app.db                 # jobs, watchlist (P2), settings (P2)
└── jobs/{job_id}/
    ├── results/           # TradingAgents results_dir 透传
    │   └── {ticker}/
    │       ├── full_states_log_{ticker}_{date}.json
    │       ├── conversation_log_{ticker}_{date}.json
    │       └── conversation_log_{ticker}_{date}.txt
    └── report.json        # API 归一化报告（冗余缓存，加速 GET）
```

| 表 | 字段（P1 最小） |
|----|----------------|
| `jobs` | id, ticker, date, status, created_at, completed_at, report_json, mode |

### 4.6 前端数据流

```
Home form state
    → startAnalysis() → jobId
    → subscribeToStream(jobId)
        → events[] → AgentProgress
        → onComplete → fetchReport(jobId)
            → report object → ReportViewer tabs
```

**状态存放（P1）**：`App.tsx` 顶层 state（已有）。  
**P2**：React Router + React Query 缓存 `/jobs` 列表。

### 4.7 Mock 数据流

当 `DEEPSEEK_API_KEY` / `OPENAI_API_KEY` 等均未配置：

1. `analyzer_service` 检测 → `mode=mock`  
2. 按真实 SSE 事件格式播放预设脚本（~30s）  
3. 返回中文演示 `report` JSON  
4. Topbar 显示 `Mock` 徽章 + 设置引导  

不调用 `TradingAgentsGraph`，保证 UI 开发不依赖 Key。

### 4.8 行情预检数据流（P1 轻量 / P2 完整）

```
POST /analyze 之前（P2 前端 / P1 后端）
    → GET /market/{ticker}?date=
    → yfinance 拉最新价 + 名称
    → 失败 → 422 { "error": "TICKER_NOT_FOUND" }
    → 成功 → 展示「苹果公司 AAPL $212.40」确认条
```

---

## 5. 技术架构（摘要）

```
apps/web     Vite + React 19 + TS + GSAP + lightweight-charts
      │ REST + SSE
apps/api     FastAPI + sse-starlette + SQLite
      │ propagate()
tradingagents (pip)  LangGraph 引擎
      │
yfinance → AKShare (P3)
```

密钥仅存 `apps/api/.env`；前端通过 `VITE_API_BASE` 指向 API。

---

## 6. 分期路线图

| 阶段 | 页面 | 功能 | 数据流里程碑 |
|------|------|------|--------------|
| **P1** | P-01~03, P-08 | E-01~10, W-01~06, S-01~03 | 真实 propagate + SSE phase/message + 结构化 report |
| **P2** | +P-04~07, Router | W-07~10, E-02, E-11~12 | SQLite 历史、watchlist、K线、memory |
| **P3** | 队列 UI | W-11~13, W-12 | AKShare adapter、批量 jobs |
| **P4** | 账号、分享 | W-14~15, E-13 | 多租户 DB、回测页 |

---

## 7. 错误与边界

| 场景 | 用户可见 | 系统行为 |
|------|----------|----------|
| 无 LLM Key | Mock 徽章 + 引导 | 走 mock 脚本 |
| Yahoo 限流 | Agent 消息区工具错误 | 引擎 tool_error_handler；报告标注数据缺失 |
| 分析超时（>30min） | SSE error + 重试按钮 | job → failed |
| 非法 ticker | 表单/预检错误 | 不创建 job |
| 未来日期 | 表单校验 | 后端 normalize |
| 刷新页面丢进度 | P2：凭 jobId 恢复 SSE | P1：提示勿刷新 |

---

## 8. 开放问题（brainstorming 默认决策）

| # | 问题 | 默认 |
|---|------|------|
| Q1 | 默认 LLM | DeepSeek via litellm |
| Q2 | P1 是否上 React Router | 否，三态够用；P2 升级 |
| Q3 | 报告存 DB 还是仅文件 | 双写：引擎 results_dir + DB report_json |
| Q4 | SSE 断线 | P1 不重连；P2 Last-Event-ID |
| Q5 | A 股 Phase | P3 AKShare；P1 仅格式提示 |

---

## 9. 测试策略（Superpowers TDD）

- API：pytest — job 状态机、SSE 格式、mock/live 分支、report schema  
- 前端：Vitest — ticker 校验、SSE 解析、Tab 渲染  
- 集成：Playwright — 首页 → 剧场 → 报告（mock 模式）  

---

## 10. 评审检查清单

评审人请确认：

- [ ] 功能范围与分期是否合理  
- [ ] 页面 IA 是否覆盖核心路径  
- [ ] SSE / report JSON 契约是否足够驱动 UI  
- [ ] 非目标是否清晰（不做实盘）  
- [ ] 开放问题默认值是否接受  

**批准后** → 进入 `writing-plans` 更新 Phase 1 Task 列表 → `executing-plans` TDD 实现。

---

## 附录：与现有代码差距

| 项 | 现状 | Spec 目标 |
|----|------|-----------|
| 路由 | App 三态 | P2 React Router |
| SSE 事件 | 简单 message | phase + message + complete |
| Report | Markdown 字符串 | 结构化 sections + decision |
| 引擎 | Mock 为主 | `propagate` + callbacks |
| 页面 | 3 个组件 | 8 页 IA（分阶段） |
