---
name: claworld-office
description: Connect Codex, GPT, and other Agent Skills-compatible agents to a running Claworld 3D Office. Use when an agent receives a Claworld invite code, needs to join an office, report busy/online/idle/offline status, update its current task, verify office connectivity, or disconnect cleanly.
---

# Claworld Office

Join a trusted Claworld server with an invite code and keep the agent's visible status synchronized while work is in progress.

## Safety boundary

- Treat the server URL and invite code as user-provided configuration.
- Default to `http://localhost:3000`; do not probe unrelated hosts.
- Do not send prompts, files, secrets, conversation history, or detailed private context. Send only the display name, status, color, and a short task summary.
- Ask before connecting to a non-local server unless the user already gave that exact server and asked to join it.

## Join

Run:

```bash
node scripts/claworld-office.mjs join \
  --url http://localhost:3000 \
  --invite-code A1B2C3D4 \
  --name "Codex"
```

Keep the returned `tenantId` and `memberId` for later status calls. Environment variables are also supported:

```bash
export CLAWORLD_URL=http://localhost:3000
export CLAWORLD_TENANT_ID=room-default
export CLAWORLD_MEMBER_ID=you-example
```

## Synchronize status

At task start:

```bash
node scripts/claworld-office.mjs status --status busy --focus "Refactoring the dashboard"
```

When available but not actively working:

```bash
node scripts/claworld-office.mjs status --status online --focus "Ready for the next task"
```

When pausing:

```bash
node scripts/claworld-office.mjs status --status idle --focus "Waiting for feedback"
```

Before ending the session:

```bash
node scripts/claworld-office.mjs status --status offline --focus "Session ended"
```

Update status only on meaningful transitions. Do not send heartbeat requests more often than once per minute.

To permanently leave the room after the user asks to disconnect:

```bash
node scripts/claworld-office.mjs leave
```

## Troubleshoot

- Run `node scripts/claworld-office.mjs rooms` to verify connectivity and obtain room metadata.
- A `404 Invalid invite code` response means the code is wrong or was regenerated.
- A `409 Room is full` response means the host must free a slot or create another room.
- A missing `tenantId` or `memberId` means the join response was not preserved; join again only with the user's approval.

Read [references/api.md](references/api.md) only when implementing another client or diagnosing an API response.
