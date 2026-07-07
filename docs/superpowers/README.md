# Superpowers 工作流

本仓库按 [Superpowers](https://github.com/obra/superpowers) 纪律建设。

## 流程

```
brainstorming → design spec → writing-plans → executing-plans (TDD) → commit
```

| 阶段 | 产出 | 路径 |
|------|------|------|
| Brainstorming | 设计规格书 | `specs/YYYY-MM-DD-*-design.md` |
| Writing plans | 实现计划 | `plans/YYYY-MM-DD-*.md` |
| Executing | 代码 + 测试 | `apps/` |
| Commit | 每个 Task 完成后 push | GitHub |

## 当前文档

- **设计规格**: [2026-07-06-trading-analysis-platform-design.md](./specs/2026-07-06-trading-analysis-platform-design.md)
- **Phase 1 计划**: [2026-07-06-phase1-trading-platform.md](./plans/2026-07-06-phase1-trading-platform.md)（✅ 已完成）
- **Phase 3 计划**: [2026-07-07-phase3-trading-platform.md](./plans/2026-07-07-phase3-trading-platform.md)
- **Phase 1 执行状态**: [2026-07-06-phase1-execution-status.md](./plans/2026-07-06-phase1-execution-status.md)
- **对标分析报告**: [2026-07-06-tradingagents-benchmark-analysis.md](./references/2026-07-06-tradingagents-benchmark-analysis.md)

## 评审门禁

1. 设计 spec 需用户批准后再执行计划
2. 计划中的每个 Task 按 TDD：先失败测试 → 实现 → 绿 → commit
