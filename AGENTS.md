# AGENTS.md

本文件供在本仓库工作的 AI Agent 阅读，记录项目约定与常见误区。

## 经验教训：非必要不要 `git clone` 整仓

### 规则

**当用户要求「安装 / 引入」库、工具或 Skill 时，默认不要对整个 GitHub 仓库执行 `git clone`。** 应使用官方或场景对应的安装方式（包管理器、CLI、Cursor 插件/Skill 等）。

### 曾发生的错误

用户提供了 Impeccable 与 three.js 的 GitHub 地址并希望安装使用时，Agent 将完整仓库克隆到工作区根目录（`impeccable/`、`three.js/`），造成：

- 工作区臃肿、与真实项目无关的源码树
- 混淆「依赖安装」与「拉取上游源码」两种意图
- 后续维护与清理成本

### 正确做法（本场景）

| 需求 | 错误做法 | 正确做法 |
|------|----------|----------|
| **Impeccable**（前端 UI 设计 Skill） | `git clone` 仓库到项目里 | `npx impeccable install --providers=cursor --scope=global`（安装为 **Cursor Skill**，不是普通 npm 库） |
| **three.js**（3D 库） | `git clone` three.js 官方仓 | 在**实际使用 three.js 的项目**中执行 `npm install three` |
| **GSAP**（动画） | 重复 clone 或误装 Skill 仓 | Cursor 侧已有 **gsap-skills** 插件；业务项目需要时在项目内 `npm install gsap` |

### 何时适合 `git clone`

- 需要向 upstream **贡献代码**（PR、fork 开发）
- 需要**从源码运行官方示例**且文档明确要求 clone
- 需要**完整源码进行修改、调试或 vendoring**（且用户明确同意）

### 何时不应 `git clone`

- 用户只想在项目中**使用 / 安装**某个库、CLI 或 Cursor Skill
- 目标可通过 `npm` / `pnpm` / `yarn`、`npx`、Cursor 插件市场、Skill 安装命令完成
- 用户给出 GitHub URL 仅作**参考链接**，未要求拉取源码协作

### 执行前自检

1. 用户说的是「安装 / 用上」还是「改仓库 / 提 PR / 跑官方 demo」？
2. 文档或 Skill 是否提供 **install** 命令而非 **clone**？
3. 产物应落在**目标应用项目**的 `package.json` / 全局 Skill 路径，而非在工作区根目录堆满克隆仓。

若已通过 Impeccable 等工具生成 `.cursor/hooks.json` 等配置，**不要因清理误删克隆目录而改动这些合法安装产物**；只删除多余的克隆文件夹本身。
