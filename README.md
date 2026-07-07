# Trading Analysis Platform

[![GitHub](https://img.shields.io/badge/GitHub-sxpohh%2Ftrading--analysis--platform-blue)](https://github.com/sxpohh/trading-analysis-platform)

基于 [TradingAgents](https://pypi.org/project/tradingagents/) 多智能体引擎的 **A 股 / 港股 / 美股** 智能投研分析平台。TradingAgents 负责多 Agent 协作分析，本仓库 Web 层提供差异化用户体验：实时 Agent 剧场、Markdown 报告、后续 K 线可视化等。

## 产品愿景

- **引擎层**：TradingAgents（Market/News/Social Analyst → Bull/Bear Researcher → Risk Manager）
- **体验层**：自定义 React 前端 — 深色交易风 UI、SSE 流式 Agent 进度、结构化报告展示
- **市场覆盖**：A 股（`.SS` / `.SZ`）、港股（`.HK`）、美股（纯 ticker）
- **部署形态**：MVP 本地运行，monorepo 结构预留 SaaS 扩展（Docker Compose、API 分离）

## 路线图

| 阶段 | 目标 |
|------|------|
| **Phase 1** | MVP：ticker 输入 → SSE Agent 进度 → Markdown 报告（Mock / 真实 LLM） ✅ |
| **Phase 2** | React Router、分析历史、K 线图表、自选股、历史对比 ✅ |
| **Phase 3** | AKShare A 股行情、批量队列、成本面板 ✅ |
| **Phase 4** | 多 ticker 对比、自定义 Agent 配置、移动端适配 |

## 项目结构

```
apps/
├── web/     # Vite + React + TypeScript 前端
└── api/     # FastAPI + TradingAgents 后端
docs/
└── superpowers/   # Superpowers 设计 spec + 实现计划
```

## 开发流程（Superpowers）

1. 阅读 `docs/superpowers/specs/` 设计规格
2. 按 `docs/superpowers/plans/` 实现计划执行（TDD，每 Task 一 commit）
3. 详见 [docs/superpowers/README.md](./docs/superpowers/README.md)

## Windows 本地启动

### 1. 后端 API

```powershell
cd apps\api
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple
copy .env.example .env
# 编辑 .env，填入 DEEPSEEK_API_KEY 等
uvicorn main:app --reload --host 127.0.0.1 --port 8001
```

### 2. 前端 Web

```powershell
cd apps\web
npm install
npm run dev
```

浏览器访问 **http://localhost:5173**（前端），Vite 已将 `/api` 代理至 **:8001**。

> **打不开页面？** 先确认 `npm run dev` 在运行；`:8001` 是 API 不是网站。`npm run dev` 会自动打开浏览器。

### 3. Docker（可选）

```powershell
docker compose up --build
```

## LLM 配置

TradingAgents 支持 **可配置 Provider + 双模型**（`deep_think` 深度推理 + `quick_think` 快速响应）：

| Provider | 环境变量 | 推荐场景 |
|----------|----------|----------|
| DeepSeek | `DEEPSEEK_API_KEY` | **MVP 默认**，性价比高 |
| 通义千问 | `DASHSCOPE_API_KEY` | 国内部署、中文场景 |
| OpenAI | `OPENAI_API_KEY` | 分析质量优先 |
| Anthropic | `ANTHROPIC_API_KEY` | 长文本推理 |

在 `apps/api/.env` 中设置：

```env
LLM_PROVIDER=deepseek
DEEPSEEK_API_KEY=sk-...
DEEP_THINK_MODEL=deepseek-reasoner
QUICK_THINK_MODEL=deepseek-chat
```

未配置 API Key 时，系统自动回退 **中文 Mock 演示报告**，便于 UI 联调。

## API 端点

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/health` | 健康检查 |
| POST | `/analyze` | 提交分析 `{ticker, date}` → `job_id` |
| GET | `/stream/{job_id}` | SSE Agent 事件流 |
| GET | `/jobs` | 分析历史列表（可选 `?ticker=`） |
| GET | `/jobs/{job_id}` | 单条任务摘要 |
| GET | `/market/{ticker}` | K 线行情（可选 `?date=` 分析日标记） |
| GET/POST/DELETE | `/watchlist` | 自选股管理 |
| POST | `/analyze/batch` | 批量分析排队 |
| GET | `/queue` | 活跃任务队列 |
| GET | `/batches/{batch_id}` | 批次任务列表 |
| GET | `/reports/{job_id}` | 获取 Markdown 报告 |

## 技术栈

- **Frontend**: Vite, React 19, TypeScript, three.js, GSAP, lightweight-charts
- **Backend**: FastAPI, sse-starlette, tradingagents (pip)
- **Infra**: Docker Compose（可选）

## 约定

参见根目录 [AGENTS.md](./AGENTS.md) — 依赖安装使用 `pip` / `npm`，**不要** clone 上游 GitHub 仓库。
