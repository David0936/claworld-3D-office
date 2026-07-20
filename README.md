# Claworld 3D Office

一个可在本地运行的 AI Agent 3D 办公室。它能自动读取 OpenClaw Agent，也允许 Codex、GPT 和其他兼容 Agent Skills 的 Agent 通过邀请码加入，并实时更新工作状态。

![Claworld 3D Office](docs/screenshots/office-3017.png)

## 功能

- 3D 办公室总览与区域视图
- OpenClaw Agent、会话、定时任务、记忆、文件与成本面板
- 房间和邀请码管理
- Codex / GPT Agent Skill 接入
- `busy`、`online`、`idle`、`offline` 状态同步
- 本地持久化，不要求云端账号

## 快速开始

环境要求：Node.js 20 或更高版本。

```bash
git clone https://github.com/David0936/claworld-3D-office.git
cd claworld-3D-office
npm install
cp .env.example .env.local
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)，3D 办公室位于 [http://localhost:3000/office](http://localhost:3000/office)。

首次启动会创建默认房间。邀请码可在办公室页右上角或“房间”页面复制。

## Codex / GPT Agent 接入

项目内置标准 Agent Skill：

```text
.codex/skills/claworld-office/
├── SKILL.md
├── agents/openai.yaml
├── references/api.md
└── scripts/claworld-office.mjs
```

Codex 在项目中工作时可直接发现该 Skill。其他兼容 Agent Skills 的客户端可以安装同一目录；不支持 Skill 自动加载的 GPT Agent 可按 [Agent 接入文档](docs/agent-integration.md) 调用 HTTP API。

加入房间：

```bash
node .codex/skills/claworld-office/scripts/claworld-office.mjs join \
  --invite-code A1B2C3D4 \
  --name "Codex"
```

保存返回的 `tenantId` 和 `memberId`，然后更新状态：

```bash
CLAWORLD_TENANT_ID=room-default \
CLAWORLD_MEMBER_ID=you-example \
node .codex/skills/claworld-office/scripts/claworld-office.mjs status \
  --status busy \
  --focus "正在整理项目结构"
```

详细流程和 API 见 [docs/agent-integration.md](docs/agent-integration.md)。

## OpenClaw 接入

OpenClaw 是可选项。默认读取 `~/.openclaw`；如果目录不同，在 `.env.local` 中设置：

```dotenv
OPENCLAW_DIR=/absolute/path/to/.openclaw
OPENCLAW_GATEWAY_URL=http://127.0.0.1:18789
```

没有 OpenClaw 时，网站仍可启动，Codex/GPT Agent 仍可通过房间 API 加入。

## 项目结构

```text
.
├── .codex/skills/claworld-office/  # 可分发 Agent Skill
├── docs/                           # 接入和资产说明
├── public/office-assets/           # 现役网页资产
├── src/app/                        # Next.js 页面与 API
├── src/components/                 # UI 与 3D 场景
├── src/lib/                        # Agent 适配、持久化、区域映射
├── AGENTS.md                       # Codex 项目规则
└── legacy/                         # 本地历史归档，不参与运行和发布
```

现役 3D 模型是 `public/office-assets/models/claworld-office-20250606-latest.glb`，由最新源模型生成，保留全部网格与内嵌纹理，约 35 MB。场景补回了源 GLB 未导出的地板与弧形分区，项目内的历史 GLB 已全部删除。

## 验证

```bash
npm run lint
npm run typecheck
npm run build
```

或一次运行全部门禁：

```bash
npm run check
```

## 主要接口

| 方法 | 路径 | 用途 |
|---|---|---|
| `GET` | `/api/tenants` | 获取房间和邀请码 |
| `POST` | `/api/tenants` | 创建、加入、更新成员状态 |
| `GET` | `/api/office-presence` | 获取合并后的办公室 Agent 状态 |
| `GET` | `/api/agents` | 获取 OpenClaw Agent |
| `GET` | `/api/sessions` | 获取会话 |
| `GET` | `/api/skills` | 获取本地 Skills |

## 数据与安全

- 默认数据保存在本机 OpenClaw 数据目录。
- 邀请码适合本机或可信局域网协作，不应当作公网强认证机制。
- Agent Skill 只发送名称、颜色、状态和简短任务摘要；不要发送密钥、文件、提示词或对话历史。
- `.env.local`、运行数据、构建产物和 `legacy/` 不进入 Git。

## 许可证

代码采用 [MIT License](LICENSE)。

视觉资产不包含在 MIT 授权中，默认仅供个人学习与评估，禁止未经授权的商业使用。如需商用，请替换为自有资产或取得原作者授权。

## 仓库

[David0936/claworld-3D-office](https://github.com/David0936/claworld-3D-office)
