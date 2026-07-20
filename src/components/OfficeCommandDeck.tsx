"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Activity, Copy, Layers3, RefreshCw, Sparkles, Users } from "lucide-react";
import styles from "@/components/OfficeCommandDeck.module.css";
import type { OfficeAgentPresence, OfficePresenceSnapshot } from "@/lib/openclaw-office";

interface Props {
  initialSnapshot: OfficePresenceSnapshot;
}

const OfficeScene3D = dynamic(
  () => import("@/components/OfficeScene3D").then((module) => module.OfficeScene3D),
  {
    ssr: false,
    loading: () => <div className={styles.sceneFallback}>3D 办公室正在加载…</div>,
  },
);

const STATUS_COLORS: Record<OfficeAgentPresence["status"], string> = {
  busy: "#38BDF8",
  online: "#4ADE80",
  idle: "#FBBF24",
  offline: "#71798A",
};

const STATUS_LABELS: Record<OfficeAgentPresence["status"], string> = {
  busy: "忙碌",
  online: "在线",
  idle: "空闲",
  offline: "离线",
};

const STATUS_PRIORITY: Record<OfficeAgentPresence["status"], number> = {
  busy: 0,
  online: 1,
  idle: 2,
  offline: 3,
};

function sortZones(zones: OfficePresenceSnapshot["zones"]) {
  return [...zones].sort(
    (a, b) =>
      Number(b.agentCount > 0) - Number(a.agentCount > 0) ||
      b.activeCount - a.activeCount ||
      b.agentCount - a.agentCount ||
      a.label.localeCompare(b.label, "zh-CN"),
  );
}

function sortAgents(agents: OfficeAgentPresence[]) {
  return [...agents].sort(
    (a, b) =>
      STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status] ||
      a.name.localeCompare(b.name, "en"),
  );
}

function pickDefaultZoneId(snapshot: OfficePresenceSnapshot) {
  const zones = sortZones(snapshot.zones);
  return zones.find((zone) => zone.activeCount > 0)?.id || zones.find((zone) => zone.agentCount > 0)?.id || zones[0]?.id || null;
}

function formatSyncTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "刚刚";

  return new Intl.DateTimeFormat("zh-CN", {
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    day: "numeric",
  }).format(date);
}

function statusStyle(status: OfficeAgentPresence["status"]) {
  const color = STATUS_COLORS[status];
  return {
    background: `${color}1A`,
    border: `1px solid ${color}33`,
    boxShadow: `inset 0 0 0 1px ${color}22`,
  };
}

