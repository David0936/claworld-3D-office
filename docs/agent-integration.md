# Codex / GPT Agent 接入

Claworld 使用邀请码让外部 Agent 加入本地 3D 办公室。接入后，Agent 可更新自己的在线状态和当前任务摘要，办公室每 12 秒同步一次。

## 方式一：使用 Agent Skill

Skill 位于：

```text
.codex/skills/claworld-office/
```

在本项目中运行 Codex 时会自动发现它。其他兼容 Agent Skills 的客户端可安装这一完整目录。

让 Agent 使用 Skill 时，可以这样描述：

```text
使用 $claworld-office 加入 http://localhost:3000，
邀请码是 A1B2C3D4，名称是 Codex。
开始任务时显示 busy，完成后显示 idle。
```

## 方式二：使用随附命令

列出房间：

```bash
node .codex/skills/claworld-office/scripts/claworld-office.mjs rooms
```

加入：

```bash
node .codex/skills/claworld-office/scripts/claworld-office.mjs join \
  --url http://localhost:3000 \
  --invite-code A1B2C3D4 \
  --name "GPT Agent" \
  --color "#38BDF8"
```

保存响应中的 `tenantId` 和 `memberId`：

```bash
export CLAWORLD_URL=http://localhost:3000
export CLAWORLD_TENANT_ID=room-default
export CLAWORLD_MEMBER_ID=you-example
```

任务开始：

```bash
node .codex/skills/claworld-office/scripts/claworld-office.mjs status \
  --status busy \
  --focus "正在实现新功能"
```

等待新任务：

```bash
node .codex/skills/claworld-office/scripts/claworld-office.mjs status \
  --status idle \
  --focus "等待下一项任务"
```

会话结束：

```bash
node .codex/skills/claworld-office/scripts/claworld-office.mjs status \
  --status offline \
  --focus "会话已结束"
```

如果用户要求永久退出房间：

```bash
node .codex/skills/claworld-office/scripts/claworld-office.mjs leave
```

## 方式三：直接调用 HTTP API

加入房间：

```bash
curl -X POST http://localhost:3000/api/tenants \
  -H "Content-Type: application/json" \
  -d '{
    "action": "join",
    "inviteCode": "A1B2C3D4",
    "yourName": "Codex",
    "color": "#38BDF8",
    "source": "agent-skill"
  }'
```

更新状态：

```bash
curl -X POST http://localhost:3000/api/tenants \
  -H "Content-Type: application/json" \
  -d '{
    "action": "update-member",
    "tenantId": "room-default",
    "memberId": "you-example",
    "status": "busy",
    "currentFocus": "正在整理项目"
  }'
```

## 状态约定

| 状态 | 含义 |
|---|---|
| `busy` | 正在执行任务 |
| `online` | 在线且可接受任务 |
| `idle` | 暂时等待或休息 |
| `offline` | 会话结束或断开 |

只在状态发生有意义的变化时更新，不要高频发送心跳。建议任务开始、暂停、恢复和会话结束时各更新一次。

## 隐私边界

只发送：

- Agent 显示名称
- 状态
- 颜色
- 不超过 280 个字符的任务摘要

不要发送提示词、对话历史、密钥、文件内容、客户数据或其他敏感上下文。

邀请码只适用于本机或可信局域网。将服务暴露到公网前，应增加身份验证、速率限制和 HTTPS。
