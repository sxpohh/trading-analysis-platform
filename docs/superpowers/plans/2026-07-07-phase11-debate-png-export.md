# Phase 11 执行计划 — 辩论时间线 PNG 导出

> **PRD**: [v2 CNT-07 剩余](../specs/2026-07-07-trading-analysis-platform-prd-v2.md)  
> **主题**: 完成导出包第三项 — 辩论时间线 PNG

## Task 清单

| Task | PRD ID | 内容 | 状态 |
|------|--------|------|------|
| 1 | CNT-07 | `debateExport` 纯函数：裁剪、气泡结构、可导出判断 | ✅ |
| 2 | CNT-07 | Canvas 渲染 PNG + `ReportExportMenu`「辩论 PNG」按钮 | ✅ |
| 3 | CNT-07 | `DebateTimeline` 复用同一数据源 | ✅ |

## 实现说明

- 文件名：`{ticker}_{date}_{jobId8}_debate.png`
- 无辩论内容时按钮禁用
- 浅色纸感配色，便于插入文档/幻灯片
- 不新增 npm 依赖（纯 Canvas API）

## 测试

```bash
cd apps/web && npm run test && npm run build
```
