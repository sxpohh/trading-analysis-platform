# Phase 9 执行计划 — 回测只读页 (E-13)

> **引擎**: TradingAgents `Backtester` · 默认 `dry_run` 快速演示

## Task 清单

| Task | 内容 | 状态 |
|------|------|------|
| 1 | SQLite `backtests` 表 + 异步运行 harness | ✅ |
| 2 | API `POST/GET /backtests` | ✅ |
| 3 | 前端回测列表 + 详情只读页 | ✅ |

## 测试

```bash
cd apps/api && .venv\Scripts\pytest tests/test_backtest_api.py -v
cd apps/web && npm run build
```
