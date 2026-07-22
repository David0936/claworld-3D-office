"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import styles from "@/components/OfficeMap2D.module.css";
import type { OfficeAgentPresence, OfficePresenceSnapshot } from "@/lib/openclaw-office";

interface Props {
  initialSnapshot: OfficePresenceSnapshot;
}

const STATUS_COLORS: Record<OfficeAgentPresence["status"], string> = {
  busy: "#38BDF8",
  online: "#4ADE80",
  idle: "#FBBF24",
  offline: "#5b6574",
};

const STATUS_LABELS: Record<OfficeAgentPresence["status"], string> = {
  busy: "忙碌",
  online: "在线",
  idle: "空闲",
  offline: "离线",
};

export function OfficeMap2D({ initialSnapshot }: Props) {
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [selectedZoneId, setSelectedZoneId] = useState(
    initialSnapshot.zones.find((zone) => zone.activeCount > 0)?.id || initialSnapshot.zones[0]?.id || null,
  );

  useEffect(() => {
    let active = true;

    const loadPresence = async () => {
      try {
        const response = await fetch("/api/office-presence", { cache: "no-store" });
        if (!response.ok) return;

        const nextSnapshot = (await response.json()) as OfficePresenceSnapshot;
        if (!active) return;

        setSnapshot(nextSnapshot);
        setSelectedZoneId((current) => current || nextSnapshot.zones[0]?.id || null);
      } catch {}
    };

    const interval = window.setInterval(loadPresence, 12000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const selectedZone = useMemo(() => {
    return snapshot.zones.find((zone) => zone.id === selectedZoneId) || snapshot.zones[0];
  }, [selectedZoneId, snapshot.zones]);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>2D 状态映射</span>
          <h1 className={styles.title}>龙虾办公室平面图</h1>
          <p className={styles.subtitle}>
            按当前项目里的团队分区和小龙虾状态来映射。你现在看到的是最基础的 2D 空间版，适合先拿来做区域规划和 Rhino 对位。
          </p>
          <div className={styles.actions}>
            <a
              className={styles.actionLink}
              href="/office-assets/rhino-zone-layout.json"
              target="_blank"
              rel="noreferrer"
            >
              Rhino 坐标 JSON
            </a>
            <a
              className={styles.actionLink}
              href="/office-assets/rhino-zone-layout.svg"
              target="_blank"
              rel="noreferrer"
            >
              Rhino 叠加 SVG
            </a>
          </div>
        </div>
        <div className={styles.summary}>
          <div className={styles.summaryValue}>{snapshot.totals.total}</div>
          <div className={styles.summaryLabel}>总龙虾</div>
          <div className={styles.summaryMeta}>{snapshot.totals.active} 只当前在线或忙碌</div>
        </div>
      </div>

      <div className={styles.layout}>
        <section className={styles.mapCard}>
          <div className={styles.mapFrame}>
            <Image
              src="/office-assets/assets/room-bg.png"
              alt="Office background"
              fill
              className={styles.mapBackground}
              sizes="(max-width: 1200px) 100vw, 70vw"
              priority
            />
            <div className={styles.mapShade} />

            {snapshot.zones.map((zone) => {
              const isSelected = zone.id === selectedZone?.id;

              return (
                <button
                  key={zone.id}
                  type="button"
                  className={`${styles.zone} ${isSelected ? styles.zoneSelected : ""}`}
                  style={{
                    left: `${zone.x}%`,
                    top: `${zone.y}%`,
                    width: `${zone.width}%`,
                    height: `${zone.height}%`,
                    ["--zone-accent" as string]: zone.accent,
                  }}
                  onMouseEnter={() => setSelectedZoneId(zone.id)}
                  onFocus={() => setSelectedZoneId(zone.id)}
                  onClick={() => setSelectedZoneId(zone.id)}
                >
                  <div className={styles.zoneHeader}>
                    <span className={styles.zoneName}>{zone.label}</span>
                    <span className={styles.zoneCount}>{zone.agentCount}</span>
                  </div>

                  <div className={styles.zoneRoster}>
                    {zone.agents.slice(0, 3).map((agent) => (
                      <div className={styles.agentRow} key={agent.id}>
                        <span
                          className={styles.agentDot}
                          style={{ backgroundColor: STATUS_COLORS[agent.status] }}
                        />
                        <span className={styles.agentName}>{agent.name}</span>
                        <span className={styles.agentFocus}>{agent.currentFocus}</span>
                      </div>
                    ))}
                    {zone.agents.length === 0 ? (
                      <div className={styles.emptyLine}>当前没有成员在这里。</div>
                    ) : null}
                    {zone.agents.length > 3 ? (
                      <div className={styles.moreLine}>还有 {zone.agents.length - 3} 只龙虾在这个区域</div>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          <div className={styles.legend}>
            {Object.entries(STATUS_LABELS).map(([status, label]) => (
              <span className={styles.legendItem} key={status}>
                <span
                  className={styles.legendDot}
                  style={{ backgroundColor: STATUS_COLORS[status as OfficeAgentPresence["status"]] }}
                />
                {label}
              </span>
            ))}
          </div>
        </section>

        <aside className={styles.panel}>
          <div className={styles.panelLabel}>当前区域</div>
          <h2 className={styles.panelTitle}>{selectedZone?.label || "未选择区域"}</h2>
          <p className={styles.panelText}>
            {selectedZone?.summary || "把鼠标移动到任意区域，就能看这里的团队动态。"}
          </p>

          <div className={styles.panelStats}>
            <div className={styles.panelStat}>
              <span className={styles.panelStatLabel}>区域人数</span>
              <span className={styles.panelStatValue}>{selectedZone?.agentCount || 0}</span>
            </div>
            <div className={styles.panelStat}>
              <span className={styles.panelStatLabel}>活跃人数</span>
              <span className={styles.panelStatValue}>{selectedZone?.activeCount || 0}</span>
            </div>
          </div>

          <div className={styles.memberList}>
            {selectedZone?.agents.length ? (
              selectedZone.agents.map((agent) => (
                <div className={styles.memberCard} key={agent.id}>
                  <div className={styles.memberTop}>
                    <div className={styles.memberIdentity}>
                      <Image
                        src="/branding/claw-icon-v2.png"
                        alt={agent.name}
                        width={18}
                        height={18}
                        className={styles.memberIcon}
                      />
                      <span className={styles.memberName}>{agent.name}</span>
                    </div>
                    <span className={styles.memberStatus}>
                      <span
                        className={styles.memberStatusDot}
                        style={{ backgroundColor: STATUS_COLORS[agent.status] }}
                      />
                      {STATUS_LABELS[agent.status]}
                    </span>
                  </div>
                  <div className={styles.memberMeta}>
                    {agent.channelLabel} / {agent.zoneReason}
                  </div>
                  <div className={styles.memberFocusText}>{agent.currentFocus}</div>
                </div>
              ))
            ) : (
              <div className={styles.panelEmpty}>这个区域现在比较安静。</div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
