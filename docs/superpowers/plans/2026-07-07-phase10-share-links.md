# Phase 10 执行计划 — 分享只读链接 (W-14)

> **PRD**: 报告/回测只读外链

## Task 清单

| Task | 内容 | 状态 |
|------|------|------|
| 1 | `share_links` 表 + 创建/解析 API | ✅ |
| 2 | 公开页 `/s/:token` 只读展示 | ✅ |
| 3 | 报告/回测页「复制分享链接」 | ✅ |

## 测试

```bash
cd apps/api && .venv\Scripts\pytest tests/test_share_api.py -v
cd apps/web && npm run build
```
