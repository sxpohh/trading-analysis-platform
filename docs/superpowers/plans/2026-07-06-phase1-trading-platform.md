# Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 MVP 从 Mock 模式升级为真实 TradingAgents 全流程分析，并完善 Agent Theater SSE 与报告结构化展示。

**Architecture:** FastAPI 后台任务调用 `TradingAgentsGraph.propagate()`，通过 callback 将 agent 事件写入 job 队列；前端 SSE 订阅并 GSAP 渲染进度；报告以 JSON sections 存储并 Markdown 渲染。

**Tech Stack:** Python 3.12, FastAPI, tradingagents 0.7, pytest · React 19, Vite, Vitest, GSAP, Impeccable

**Spec:** `docs/superpowers/specs/2026-07-06-trading-analysis-platform-design.md`

---

## Task 1: API 测试基础设施

**Files:**
- Create: `apps/api/tests/__init__.py`
- Create: `apps/api/tests/test_health.py`
- Create: `apps/api/pytest.ini`
- Modify: `apps/api/requirements.txt` — add `pytest`, `httpx`

- [ ] **Step 1: Write failing test**

```python
# apps/api/tests/test_health.py
from fastapi.testclient import TestClient
from main import app

def test_health_returns_ok():
    client = TestClient(app)
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"
```

- [ ] **Step 2: Run test** — `cd apps/api && .venv\Scripts\pytest tests/test_health.py -v`
- [ ] **Step 3: Fix imports if needed**
- [ ] **Step 4: Commit** — `test(api): add health endpoint pytest`

---

## Task 2: 分析任务创建与 Mock SSE 测试

**Files:**
- Create: `apps/api/tests/test_analyze.py`

- [ ] **Step 1: Write failing tests** — POST `/analyze` returns job_id; GET `/reports/{id}` 404 before complete
- [ ] **Step 2: Run tests, ensure pass with existing code**
- [ ] **Step 3: Commit** — `test(api): cover analyze job creation`

---

## Task 3: TradingAgents 真实调用封装

**Files:**
- Modify: `apps/api/services/analyzer.py`
- Create: `apps/api/services/tradingagents_config.py`

- [ ] **Step 1: Write test** — `test_run_analysis_mock_when_no_key` (existing behavior)
- [ ] **Step 2: Write test** — `test_build_config_reads_env` for LLM_PROVIDER
- [ ] **Step 3: Implement `build_tradingagents_config()`** from env vars
- [ ] **Step 4: Implement `run_real_analysis()`** calling `TradingAgentsGraph.propagate()`
- [ ] **Step 5: Wire `run_analysis()`** to branch mock vs real
- [ ] **Step 6: pytest green**
- [ ] **Step 7: Commit** — `feat(api): integrate TradingAgentsGraph when LLM key present`

---

## Task 4: Agent 事件回调 → SSE

**Files:**
- Modify: `apps/api/services/analyzer.py`
- Modify: `apps/api/main.py`

- [ ] **Step 1: Define event schema** — `agent_start`, `agent_done`, `tool_call`, `section`, `error`, `complete`
- [ ] **Step 2: Test event list populated during mock run**
- [ ] **Step 3: Map TradingAgents callbacks to events** (or simulate phases in real run)
- [ ] **Step 4: Commit** — `feat(api): structured SSE agent events`

---

## Task 5: 报告 JSON 结构化

**Files:**
- Create: `apps/api/services/report_schema.py`
- Modify: `apps/api/main.py` — `/reports/{id}` returns JSON + markdown field

- [ ] **Step 1: Test report shape** — sections: analysts, debate, trader, risk, decision
- [ ] **Step 2: Parse TradingAgents output into sections**
- [ ] **Step 3: Commit** — `feat(api): structured report JSON`

---

## Task 6: SQLite 持久化

**Files:**
- Create: `apps/api/services/db.py`
- Create: `apps/api/data/.gitkeep`

- [ ] **Step 1: Test save/load job**
- [ ] **Step 2: Persist on analysis complete**
- [ ] **Step 3: GET `/reports` list endpoint**
- [ ] **Step 4: Commit** — `feat(api): sqlite job persistence`

---

## Task 7: 前端 Vitest + API client 测试

**Files:**
- Create: `apps/web/src/api/client.test.ts`
- Modify: `apps/web/package.json` — vitest

- [ ] **Step 1: Test ticker validation** (`.SS`, `.SZ`, `.HK`, US)
- [ ] **Step 2: Test SSE event parser**
- [ ] **Step 3: Commit** — `test(web): api client and ticker validation`

---

## Task 8: Agent Theater UI（GSAP）

**Files:**
- Modify: `apps/web/src/components/AgentProgress.tsx`

- [ ] **Step 1: Render event timeline from SSE**
- [ ] **Step 2: GSAP enter animations per agent node**
- [ ] **Step 3: Commit** — `feat(web): agent theater with GSAP animations`

---

## Task 9: 报告阅读器增强

**Files:**
- Modify: `apps/web/src/components/ReportViewer.tsx`

- [ ] **Step 1: Tab layout: 摘要 / 分析师 / 辩论 / 决策**
- [ ] **Step 2: Markdown render + 免责声明 footer**
- [ ] **Step 3: Commit** — `feat(web): structured report viewer tabs`

---

## Task 10: Impeccable 设计初始化

**Files:**
- Run: `npx impeccable init` in `apps/web` (or project root per impeccable docs)
- Modify: design tokens / `PRODUCT.md` if generated

- [ ] **Step 1: Init impeccable design context**
- [ ] **Step 2: Apply polish pass to Home + dark theme**
- [ ] **Step 3: Commit** — `style(web): impeccable design init and UI polish`

---

## Task 11: 文档与 README

**Files:**
- Modify: `README.md` — GitHub URL, Superpowers workflow, env setup
- Create: `docs/superpowers/README.md`

- [ ] **Step 1: Document dev workflow**
- [ ] **Step 2: Commit** — `docs: superpowers workflow and setup guide`

---

## 执行顺序与提交纪律

每完成一个 Task（测试绿 + 功能可用）立即 `git push`。禁止跨 Task 大批量未提交改动。

## 下一 Phase（计划完成后另开 plan）

- lightweight-charts K 线
- watchlist
- memory / checkpoint UI
- AKShare A 股数据
