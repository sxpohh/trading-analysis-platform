# Phase 6 执行计划 — 信任与人性化

> **PRD**: [v2 已批准](../specs/2026-07-07-trading-analysis-platform-prd-v2.md)  
> **主题**: 降低等待焦虑、降低上手门槛、解释置信度

## Task 清单

| Task | PRD ID | 内容 | 状态 |
|------|--------|------|------|
| 1 | HUM-05 | 剧场「离开可续」+ 队列/历史/工作台快捷入口 | ✅ |
| 2 | HUM-06 | 首次 3 步 onboarding 引导 | ✅ |
| 3 | DEC-07 | 置信度悬停解释（证据覆盖、辩论、分歧） | ✅ |

## 验收

- 剧场页可见离开提示与导航链接
- 首次访问弹出 3 步引导，关闭后不再显示（localStorage）
- 报告 Hero 置信度可悬停查看解释文案

## 测试

```bash
cd apps/api && .venv\Scripts\pytest tests/test_insights.py -v
cd apps/web && npm run test && npm run build
```
