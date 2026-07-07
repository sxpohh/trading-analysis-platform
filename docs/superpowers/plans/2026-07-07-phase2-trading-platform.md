# Phase 2 执行计划

> 起始：2026-07-07 · 承接已完成的 Phase 1

## 目标

按 [设计规格 §3](./specs/2026-07-06-trading-analysis-platform-design.md) 交付 P2 体验层能力。

## Task 清单

| Task | 内容 | 状态 |
|------|------|------|
| 1 | React Router + 顶栏导航 | ✅ |
| 2 | `/history` 分析历史页 + `GET /jobs` | ✅ |
| 3 | `/report/:jobId` 深链报告 | ✅ |
| 4 | K 线图表（lightweight-charts） | ⏳ |
| 5 | 自选股 watchlist | ⏳ |
| 6 | 历史对比 `/history/compare` | ⏳ |

## 路由

| 路径 | 页面 |
|------|------|
| `/` | 首页 · 发起分析 |
| `/run/:jobId` | Agent 剧场 · SSE 进度 |
| `/report/:jobId` | 结构化报告 |
| `/history` | 分析历史列表 |

## 测试

```bash
cd apps/api && .venv\Scripts\pytest tests/ -v
cd apps/web && npm run test && npm run build
```
