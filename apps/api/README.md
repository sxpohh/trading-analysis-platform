# Trading Analysis API

FastAPI 后端，封装 TradingAgents 多智能体分析引擎。

## Windows 环境搭建

### 前置要求

- Python 3.11+（推荐 3.12）
- PowerShell

### 步骤

```powershell
# 1. 进入 api 目录
cd apps\api

# 2. 创建虚拟环境
python -m venv .venv

# 3. 激活虚拟环境
.\.venv\Scripts\Activate.ps1

# 若遇到执行策略限制：
# Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser

# 4. 安装依赖（国内镜像）
pip install -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple

# 5. 配置环境变量
copy .env.example .env
# 用编辑器打开 .env，填入 API Key

# 6. 启动服务
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

验证：访问 http://localhost:8000/health 应返回 `{"status":"ok"}`。

## 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `LLM_PROVIDER` | LLM 提供商 | `deepseek` |
| `DEEPSEEK_API_KEY` | DeepSeek API Key | — |
| `OPENAI_API_KEY` | OpenAI API Key | — |
| `DEEP_THINK_MODEL` | 深度推理模型 | `deepseek-reasoner` |
| `QUICK_THINK_MODEL` | 快速响应模型 | `deepseek-chat` |
| `API_KEY` | 保护写操作与敏感读；未设置时开发模式放行 | — |
| `RATE_LIMIT_PER_MINUTE` | 分析/回测/分享等端点每 IP 每分钟上限 | `30` |

## Mock 模式

未配置有效 API Key 时，`services/analyzer.py` 自动输出中文演示报告并通过 SSE 推送模拟 Agent 事件，无需 LLM 即可联调前端。

## 目录结构

```
apps/api/
├── main.py              # FastAPI 入口
├── services/
│   └── analyzer.py      # TradingAgents 封装
├── requirements.txt
├── .env.example
└── Dockerfile
```
