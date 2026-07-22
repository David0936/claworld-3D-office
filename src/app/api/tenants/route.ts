import { NextRequest, NextResponse } from "next/server";
import {
  AGENT_STATUSES,
  ensureDefaultTenantRoom,
  generateInviteCode,
  loadTenants,
  saveTenants,
  type TenantMember,
  type TenantRoom,
} from "@/lib/tenant-store";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tenantId = searchParams.get("id");
  const tenants = ensureDefaultTenantRoom(loadTenants());

  if (tenantId) {
    const tenant = tenants[tenantId];
    if (!tenant) return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
    return NextResponse.json({ tenant });
  }

  return NextResponse.json({ tenants: Object.values(tenants), total: Object.keys(tenants).length });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const action: string = body.action || body._action || "create";
  const tenants = loadTenants();

  if (action === "create") {
    const { name, description, yourName } = body;
    if (!name || !yourName) {
      return NextResponse.json({ error: "name and yourName are required" }, { status: 400 });
    }

    const id = "room-" + Date.now().toString(36);
    const inviteCode = generateInviteCode();

    const tenant: TenantRoom = {
      id,
      name,
      description: description || "",
      inviteCode,
      createdAt: new Date().toISOString(),
      createdBy: yourName,
      members: [
        {
          id: "you-" + Date.now().toString(36),
          name: yourName,
          role: "owner",
          joinedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          status: "online",
          color: body.color || "#F5F7FA",
          source: "manual",
          isYou: true,
        },
      ],
      maxMembers: 8,
      isPublic: false,
      currentSkin: "default",
    };

    tenants[id] = tenant;
    saveTenants(tenants);
    return NextResponse.json({ tenant, inviteCode }, { status: 201 });
  }

  if (action === "join") {
    const { inviteCode, yourName, color } = body;
    if (!inviteCode || !yourName) {
      return NextResponse.json({ error: "inviteCode and yourName are required" }, { status: 400 });
    }

    const tenant = Object.values(tenants).find((item) => item.inviteCode === inviteCode.toUpperCase());
    if (!tenant) {
      return NextResponse.json({ error: "Invalid invite code" }, { status: 404 });
    }
    if (tenant.members.length >= tenant.maxMembers) {
      return NextResponse.json({ error: "Room is full" }, { status: 409 });
    }

    const newMember: TenantMember = {
      id: "you-" + Date.now().toString(36),
      name: yourName,
      role: "member",
      joinedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: "online",
      color: color || "#D6D9DF",
      source: body.source === "agent-skill" ? "agent-skill" : "manual",
      isYou: true,
    };

    tenant.members = tenant.members.map((member) => ({ ...member, isYou: false }));
    tenant.members.push(newMember);
    saveTenants(tenants);

    return NextResponse.json({ tenant });
  }

  if (action === "update") {
    const { tenantId, ...updates } = body;
    const tenant = tenants[tenantId];
    if (!tenant) return NextResponse.json({ error: "Tenant not found" }, { status: 404 });

    Object.assign(tenant, updates);
    saveTenants(tenants);
    return NextResponse.json({ tenant });
  }

  if (action === "regenerate-code") {
    const { tenantId } = body;
    const tenant = tenants[tenantId];
    if (!tenant) return NextResponse.json({ error: "Tenant not found" }, { status: 404 });

    tenant.inviteCode = generateInviteCode();
    saveTenants(tenants);
    return NextResponse.json({ inviteCode: tenant.inviteCode });
  }

  if (action === "update-member") {
    const { tenantId, memberId, status, currentFocus } = body;
    const tenant = tenants[tenantId];
    if (!tenant) return NextResponse.json({ error: "Tenant not found" }, { status: 404 });

    const member = tenant.members.find((item) => item.id === memberId);
    if (!member) return NextResponse.json({ error: "Member not found" }, { status: 404 });
    if (!AGENT_STATUSES.has(status)) {
      return NextResponse.json(
        { error: "status must be one of: online, busy, idle, offline" },
        { status: 400 },
      );
    }

    member.status = status;
    member.currentFocus =
      typeof currentFocus === "string" ? currentFocus.trim().slice(0, 280) : member.currentFocus;
    member.updatedAt = new Date().toISOString();
    saveTenants(tenants);

    return NextResponse.json({ tenantId: tenant.id, member });
  }

  if (action === "leave") {
    const { tenantId, memberId } = body;
    const tenant = tenants[tenantId];
    if (!tenant) return NextResponse.json({ error: "Tenant not found" }, { status: 404 });

    const memberIndex = tenant.members.findIndex((item) => item.id === memberId);
    if (memberIndex === -1) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    const member = tenant.members[memberIndex];
    if (member.role === "owner" || member.source === "openclaw") {
      return NextResponse.json({ error: "Owner and OpenClaw members cannot leave via this action" }, { status: 403 });
    }

    tenant.members.splice(memberIndex, 1);
    saveTenants(tenants);
    return NextResponse.json({ left: true, tenantId: tenant.id, memberId: member.id });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
