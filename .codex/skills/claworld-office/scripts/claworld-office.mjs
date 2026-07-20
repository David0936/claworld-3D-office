#!/usr/bin/env node

const args = process.argv.slice(2);
const command = args.shift();

function option(name, fallback) {
  const index = args.indexOf(`--${name}`);
  if (index === -1) return fallback;
  return args[index + 1];
}

function requireValue(name, value) {
  if (!value) {
    throw new Error(`Missing --${name} (or its CLAWORLD_* environment variable).`);
  }
  return value;
}

function baseUrl() {
  return (option("url", process.env.CLAWORLD_URL) || "http://localhost:3000").replace(/\/+$/, "");
}

async function request(path, init) {
  const response = await fetch(`${baseUrl()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(`${response.status} ${payload.error || response.statusText}`);
  }

  return payload;
}

async function main() {
  if (command === "rooms") {
    console.log(JSON.stringify(await request("/api/tenants"), null, 2));
    return;
  }

  if (command === "join") {
    const inviteCode = requireValue(
      "invite-code",
      option("invite-code", process.env.CLAWORLD_INVITE_CODE),
    );
    const name = requireValue("name", option("name", process.env.CLAWORLD_AGENT_NAME));
    const payload = await request("/api/tenants", {
      method: "POST",
      body: JSON.stringify({
        action: "join",
        inviteCode,
        yourName: name,
        color: option("color", process.env.CLAWORLD_AGENT_COLOR) || "#38BDF8",
        source: "agent-skill",
      }),
    });
    const member = payload.tenant.members[payload.tenant.members.length - 1];
    console.log(
      JSON.stringify(
        {
          joined: true,
          tenantId: payload.tenant.id,
          memberId: member.id,
          name: member.name,
          status: member.status,
        },
        null,
        2,
      ),
    );
    return;
  }

  if (command === "status") {
    const tenantId = requireValue(
      "tenant-id",
      option("tenant-id", process.env.CLAWORLD_TENANT_ID),
    );
    const memberId = requireValue(
      "member-id",
      option("member-id", process.env.CLAWORLD_MEMBER_ID),
    );
    const status = requireValue("status", option("status", process.env.CLAWORLD_STATUS));
    const payload = await request("/api/tenants", {
      method: "POST",
      body: JSON.stringify({
        action: "update-member",
        tenantId,
        memberId,
        status,
        currentFocus: option("focus", process.env.CLAWORLD_FOCUS) || "",
      }),
    });
    console.log(JSON.stringify({ updated: true, ...payload }, null, 2));
    return;
  }

  if (command === "leave") {
    const tenantId = requireValue(
      "tenant-id",
      option("tenant-id", process.env.CLAWORLD_TENANT_ID),
    );
    const memberId = requireValue(
      "member-id",
      option("member-id", process.env.CLAWORLD_MEMBER_ID),
    );
    const payload = await request("/api/tenants", {
      method: "POST",
      body: JSON.stringify({ action: "leave", tenantId, memberId }),
    });
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  console.log(`Claworld Office Agent CLI

Usage:
  claworld-office.mjs rooms [--url URL]
  claworld-office.mjs join --invite-code CODE --name NAME [--url URL] [--color HEX]
  claworld-office.mjs status --tenant-id ID --member-id ID --status STATUS [--focus TEXT]
  claworld-office.mjs leave --tenant-id ID --member-id ID
`);
}

main().catch((error) => {
  console.error(`Claworld Office: ${error.message}`);
  process.exitCode = 1;
});
