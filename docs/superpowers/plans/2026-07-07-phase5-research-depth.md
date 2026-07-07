# Phase 5 执行计划 — 研究深度

> **PRD**: [v2 已批准](../specs/2026-07-07-trading-analysis-platform-prd-v2.md)  
> **主题**: 分析预设、自选快照、决策轨迹

## Task 清单

| Task | PRD ID | 内容 | 状态 |
|------|--------|------|------|
| 1 | DEC-06 | `POST /analyze` 支持 `preset: quick\|standard\|deep` | ✅ |
| 2 | §7.1 | 工作台自选快照（上次信号 + 一键再分析） | ✅ |
| 3 | DEC-04 | 同 ticker 历史决策轨迹 API + 报告页时间线 | ✅ |
| 4 | CNT-05 | 新闻摘要卡（详版 Tab 顶部） | ⏳ |
| 5 | CNT-06 | 基本面指标卡 | ⏳ |
| 6 | HUM-04 | 分析完成浏览器通知 | ⏳ |
| 7 | DEC-05 | 对比页 thesis diff | ⏳ |

## API（本阶段）

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/analyze` | 增加 `preset`（默认 `standard`） |
| GET | `/dashboard` | `watchlist` 含 `last_signal`、`last_job_id` |
| GET | `/tickers/{ticker}/timeline` | 已完成任务 + 信号 + 用户裁决 |

## 预设说明（产品层）

| preset | 说明 | Mock 行为 |
|--------|------|-----------|
| `quick` | 快速扫描，少轮辩论 | 阶段精简、等待更短 |
| `standard` | 默认全流程 | 当前 Mock 行为 |
| `deep` | 深度研究，完整辩论链 | 更多阶段事件 |

Live 模式下 preset 写入 `meta.preset`，引擎参数后续迭代。

## 测试

```bash
cd apps/api && .venv\Scripts\pytest tests/test_phase5.py -v
cd apps/web && npm run build
```
