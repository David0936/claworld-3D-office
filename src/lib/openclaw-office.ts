import fs from "fs";
import path from "path";
import {
  AGENTS_DIR,
  type AgentRuntimeSummary,
  type AgentStatus,
  listRuntimeAgents,
} from "@/lib/openclaw-agents";
import type { ExternalAgentRuntimeSummary } from "@/lib/tenant-store";

export type OfficeZoneId =
  | "command-deck"
  | "content-studio"
  | "research-bay"
  | "outreach-dock"
  | "rest-bay";

interface SessionIndexRecord {
  updatedAt?: number | string;
  status?: string;
  chatType?: string;
  sessionFile?: string;
  deliveryContext?: {
    channel?: string;
  };
}

interface LatestSessionContext {
  key: string;
  updatedAt?: string;
  channel: string;
  chatType: string;
  focusHint?: string;
}

interface OfficeZoneDefinition {
  id: OfficeZoneId;
  label: string;
  description: string;
  accent: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface OfficeAgentPresence extends AgentRuntimeSummary {
  zoneId: OfficeZoneId;
  zoneLabel: string;
  zoneReason: string;
  currentFocus: string;
  channelLabel: string;
  latestSessionKey?: string;
  latestSessionUpdatedAt?: string;
}

export interface OfficeZonePresence {
  id: OfficeZoneId;
  label: string;
  description: string;
  accent: string;
  x: number;
  y: number;
  width: number;
  height: number;
  summary: string;
  activeCount: number;
  agentCount: number;
  agents: OfficeAgentPresence[];
}

export interface OfficePresenceSnapshot {
  generatedAt: string;
  totals: {
    total: number;
    active: number;
    busy: number;
    online: number;
    idle: number;
    offline: number;
  };
  zones: OfficeZonePresence[];
  agents: OfficeAgentPresence[];
}

const STATUS_PRIORITY: Record<AgentStatus, number> = {
  busy: 0,
  online: 1,
  idle: 2,
  offline: 3,
};

const OFFICE_ZONES: OfficeZoneDefinition[] = [
  {
    id: "research-bay",
    label: "研究舱",
    description: "负责市场扫描、信号追踪和深度分析。",
    accent: "#ea81ff",
    x: 28,
    y: 7,
    width: 32,
    height: 31,
  },
  {
    id: "content-studio",
    label: "内容工作室",
    description: "负责内容创作、品牌语调和发布流程。",
    accent: "#ff8b96",
    x: 57,
    y: 13,
    width: 38,
    height: 50,
  },
  {
    id: "command-deck",
    label: "指挥甲板",
    description: "负责策略判断、审批决策和办公室调度。",
    accent: "#2756ff",
    x: 39,
    y: 42,
    width: 29,
    height: 20,
  },
  {
    id: "outreach-dock",
    label: "外联码头",
    description: "负责合作拓展、销售跟进和外部推进。",
    accent: "#48f3ff",
    x: 63,
    y: 62,
    width: 28,
    height: 24,
  },
  {
    id: "rest-bay",
    label: "休整舱",
    description: "离线、排队中或暂时休整的龙虾。",
    accent: "#dbe0ff",
    x: 6,
    y: 47,
    width: 23,
    height: 23,
  },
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
    const numeric = Number(value);
    if (Number.isFinite(numeric) && numeric > 0) {
      return numeric;
    }

    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return undefined;
}

function formatChannelLabel(channel: string, chatType: string): string {
  if (channel === "feishu") {
    return chatType === "group" ? "飞书群聊" : "飞书私聊";
  }

  if (channel === "github") {
    return "GitHub";
  }

  if (channel === "cron") {
    return "自动任务";
  }

  if (channel === "terminal") {
    return "终端";
  }

  return chatType === "group" ? "群组会话" : "直接工作";
}

function readSessionHint(sessionFile?: string): string | undefined {
  if (!sessionFile || !fs.existsSync(sessionFile)) {
    return undefined;
  }

  try {
    const raw = fs.readFileSync(sessionFile, "utf-8");
    const lines = raw.split(/\r?\n/).filter(Boolean).slice(-20).reverse();

    for (const line of lines) {
      const lowered = line.toLowerCase();

      if (/xiaohongshu|小红书/.test(lowered)) return "Analyzing Xiaohongshu performance";
      if (/docx|文档|create_doc|create doc/.test(lowered)) return "Preparing a Feishu doc";
      if (/report|日报|周报/.test(lowered)) return "Drafting reports and summaries";
      if (/competitor|research|geo-search|analysis|分析|搜索/.test(lowered)) return "Researching market signals";
      if (/brand|品牌|campaign|content/.test(lowered)) return "Polishing brand and content work";
      if (/sales|outreach|合作|follow-up|email/.test(lowered)) return "Driving outreach and follow-ups";
      if (/calendar|schedule|meeting|会议|日历/.test(lowered)) return "Coordinating schedule and planning";
      if (/skill|installed|resolving|workspace\\\\skills/.test(lowered)) return "Installing and organizing skills";
      if (/reply|feishu|private message|dm \\||group \\|/.test(lowered)) return "Handling inbound messages";
      if (/image|截图|visual|设计|design/.test(lowered)) return "Reviewing visuals and design material";
    }
  } catch {}

  return undefined;
}

function getLatestSessionContext(agentId: string): LatestSessionContext | undefined {
  const sessionsPath = path.join(AGENTS_DIR, agentId, "sessions", "sessions.json");
  const sessions = safeReadJson<Record<string, SessionIndexRecord>>(sessionsPath, {});

  let latest:
    | {
        key: string;
        updatedAtMs: number;
        sessionFile?: string;
        channel: string;
        chatType: string;
      }
    | undefined;

  for (const [key, record] of Object.entries(sessions)) {
    const updatedAtMs = parseUpdatedAt(record?.updatedAt);
    if (!updatedAtMs) continue;

    if (!latest || updatedAtMs > latest.updatedAtMs) {
      latest = {
        key,
        updatedAtMs,
        sessionFile: record?.sessionFile,
        channel: record?.deliveryContext?.channel || "direct",
        chatType: record?.chatType || "direct",
      };
    }
  }

  if (!latest) {
    return undefined;
  }

  return {
    key: latest.key,
    updatedAt: new Date(latest.updatedAtMs).toISOString(),
    channel: latest.channel,
    chatType: latest.chatType,
    focusHint: readSessionHint(latest.sessionFile),
  };
}

function localizeFocusHint(focusHint: string): string {
  const localized: Record<string, string> = {
    "Analyzing Xiaohongshu performance": "正在分析小红书表现",
    "Preparing a Feishu doc": "正在准备飞书文档",
    "Drafting reports and summaries": "正在撰写日报和总结",
    "Researching market signals": "正在研究市场信号",
    "Polishing brand and content work": "正在打磨品牌与内容",
    "Driving outreach and follow-ups": "正在推进外联与跟进",
    "Coordinating schedule and planning": "正在协调日程和安排",
    "Installing and organizing skills": "正在整理和安装技能",
    "Handling inbound messages": "正在处理消息流",
    "Reviewing visuals and design material": "正在审阅视觉和设计素材",
  };

  return localized[focusHint] || focusHint;
}

function isOutreachAgent(agentId: string): boolean {
  return /brand-outreach|outreach|sales/.test(agentId.toLowerCase());
}

function fallbackFocus(agentId: string, status: AgentStatus): string {
  if (status === "idle" || status === "offline") {
    return status === "idle" ? "正在休整舱待命，等待下一项任务" : "正在休整舱排队或离线待命";
  }

  const loweredId = agentId.toLowerCase();

  if (isOutreachAgent(loweredId)) {
    return "正在推进外联和后续跟进";
  }

  if (/content|writer|brand/.test(loweredId)) {
    return "正在撰写内容和活动文案";
  }

  if (/research|geo/.test(loweredId)) {
    return "正在收集研究信息和市场情报";
  }

  if (/outreach|sales/.test(loweredId)) {
    return "正在推进外联和后续跟进";
  }

  if (/main|captain|ops|strategy|product|hr/.test(loweredId)) {
    return "正在协调策略和办公室节奏";
  }

  return "正在保持任务队列流动";
}

function inferZoneId(agentId: string, status: AgentStatus): OfficeZoneId {
  if (status === "idle" || status === "offline") {
    return "rest-bay";
  }

  const loweredId = agentId.toLowerCase();

  if (isOutreachAgent(loweredId)) {
    return "outreach-dock";
  }

  if (/content|writer|brand/.test(loweredId)) {
    return "content-studio";
  }

  if (/research|geo/.test(loweredId)) {
    return "research-bay";
  }

  if (/main|captain|ops|strategy|product|hr/.test(loweredId)) {
    return "command-deck";
  }

  return "command-deck";
}

function inferZoneReason(zoneId: OfficeZoneId, status: AgentStatus): string {
  if (zoneId === "rest-bay") {
    return status === "idle" ? "任务间隙休整中" : "离线或队列等待中";
  }

  if (zoneId === "command-deck") {
    return "负责高上下文决策与协调";
  }

  if (zoneId === "content-studio") {
    return "负责创意产出和内容制作";
  }

  if (zoneId === "research-bay") {
    return "负责分析、探索和情报采集";
  }

  return "负责外部跟进和关系推进";
}

function compareAgents(a: OfficeAgentPresence, b: OfficeAgentPresence): number {
  const statusDiff = STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status];
  if (statusDiff !== 0) return statusDiff;

