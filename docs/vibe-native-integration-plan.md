# Vibe-Trading 原生 UI 融合实施计划

> 共识版本：2026-07-08  
> 目标：全部功能以 **03question 原生 UI** 呈现，Vibe 仅作侧车 API；不出现官方 Vibe 页面。  
> 排除：券商实盘 UI、IM 通道、Shell/写文件工具。

---

## 1. 架构

```
apps/web（统一 UI）
  ├── /login /register
  ├── /research/*（原生页面）
  └── /api/* → apps/api:8001（用户、任务、报告、Vibe BFF）
       ├── /research/sessions（user_id ↔ vibe_session_id 映射）
       └── /vibe/* → VIBE_API_URL（服务端持钥，JWT 鉴权 + 会话归属校验）

vibe-trading serve :8899（侧车，不暴露给浏览器）
```

**原则**

- 不 clone Vibe 源码进 monorepo
- 不重写 Vibe Agent/回测引擎，只重写 UI 壳
- TradingAgents 分析流与研究台并行

---

## 2. 路由表

| 路径 | 页面 | Phase | Vibe API |
|------|------|-------|----------|
| `/research/agent` | Agent 对话 | 1 | sessions, messages, events |
| `/research/swarm` | 联队模式 | 2 | swarm/* |
| `/research/alpha` | 因子库 | 3 | alpha/* |
| `/research/runs` | 运行记录 | 2 | GET /runs |
| `/research/runs/:id` | Run 详情 | 2 | GET /runs/{id} |
| `/research/compare` | 对比 | 2 | compare |
| `/research/correlation` | 相关性 | 2 | correlation |
| `/research/shadow` | 交易复盘 | 3 | upload + shadow |
| `/research/scheduled` | 定时任务 | 4 | scheduled-runs |
| `/settings/research` | 研究引擎设置 | 4 | settings/llm, data-sources |

**深链**：`/report/:id` →「继续研究」→ `/research/agent?ticker=600519.SH`

---

## 3. 用户隔离

| 层 | 实现 |
|----|------|
| 账号 | `users` 表 + JWT（`services/auth.py`） |
| 会话映射 | `research_sessions(user_id, vibe_session_id, title)` |
| Vibe 侧车 | 单机进程；Phase 1 靠映射表隔离「我的会话列表」 |
| Phase 2+ | 每用户 workspace 目录或 BFF 代调 |

---

## 4. 阶段划分

### Phase 1 — 基础设施 + Agent 原生页 ✅

- [x] JWT、研究台壳子、Agent 页、ticker 深链、侧栏登录

### Phase 2 — Runs / Swarm / Compare / Correlation ✅

- [x] `vibeClient` 扩展 runs / swarm / correlation
- [x] `/research/swarm` 联队预设 + SSE + 任务进度
- [x] `/research/runs` + `/research/runs/:runId` 详情与权益曲线
- [x] `/research/compare` 双 Run 指标对比
- [x] `/research/correlation` 相关性热力图

### Phase 3 — Alpha Zoo + Shadow ✅

- [x] 因子浏览、bench 流式进度、对比
- [x] Shadow Account 上传与报告

### Phase 4 — Settings + Scheduled ✅

- [x] `/settings/research` LLM 与数据源配置
- [x] `/research/scheduled` 定时研究任务 CRUD
- [ ] Docker Compose 侧车、生产反代（运维）

---

## 5. 环境变量

### apps/api/.env

```env
JWT_SECRET_KEY=change-me-in-production
JWT_EXPIRE_HOURS=168
VIBE_API_URL=http://127.0.0.1:8899
```

### apps/web/.env

```env
# 可选：未登录时兼容旧 API_KEY 模式（推荐登录后使用 JWT）
VITE_API_KEY=
```

侧车密钥仅配置在 `apps/api/.env` 的 `VIBE_API_AUTH_KEY`，**不要**写入前端 `VITE_*`。

### 启动顺序（本地开发）

```powershell
# 1. API
cd apps/api
uvicorn main:app --host 127.0.0.1 --port 8001 --reload

# 2. Vibe 侧车（需已安装 vibe-trading-ai + 前端 dist 已 build）
cd d:\AiStudy\vibe-trading-runtime
vibe-trading serve --port 8899 --host 127.0.0.1

# 3. Web
cd apps/web
npm run dev
```

可选 Docker 侧车：`docker compose -f docker-compose.vibe.yml up -d`

---

## 6. 关键文件索引

```
apps/api/
  services/auth.py          # JWT
  services/db.py            # users, research_sessions
  main.py                   # /auth/*, /research/sessions
  tests/test_auth.py

apps/web/src/
  api/vibeClient.ts         # Vibe REST + SSE
  api/auth.ts               # 登录与 session 映射
  layouts/ResearchLayout.tsx
  pages/research/ResearchAgentPage.tsx
  components/AuthSidebarFooter.tsx
  components/ProtectedRoute.tsx
  contexts/AuthContext.tsx
  config/research-nav.ts
```

---

## 7. Phase 1 验收清单

1. [ ] 用户可注册、登录、退出
2. [ ] 未登录访问 `/research/*` → `/login`，登录后回跳
3. [ ] Agent 页显示 Vibe 在线状态；离线有提示
4. [ ] 可新建会话、发消息、收 SSE、停止运行
5. [ ] 报告页「继续研究」带 ticker 自动发起首条 prompt
6. [ ] 全程无 iframe、无官方 Vibe UI

---

## 8. 风险与缓解

| 风险 | 缓解 |
|------|------|
| Vibe SSE 事件形态复杂 | Phase 1 先 message/tool 行；Phase 2 接 ToolOutputView |
| 多用户 vs Vibe 单租户 | 映射表 + Phase 2 workspace |
| 系统环境变量覆盖 DEEPSEEK_KEY | 启动脚本显式注入；文档说明清理 Windows 用户 env |
| PyPI 包无 bundled frontend | 侧车需单独 build `frontend/dist` 或 Docker |

---

## 9. 工期参考（全量原生，不含券商/IM）

| Phase | 内容 | 粗估 |
|-------|------|------|
| 1 | 登录 + Agent | 1–2 周（当前） |
| 2 | Swarm + Runs + Compare | 2–3 周 |
| 3 | Alpha + Shadow | 2–3 周 |
| 4 | Settings + Scheduled + 生产 | 1–2 周 |
