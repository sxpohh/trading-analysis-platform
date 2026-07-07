# Phase 3 执行计划

> 起始：2026-07-07 · AKShare + 批量队列 + 成本面板

## Task 清单

| Task | 内容 | 状态 |
|------|------|------|
| 1 | AKShare A 股行情适配 `/market` | ✅ |
| 2 | 顺序任务队列 + `POST /analyze/batch` | ✅ |
| 3 | `/queue` 队列页 + 顶栏徽章 | ✅ |
| 4 | 自选股批量分析 | ✅ |
| 5 | 报告成本/耗时面板 (W-11) | ✅ |

## API

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/analyze/batch` | `{ tickers[], date }` 批量排队 |
| GET | `/queue` | 活跃任务 + 统计 |
| GET | `/batches/{id}` | 批次详情 |

## 测试

```bash
cd apps/api && .venv\Scripts\pytest tests/ -v   # 19 passed
cd apps/web && npm run build
```
