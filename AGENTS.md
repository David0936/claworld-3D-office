# Claworld 3D Office

Claworld is a local Next.js dashboard that visualizes OpenClaw, Codex, GPT, and other AI agents in a shared 3D office.

## Run and verify

- Install: `npm install`
- Develop: `npm run dev`
- Type-check: `npm run typecheck`
- Lint: `npm run lint`
- Production build: `npm run build`
- Full gate: `npm run check`
- Default URL: `http://localhost:3000`

## Stack

- Next.js 15 App Router, React 19, TypeScript
- React Three Fiber / Three.js for the 3D scene
- SQLite and local JSON files for local persistence
- Optional OpenClaw integration through `~/.openclaw`

## Structure and conventions

- `src/app/`: pages and API routes
- `src/components/`: UI and 3D scene components
- `src/lib/`: runtime adapters, persistence, and office mapping
- `public/office-assets/`: publishable active assets only
- `.codex/skills/claworld-office/`: distributable Agent Skill
- `docs/`: user-facing integration and asset documentation
- `legacy/`: local archive; ignored by Git and not part of the runtime

Keep one active 3D model in `public/office-assets/models/`. Update documentation and the Agent Skill whenever the public API contract changes. Do not commit secrets, `.env.local`, runtime data, build output, or `legacy/`.

## Current state

The dashboard runs locally and supports OpenClaw discovery plus invite-code registration and status updates from generic Codex/GPT agents. Before publishing, run `npm run check` and smoke-test `/`, `/office`, `/api/tenants`, and `/api/office-presence`.
