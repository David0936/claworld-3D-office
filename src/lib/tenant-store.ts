import { randomBytes } from "crypto";
import fs from "fs";
import path from "path";
import {
  TENANTS_DIR,
  listRuntimeAgents,
  type AgentRuntimeSummary,
  type AgentStatus,
} from "@/lib/openclaw-agents";

const TENANTS_INDEX_PATH = path.join(TENANTS_DIR, "index.json");
const DEFAULT_TENANT_ID = "room-default";

export interface TenantMember {
  id: string;
  name: string;
  email?: string;
  role: "owner" | "admin" | "member" | "viewer";
  joinedAt: string;
  updatedAt?: string;
  status: AgentStatus;
  currentFocus?: string;
  avatar?: string;
  color: string;
  source?: "openclaw" | "agent-skill" | "manual";
  isYou?: boolean;
}

export interface TenantRoom {
  id: string;
  name: string;
  description?: string;
  inviteCode: string;
  createdAt: string;
  createdBy: string;
  members: TenantMember[];
  maxMembers: number;
  isPublic: boolean;
  currentSkin: string;
}

export interface ExternalAgentRuntimeSummary extends AgentRuntimeSummary {
  currentFocus?: string;
  channelLabel: string;
}

export const AGENT_STATUSES = new Set<AgentStatus>(["online", "busy", "idle", "offline"]);

export function loadTenants(): Record<string, TenantRoom> {
  if (!fs.existsSync(TENANTS_DIR)) {
    fs.mkdirSync(TENANTS_DIR, { recursive: true });
    return {};
  }

  try {
    if (fs.existsSync(TENANTS_INDEX_PATH)) {
      return JSON.parse(fs.readFileSync(TENANTS_INDEX_PATH, "utf-8")) as Record<string, TenantRoom>;
    }
  } catch {}

  return {};
}

export function saveTenants(tenants: Record<string, TenantRoom>) {
  if (!fs.existsSync(TENANTS_DIR)) {
    fs.mkdirSync(TENANTS_DIR, { recursive: true });
  }

  fs.writeFileSync(TENANTS_INDEX_PATH, JSON.stringify(tenants, null, 2));
}

export function generateInviteCode(): string {
  return randomBytes(4).toString("hex").toUpperCase();
}

function getDefaultRoomName(): string {
  const baseName =
    process.env.NEXT_PUBLIC_COMPANY_NAME?.trim() ||
    process.env.NEXT_PUBLIC_APP_TITLE?.trim() ||
    "Claworld";

  return /office/i.test(baseName) ? baseName : `${baseName} Office`;
}

function buildDefaultMembers(): TenantMember[] {
  const agents = listRuntimeAgents();
  const now = new Date().toISOString();

  if (agents.length === 0) {
    return [
      {
        id: "agent-main",
        name: process.env.NEXT_PUBLIC_AGENT_NAME?.trim() || "main",
        role: "owner",
        joinedAt: now,
        updatedAt: now,
        status: "offline",
        color: "#F5F7FA",
        source: "openclaw",
        isYou: true,
      },
    ];
  }

  const owner = agents.find((agent) => agent.id === "main") || agents[0];
  const otherMembers = agents.filter((agent) => agent.id !== owner.id).slice(0, 7);

  return [owner, ...otherMembers].map((agent, index) => ({
    id: `agent-${agent.id}`,
    name: agent.name,
    role: index === 0 ? "owner" : "member",
    joinedAt: agent.lastActiveAt || agent.createdAt || now,
    updatedAt: agent.lastActiveAt || now,
    status: agent.status,
    color: agent.color,
    source: "openclaw",
    isYou: index === 0,
  }));
}

function createDefaultTenantRoom(): TenantRoom {
  const members = buildDefaultMembers();
  const owner = members[0];

  return {
    id: DEFAULT_TENANT_ID,
    name: getDefaultRoomName(),
    description: "Local office for OpenClaw, Codex, and GPT agents.",
    inviteCode: generateInviteCode(),
    createdAt: new Date().toISOString(),
    createdBy: owner?.name || "main",
    members,
    maxMembers: 8,
    isPublic: false,
    currentSkin: "default",
  };
}

export function ensureDefaultTenantRoom(
  tenants: Record<string, TenantRoom>,
): Record<string, TenantRoom> {
  if (Object.keys(tenants).length > 0) {
    return tenants;
  }

  const defaultRoom = createDefaultTenantRoom();
  const nextTenants = { [defaultRoom.id]: defaultRoom };
  saveTenants(nextTenants);
  return nextTenants;
}

export function listExternalTenantAgents(): ExternalAgentRuntimeSummary[] {
  const tenants = ensureDefaultTenantRoom(loadTenants());
  const seen = new Set<string>();
  const agents: ExternalAgentRuntimeSummary[] = [];

  for (const tenant of Object.values(tenants)) {
    for (const member of tenant.members) {
      if (member.source === "openclaw" || member.id.startsWith("agent-")) {
        continue;
      }

      const key = `${tenant.id}:${member.id}`;
      if (seen.has(key)) continue;
      seen.add(key);

      agents.push({
        id: `tenant-${tenant.id}-${member.id}`,
        name: member.name,
        model: member.source === "agent-skill" ? "codex-or-gpt" : "external-agent",
        status: member.status,
        createdAt: member.joinedAt,
        completedTasks: 0,
        sessionCount: 0,
        lastActiveAt: member.updatedAt || member.joinedAt,
        color: member.color,
        currentFocus: member.currentFocus,
        channelLabel: member.source === "agent-skill" ? "Agent Skill" : "房间成员",
      });
    }
  }

  return agents;
}
