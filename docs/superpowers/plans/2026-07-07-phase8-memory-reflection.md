# Phase 8 执行计划 — 记忆与反思展示

> **PRD**: E-11 BM25 Memory · E-12 Reflection 只读展示

## Task 清单

| Task | 内容 | 状态 |
|------|------|------|
| 1 | API `memory_context`：BM25 命中 + 历史反思教训 | ✅ |
| 2 | 报告侧栏 `MemoryReflectionPanel` 只读展示 | ✅ |

## 测试

```bash
cd apps/api && .venv\Scripts\pytest tests/test_memory_context.py tests/test_phase5.py::test_mock_report_has_section_highlights -v
cd apps/web && npm run build
```