  const updatedDiff =
    Date.parse(b.latestSessionUpdatedAt || b.lastActiveAt || "") -
    Date.parse(a.latestSessionUpdatedAt || a.lastActiveAt || "");
  if (Number.isFinite(updatedDiff) && updatedDiff !== 0) return updatedDiff;

  return a.name.localeCompare(b.name);
}

function buildZoneSummary(zone: OfficeZoneDefinition, agents: OfficeAgentPresence[]): string {
  if (agents.length === 0) {
    return zone.id === "rest-bay" ? "当前没有龙虾在这里休整。" : "当前没有龙虾分配到这个区域。";
  }

  const activeCount = agents.filter((agent) => agent.status === "busy" || agent.status === "online").length;
  const lead = agents[0];

  if (zone.id === "rest-bay") {
    return activeCount > 0
      ? `${activeCount} 只龙虾正在休整，同时继续盯着任务队列。`
      : `${agents.length} 只龙虾正在等待下一波任务。`;
  }

  if (activeCount === 0) {
    return `这里有 ${agents.length} 只龙虾驻守，当前比较安静，但随时可以启动。`;
  }

  return `${lead.name} 正在带领${zone.label}，当前有 ${activeCount} 只龙虾处于活跃状态。`;
}

export function getOfficePresenceSnapshot(
  externalAgents: ExternalAgentRuntimeSummary[] = [],
): OfficePresenceSnapshot {
  const runtimeAgents = [...listRuntimeAgents(), ...externalAgents];

  const agents: OfficeAgentPresence[] = runtimeAgents
    .map((agent) => {
      const externalAgent =
        "channelLabel" in agent ? (agent as ExternalAgentRuntimeSummary) : undefined;
      const latestSession = externalAgent ? undefined : getLatestSessionContext(agent.id);
      const zoneId = inferZoneId(agent.id, agent.status);
      const zone = OFFICE_ZONES.find((entry) => entry.id === zoneId) || OFFICE_ZONES[0];
      const externalFocus = externalAgent?.currentFocus;
      const currentFocus = localizeFocusHint(
        externalFocus || latestSession?.focusHint || fallbackFocus(agent.id, agent.status),
      );

      return {
        ...agent,
        zoneId,
        zoneLabel: zone.label,
        zoneReason: inferZoneReason(zoneId, agent.status),
        currentFocus,
        channelLabel: externalAgent
          ? externalAgent.channelLabel
          : formatChannelLabel(latestSession?.channel || "direct", latestSession?.chatType || "direct"),
        latestSessionKey: latestSession?.key,
        latestSessionUpdatedAt: latestSession?.updatedAt,
      };
    })
    .sort(compareAgents);

  const zones = OFFICE_ZONES.map((zone) => {
    const zoneAgents = agents.filter((agent) => agent.zoneId === zone.id).sort(compareAgents);
    const activeCount = zoneAgents.filter((agent) => agent.status === "busy" || agent.status === "online").length;

    return {
      ...zone,
      summary: buildZoneSummary(zone, zoneAgents),
      activeCount,
      agentCount: zoneAgents.length,
      agents: zoneAgents,
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    totals: {
      total: agents.length,
      active: agents.filter((agent) => agent.status === "busy" || agent.status === "online").length,
      busy: agents.filter((agent) => agent.status === "busy").length,
      online: agents.filter((agent) => agent.status === "online").length,
      idle: agents.filter((agent) => agent.status === "idle").length,
      offline: agents.filter((agent) => agent.status === "offline").length,
    },
    zones,
    agents,
  };
}
