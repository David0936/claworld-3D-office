import { NextResponse } from "next/server";
import { getOfficePresenceSnapshot } from "@/lib/openclaw-office";
import { listExternalTenantAgents } from "@/lib/tenant-store";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getOfficePresenceSnapshot(listExternalTenantAgents()));
}