export function OfficeCommandDeck({ initialSnapshot }: Props) {
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(pickDefaultZoneId(initialSnapshot));

  useEffect(() => {
    let active = true;

    const loadPresence = async () => {
      try {
        const response = await fetch("/api/office-presence", { cache: "no-store" });
        if (!response.ok) return;

        const nextSnapshot = (await response.json()) as OfficePresenceSnapshot;
        if (active) {
          setSnapshot(nextSnapshot);
          setSelectedZoneId((current) => {
            const currentZone = nextSnapshot.zones.find((zone) => zone.id === current);
            if (currentZone && currentZone.agentCount > 0) {
              return currentZone.id;
            }

            return pickDefaultZoneId(nextSnapshot);
          });
        }
      } catch {}
    };

    const loadInvite = async () => {
      try {
        const response = await fetch("/api/tenants", { cache: "no-store" });
        if (!response.ok) return;

        const payload = await response.json();
        const nextInvite = payload.tenants?.[0]?.inviteCode;
        if (active && typeof nextInvite === "string") {
          setInviteCode(nextInvite);
        }
      } catch {}
    };

    loadPresence();
    loadInvite();

    const interval = window.setInterval(loadPresence, 12000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const sortedZones = useMemo(() => sortZones(snapshot.zones), [snapshot.zones]);

  const occupiedZones = useMemo(() => sortedZones.filter((zone) => zone.agentCount > 0), [sortedZones]);

  const quietZones = useMemo(() => sortedZones.filter((zone) => zone.agentCount === 0), [sortedZones]);

  const prioritizedZones = occupiedZones.length > 0 ? occupiedZones : sortedZones;

  const selectedZone = useMemo(() => {
    return prioritizedZones.find((zone) => zone.id === selectedZoneId) || prioritizedZones[0] || quietZones[0];
  }, [prioritizedZones, quietZones, selectedZoneId]);

  const selectedLead = useMemo(() => {
    return selectedZone ? sortAgents(selectedZone.agents)[0] : undefined;
  }, [selectedZone]);

  const activeAgents = useMemo(() => {
    return sortAgents(snapshot.agents.filter((agent) => agent.status === "busy" || agent.status === "online")).slice(0, 6);
  }, [snapshot.agents]);

  const selectedZoneAgents = useMemo(() => {
    return selectedZone ? sortAgents(selectedZone.agents) : [];
  }, [selectedZone]);

  const secondaryZones = useMemo(() => {
    return prioritizedZones.filter((zone) => zone.id !== selectedZone?.id);
  }, [prioritizedZones, selectedZone]);

  const busiestZone = prioritizedZones[0];

  async function copyInvite() {
    if (!inviteCode) return;

    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>
            <Layers3 size={13} />
            3D 办公室总览
          </span>
          <h1 className={styles.title}>龙虾指挥台</h1>
        </div>

        <div className={styles.actionRow}>
          {inviteCode ? (
            <button className={styles.actionButton} onClick={copyInvite}>
              <Copy size={14} />
              {copied ? `已复制 ${inviteCode}` : `邀请码 ${inviteCode}`}
            </button>
          ) : null}
          <Link className={styles.ghostButton} href="/tenants">
            <Users size={14} />
            房间
          </Link>
        </div>
      </div>

      <section className={`${styles.hero} ${styles.heroExpanded}`}>
        <div className={styles.heroHeader}>
          <div>
            <h2 className={styles.heroTitle}>办公室主视图</h2>
          </div>
          <div className={styles.heroBadge}>
            {selectedZone ? `已定位 ${selectedZone.label}` : "办公室地图"}
          </div>
        </div>

        <div className={styles.sceneDeck}>
          <OfficeScene3D
            onSelectZone={(zoneId) => setSelectedZoneId(zoneId)}
            selectedZoneId={selectedZone?.id || null}
            zones={prioritizedZones}
          />
        </div>

        <div className={styles.legend}>
          {Object.entries(STATUS_COLORS).map(([status, color]) => (
            <span className={styles.legendItem} key={status}>
              <span className={styles.legendDot} style={{ background: color }} />
              {STATUS_LABELS[status as OfficeAgentPresence["status"]]}
            </span>
          ))}
        </div>
      </section>

      <section className={styles.stats}>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>龙虾总数</span>
          <div className={styles.statValue}>
            <Users size={18} />
            {snapshot.totals.total}
          </div>
          <div className={styles.statMeta}>{snapshot.totals.offline} 只当前离线或排队中</div>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statLabel}>当前活跃</span>
          <div className={styles.statValue}>
            <Activity size={18} />
            {snapshot.totals.active}
          </div>
          <div className={styles.statMeta}>{snapshot.totals.busy} 忙碌 / {snapshot.totals.online} 在线</div>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statLabel}>活跃区域</span>
          <div className={styles.statValue}>
            <Sparkles size={18} />
            {prioritizedZones.length}
          </div>
          <div className={styles.statMeta}>共映射为 {snapshot.zones.length} 个办公室区域</div>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statLabel}>最近同步</span>
          <div className={styles.statValue}>
            <RefreshCw size={18} />
            {formatSyncTime(snapshot.generatedAt)}
          </div>
          <div className={styles.statMeta}>每 12 秒自动刷新</div>
        </div>
      </section>

      <div className={styles.workspace}>
        <div className={styles.mainColumn}>
          <section className={styles.focusStrip}>
            {prioritizedZones.map((zone) => {
              const isActive = zone.id === selectedZone?.id;

              return (
                <button
                  key={zone.id}
                  className={`${styles.focusChip} ${isActive ? styles.focusChipActive : ""}`}
                  onClick={() => setSelectedZoneId(zone.id)}
                  type="button"
                >
                  <span className={styles.focusChipName}>{zone.label}</span>
                  <span className={styles.focusChipMeta}>{zone.activeCount} 活跃 / {zone.agentCount} 总数</span>
                </button>
              );
            })}
            {quietZones.length > 0 ? (
              <div className={styles.focusSummary}>
                <span className={styles.focusSummaryLabel}>空置区域</span>
                <span className={styles.focusSummaryValue}>{quietZones.length} 个已后置</span>
              </div>
            ) : null}
          </section>

          <section className={`${styles.panel} ${styles.panelFeature}`}>
            <div className={styles.panelLabel}>
              <Sparkles size={12} />
              当前聚焦区域
            </div>
            {selectedZone ? (
              <>
                <div className={styles.focusHeader}>
                  <div className={styles.focusHeaderMain}>
                    <h2 className={styles.panelTitle}>{selectedZone.label}</h2>
                    <p className={styles.panelText}>{selectedZone.summary}</p>
                  </div>
                  <div className={styles.focusBadge}>{selectedZone.activeCount} / {selectedZone.agentCount}</div>
                </div>

                <div className={styles.signalGrid}>
                  <div className={styles.signalCard}>
                    <div className={styles.signalLabel}>主导龙虾</div>
                    <div className={styles.signalValue}>{selectedLead?.name || "待命中"}</div>
                    <div className={styles.signalMeta}>{selectedLead?.currentFocus || "当前没有明显任务信号"}</div>
                  </div>
                  <div className={styles.signalCard}>
                    <div className={styles.signalLabel}>主要通道</div>
                    <div className={styles.signalValue}>{selectedLead?.channelLabel || "直接工作"}</div>
                    <div className={styles.signalMeta}>{selectedLead?.zoneReason || "等待下一项任务"}</div>
                  </div>
                  <div className={styles.signalCard}>
                    <div className={styles.signalLabel}>最热区域</div>
                    <div className={styles.signalValue}>{busiestZone?.label || "办公室较安静"}</div>
                    <div className={styles.signalMeta}>
                      {busiestZone ? `${busiestZone.activeCount} 活跃 / ${busiestZone.agentCount} 总数` : "当前没有活跃区域"}
                    </div>
                  </div>
                  <div className={styles.signalCard}>
                    <div className={styles.signalLabel}>收起空区</div>
                    <div className={styles.signalValue}>{quietZones.length}</div>
                    <div className={styles.signalMeta}>
                      {quietZones.length > 0 ? "空置区域已自动后置" : "当前没有空置区域"}
                    </div>
                  </div>
                </div>

                <div className={styles.memberList}>
                  {selectedZoneAgents.length > 0 ? (
                    selectedZoneAgents.map((agent) => (
                      <div className={styles.memberCard} key={agent.id}>
                        <div className={styles.memberSprite}>
                          <Image
                            alt={agent.name}
                            src="/office-assets/assets/char-lobster.png"
                            width={38}
                            height={38}
                          />
                        </div>
                        <div>
                          <div className={styles.memberIdentity}>
                            <div>
                              <div className={styles.memberName}>{agent.name}</div>
                              <div className={styles.memberMeta}>
                                {agent.channelLabel} / {agent.zoneReason}
                              </div>
                            </div>
                            <span className={styles.statusPill} style={statusStyle(agent.status)}>
                              <span className={styles.legendDot} style={{ background: STATUS_COLORS[agent.status] }} />
                              {STATUS_LABELS[agent.status]}
                            </span>
                          </div>
                          <div className={styles.memberFocus}>{agent.currentFocus}</div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className={styles.emptyState}>这个区域当前比较安静。</div>
                  )}
                </div>
              </>
            ) : (
              <p className={styles.panelText}>还没有选中区域。</p>
            )}
          </section>

          {secondaryZones.length > 0 ? (
            <section className={styles.panel}>
              <div className={styles.panelLabel}>
                <Layers3 size={12} />
                其他活跃区域
              </div>
              <div className={styles.zoneGrid}>
                {secondaryZones.map((zone) => {
                  const zoneAgents = sortAgents(zone.agents).slice(0, 2);

                  return (
                    <button
                      className={styles.zonePanel}
                      key={zone.id}
                      onClick={() => setSelectedZoneId(zone.id)}
                      type="button"
                    >
                      <div className={styles.zonePanelHead}>
                        <h3 className={styles.zonePanelTitle}>{zone.label}</h3>
                        <div className={styles.zonePanelMeta}>
                          {zone.activeCount} 活跃 / {zone.agentCount} 总数
                        </div>
                      </div>
                      <p className={styles.zonePanelText}>{zone.description}</p>
                      <div className={styles.zoneMiniList}>
                        {zoneAgents.map((agent) => (
                          <div className={styles.zoneMiniRow} key={agent.id}>
                            <span className={styles.zoneMiniDot} style={{ background: STATUS_COLORS[agent.status] }} />
                            <span className={styles.zoneMiniName}>{agent.name}</span>
                            <span className={styles.zoneMiniFocus}>{agent.currentFocus}</span>
                          </div>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          {quietZones.length > 0 ? (
            <section className={styles.panel}>
              <div className={styles.panelLabel}>
                <RefreshCw size={12} />
                空置区域
              </div>
              <div className={styles.quietTrayGrid}>
                {quietZones.map((zone) => (
                  <div className={styles.quietZoneChip} key={zone.id}>
                    <span className={styles.quietZoneName}>{zone.label}</span>
                    <span className={styles.quietZoneMeta}>{zone.description}</span>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <aside className={styles.sideRail}>
          <section className={styles.panel}>
            <div className={styles.panelLabel}>
              <Activity size={12} />
              当前活跃任务
            </div>
            {activeAgents.length > 0 ? (
              <div className={styles.missionStack}>
                {activeAgents.map((agent) => (
                  <article className={styles.missionCard} key={agent.id}>
                    <div className={styles.missionHead}>
                      <div>
                        <div className={styles.missionName}>{agent.name}</div>
                        <div className={styles.missionMeta}>{agent.zoneLabel} / {agent.channelLabel}</div>
                      </div>
                      <span className={styles.statusPill} style={statusStyle(agent.status)}>
                        <span className={styles.legendDot} style={{ background: STATUS_COLORS[agent.status] }} />
                        {STATUS_LABELS[agent.status]}
                      </span>
                    </div>
                    <div className={styles.memberFocus}>{agent.currentFocus}</div>
                  </article>
                ))}
              </div>
            ) : (
              <div className={styles.missionEmpty}>当前没有活跃龙虾，办公室比较安静。</div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
