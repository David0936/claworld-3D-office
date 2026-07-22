import fs from "fs";
import os from "os";
import path from "path";

export type AgentStatus = "online" | "busy" | "idle" | "offline";

interface OpenClawAgentDefinition {
  id: string;
  name?: string;
  model?: string;
}

interface OpenClawConfig {
  agents?: {
    defaults?: {
      model?: {
        primary?: string;
      };
    };
    list?: OpenClawAgentDefinition[];
  };
}

interface SessionRecord {
  updatedAt?: number | string;
  status?: string;
}

interface AgentActivity {
  sessionCount: number;
  lastActiveMs?: number;
  lastActiveAt?: string;
  hasRunningSession: boolean;
}

export interface AgentRuntimeSummary {
  id: string;
  name: string;
  model: string;
  status: AgentStatus;
  createdAt: string;
  completedTasks: number;
  sessionCount: number;
  lastActiveAt?: string;
  color: string;
}

export const OPENCLAW_DIR = process.env.OPENCLAW_DIR || path.join(os.homedir(), ".openclaw");
export const AGENTS_DIR = path.join(OPENCLAW_DIR, "agents");
export const TENANTS_DIR = path.join(OPENCLAW_DIR, "tenants");

const OPENCLAW_CONFIG_PATH = path.join(OPENCLAW_DIR, "openclaw.json");
const BUSY_WINDOW_MS = 15 * 60 * 1000;
const ONLINE_WINDOW_MS = 36 * 60 * 60 * 1000;
const IDLE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

const STATUS_PRIORITY: Record<AgentStatus, number> = {
  busy: 0,
  online: 1,
  idle: 2,
  offline: 3,
};

const RUNNING_SESSION_STATUSES = new Set([
  "running",
  "working",
  "busy",
  "active",
  "streaming",
  "queued",
  "pending",
]);

const AGENT_COLORS = [
  "#F5F7FA",
  "#E6E9EE",
  "#D7DCE3",
  "#C7CDD5",
  "#B7BFC8",
  "#A8B0BA",
  "#98A2AD",
  "#89949F",
];

function safeReadJson<T>(filePath: string, fallback: T): T {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
    }
  } catch {}
  return fallback;
}

function parseUpdatedAt(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return undefined;

    const numeric = Number(trimmed);
    if (Number.isFinite(numeric) && numeric > 0) {
      return numeric;
    }

    const parsed = Date.parse(trimmed);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return undefined;
}

function hashString(input: string): number {
  let hash = 0;
  for (const char of input) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return hash;
}

function getAgentColor(agentId: string): string {
  return AGENT_COLORS[hashString(agentId) % AGENT_COLORS.length];
}

function getAgentCreatedAt(agentId: string): string {
  try {
    const agentPath = path.join(AGENTS_DIR, agentId);
    const stat = fs.statSync(agentPath);
    return new Date(stat.birthtimeMs || stat.ctimeMs || stat.mtimeMs).toISOString();
  } catch {
    return new Date().toISOString();
  }
}

function getAgentActivity(agentId: string): AgentActivity {
  const sessionsPath = path.join(AGENTS_DIR, agentId, "sessions", "sessions.json");
  const sessions = safeReadJson<Record<string, SessionRecord>>(sessionsPath, {});

  let sessionCount = 0;
  let lastActiveMs: number | undefined;
  let hasRunningSession = false;

  for (const rawSession of Object.values(sessions)) {
    sessionCount += 1;
    const updatedAtMs = parseUpdatedAt(rawSession?.updatedAt);
    if (updatedAtMs && (!lastActiveMs || updatedAtMs > lastActiveMs)) {
      lastActiveMs = updatedAtMs;
    }

    const status = typeof rawSession?.status === "string" ? rawSession.status.toLowerCase() : "";
    if (RUNNING_SESSION_STATUSES.has(status)) {
      hasRunningSession = true;
    }
  }

  return {
    sessionCount,
    lastActiveMs,
    lastActiveAt: lastActiveMs ? new Date(lastActiveMs).toISOString() : undefined,
    hasRunningSession,
  };
}

export function inferAgentStatus(activity: AgentActivity): AgentStatus {
  if (!activity.lastActiveMs || activity.sessionCount === 0) {
    return "offline";
  }

  const ageMs = Date.now() - activity.lastActiveMs;

  if ((activity.hasRunningSession && ageMs <= ONLINE_WINDOW_MS) || ageMs <= BUSY_WINDOW_MS) {
    return "busy";
  }

  if (ageMs <= ONLINE_WINDOW_MS) {
    return "online";
  }

  if (ageMs <= IDLE_WINDOW_MS) {
    return "idle";
  }

  return "offline";
}

function loadConfiguredAgents(): { definitions: Map<string, OpenClawAgentDefinition>; defaultModel: string } {
  const config = safeReadJson<OpenClawConfig>(OPENCLAW_CONFIG_PATH, {});
  const definitions = new Map<string, OpenClawAgentDefinition>();

  for (const entry of config.agents?.list || []) {
    if (entry?.id) {
      definitions.set(entry.id, entry);
    }
  }

  return {
    definitions,
    defaultModel: config.agents?.defaults?.model?.primary || "unknown",
  };
}

export function listRuntimeAgents(): AgentRuntimeSummary[] {
  const { definitions, defaultModel } = loadConfiguredAgents();
  const agentIds = new Set<string>(definitions.keys());

  if (fs.existsSync(AGENTS_DIR)) {
    for (const entry of fs.readdirSync(AGENTS_DIR, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        agentIds.add(entry.name);
      }
    }
  }

  const mainDisplayName = process.env.NEXT_PUBLIC_AGENT_NAME?.trim() || "main";

  const agents = Array.from(agentIds).map((agentId) => {
    const definition = definitions.get(agentId);
    const activity = getAgentActivity(agentId);

    return {
      id: agentId,
      name: definition?.name || (agentId === "main" ? mainDisplayName : agentId),
      model: definition?.model || defaultModel,
      status: inferAgentStatus(activity),
      createdAt: getAgentCreatedAt(agentId),
      completedTasks: activity.sessionCount,
      sessionCount: activity.sessionCount,
      lastActiveAt: activity.lastActiveAt,
      color: getAgentColor(agentId),
    };
  });

  agents.sort((a, b) => {
    const statusDiff = STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status];
    if (statusDiff !== 0) return statusDiff;

    const activityDiff = Date.parse(b.lastActiveAt || "") - Date.parse(a.lastActiveAt || "");
    if (Number.isFinite(activityDiff) && activityDiff !== 0) return activityDiff;

    if (a.id === "main" && b.id !== "main") return -1;
    if (b.id === "main" && a.id !== "main") return 1;

    return a.name.localeCompare(b.name);
  });

  return agents;
}
