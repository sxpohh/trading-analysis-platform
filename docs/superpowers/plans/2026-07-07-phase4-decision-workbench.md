# Phase 4 执行计划 — 决策工作台

> **PRD**: [v2 已批准](../specs/2026-07-07-trading-analysis-platform-prd-v2.md)  
> **主题**: 让报告有用、让用户能裁决

## Task 清单

| Task | PRD ID | 内容 | 状态 |
|------|--------|------|------|
| 1 | DEC-03 | 用户裁决 API + SQLite | ✅ |
| 2 | CNT-02 | report `insights` 结构化 | ✅ |
| 3 | UI-02 | Hero Decision + 证据卡 + 辩论时间线 | ✅ |
| 4 | DEC-02 | 现价对照条 | ✅ |
| 5 | HUM-03 | 简/详报告模式 | ✅ |
| 6 | §7.1 | 工作台 `/` | ✅ |
| 7 | HUM-01 | 剧场 ETA + 离开提示 | ✅ |
| 8 | HUM-02 | 错误翻译层 | ✅ |
| 9 | CNT-03 | K 线目标/止损线 | ✅ |

## 测试

```bash
cd apps/api && .venv\Scripts\pytest tests/ -v
cd apps/web && npm run build
```
