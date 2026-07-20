import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { AGENTS_DIR, listRuntimeAgents } from "@/lib/openclaw-agents";

export const dynamic = "force-dynamic";

export interface Agent {
  id: string;
  name: string;
  emoji: string;
  model: string;
  status: "online" | "busy" | "idle" | "offline";
  createdAt: string;
  tokenUsage: number;
  memoryFiles: string[];
  completedTasks: number;
  soul?: string;
  description?: string;
  avatar?: string;
  color: string;
  lastActiveAt?: string;
  sessionCount?: number;
}

export async function GET() {
  try {
    const agents: Agent[] = listRuntimeAgents().map((agent) => ({
      id: agent.id,
      name: agent.name,
      emoji: "🤖",
      model: agent.model,
      status: agent.status,
      createdAt: agent.createdAt,
      tokenUsage: 0,
      memoryFiles: [],
      completedTasks: agent.completedTasks,
      color: agent.color,
      lastActiveAt: agent.lastActiveAt,
      sessionCount: agent.sessionCount,
    }));

    return NextResponse.json({ agents, total: agents.length });
  } catch (error) {
    return NextResponse.json({ error: String(error), agents: [], total: 0 }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, emoji, model, description, color } = body;

    if (!name) {
      return NextResponse.json({ error: "name is required" }, { status: 400 });
    }

    const id = name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "") + "-" + Date.now().toString(36);
    const agentPath = path.join(AGENTS_DIR, id);
    fs.mkdirSync(agentPath, { recursive: true });

    const agent: Agent = {
      id,
      name,
      emoji: emoji || "🤖",
      model: model || "gpt-4",
      status: "offline",
      createdAt: new Date().toISOString(),
      tokenUsage: 0,
      memoryFiles: [],
      completedTasks: 0,
      description: description || "",
      color: color || "#F5F7FA",
    };

    fs.writeFileSync(path.join(agentPath, "config.json"), JSON.stringify(agent, null, 2));
    fs.writeFileSync(
      path.join(agentPath, "stats.json"),
      JSON.stringify({ tokenUsage: 0, completedTasks: 0 }, null, 2)
    );

    return NextResponse.json({ agent }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
