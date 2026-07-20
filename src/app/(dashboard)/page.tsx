"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Activity, Brain, MessageSquare, Puzzle, RefreshCw, Timer, Zap } from "lucide-react";
import { ActivityFeed } from "@/components/ActivityFeed";
import { StatsCard } from "@/components/StatsCard";
import { SystemInfo } from "@/components/SystemInfo";
import { BRANDING, getAgentDisplayName } from "@/config/branding";
import { useI18n } from "@/i18n/context";

function getGreetingKey(): string {
  const h = new Date().getHours();
  if (h < 6) return "night";
  if (h < 9) return "morning";
  if (h < 12) return "lateMorning";
  if (h < 14) return "noon";
  if (h < 18) return "afternoon";
  if (h < 21) return "evening";
  return "lateNight";
}

const GREETING_MARKS: Record<string, string> = {
  night: "00",
  morning: "06",
  lateMorning: "10",
  noon: "12",
  afternoon: "15",
  evening: "19",
  lateNight: "23",
};

interface DashboardData {
  cronJobs: { total: number; enabled: number };
  skills: number;
  todayActivities: number;
  uptimeMs: number;
}

interface RecentActivity {
  id: number;
  type: string;
  description: string;
  timestamp: string;
}

export default function DashboardPage() {
  const { t, lang } = useI18n();
  const [data, setData] = useState<DashboardData | null>(null);
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/dashboard").then((r) => r.json()).catch(() => null),
      fetch("/api/activities?limit=5").then((r) => r.json()).catch(() => null),
    ]).then(([dashData, actData]) => {
      if (dashData) setData(dashData);
      if (actData?.activities) setRecentActivities(actData.activities);
      setLoading(false);
    });
  }, []);

  const greetingKey = getGreetingKey();
  const greetingText = t(`dashboard.greeting.${greetingKey}` as Parameters<typeof t>[0]);
  const userName = BRANDING.agentName || "Chloe";

  const dateFormat: Record<string, string> = {
    "zh-CN": "en-US",
    "zh-TW": "en-US",
    en: "en-US",
    ja: "ja-JP",
  };

  return (
    <div
      style={{
        margin: "-18px -24px -32px",
        minHeight: "calc(100vh - 80px)",
        padding: "0 24px 32px",
        background: "#000000",
      }}
    >
      <section
        style={{
          minHeight: "calc(100vh - 80px)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "28px",
          padding: "56px 0 64px",
          textAlign: "center",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
          <span
            style={{
              color: "var(--text-muted)",
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "0",
              textTransform: "uppercase",
            }}
          >
            HELLO
          </span>
          <h1
            className="homeHeroTitle"
            style={{
              margin: 0,
              color: "var(--text-primary)",
              fontWeight: 800,
              lineHeight: 0.94,
              letterSpacing: "0",
            }}
          >
            Welcome to CLAWORLD
          </h1>
          <p
            className="homeHeroName"
            style={{
              margin: 0,
              color: "var(--text-primary)",
              fontWeight: 700,
              lineHeight: 1.05,
            }}
          >
            {userName}
          </p>
          <p
            style={{
              maxWidth: "560px",
              margin: 0,
              color: "var(--text-secondary)",
              fontSize: "18px",
              lineHeight: 1.6,
            }}
          >
            欢迎进入你的专属空间。
          </p>
        </div>

        <div
          className="homeHeroPoster"
          style={{
            position: "relative",
            width: "min(1120px, 94vw)",
            aspectRatio: "16 / 9",
            overflow: "hidden",
            background: "#000000",
          }}
        >
          <Image
            className="homeHeroPosterImage"
            src="/home-posters/claworld-lobster-poster.png"
            alt="Claworld lobster poster"
            fill
            priority
            sizes="(max-width: 900px) 94vw, 1120px"
            style={{ objectFit: "contain" }}
          />
          <Link
            href="/office"
            className="homeHeroButton"
            style={{
              position: "absolute",
              left: "50%",
              bottom: "23%",
              transform: "translateX(-50%)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              minHeight: "58px",
              padding: "0 34px",
              borderRadius: "8px",
              background: "#f5f7fb",
              color: "#000000",
              fontSize: "22px",
              fontWeight: 800,
              textDecoration: "none",
              boxShadow: "0 16px 34px rgba(0,0,0,0.34)",
              zIndex: 2,
              whiteSpace: "nowrap",
            }}
          >
            进入我的办公室
          </Link>
        </div>

      </section>

      <section>
        <div
          style={{
            marginBottom: "28px",
            padding: "16px 18px",
            borderRadius: "var(--radius-lg)",
            background: "rgba(255,255,255,0.025)",
            border: "1px solid var(--border)",
            boxShadow: "0 1px 0 rgba(255,255,255,0.03)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              <span
                style={{
                  minWidth: "38px",
                  height: "38px",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--border)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--text-secondary)",
                  fontSize: "12px",
                  fontWeight: 700,
                }}
              >
                {GREETING_MARKS[greetingKey]}
              </span>
              <div>
                <h2
                  style={{
                    fontFamily: "var(--font-heading)",
                    fontSize: "20px",
                    fontWeight: 700,
                    letterSpacing: "0",
                    color: "var(--text-primary)",
                  }}
                >
                  {greetingText}
                </h2>
                <p style={{ fontSize: "13px", color: "var(--text-muted)", marginTop: "4px" }}>
                  {getAgentDisplayName()} /{" "}
                  {new Date().toLocaleDateString(dateFormat[lang] || "en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 14px",
                borderRadius: "var(--radius-md)",
                backgroundColor: "var(--accent-soft)",
                border: "1px solid rgba(255,255,255,0.16)",
              }}
            >
              <span
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  backgroundColor: "var(--accent)",
                  animation: "pulse 2s infinite",
                }}
              />
              <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--accent)" }}>System Online</span>
            </div>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "10px",
            marginBottom: "24px",
          }}
        >
          <StatsCard
            title={t("dashboard.stats.todayActivities")}
            value={loading ? "--" : (data?.todayActivities ?? 0)}
            icon={<Activity size={18} />}
            iconColor="var(--info)"
            subtitle={t("dashboard.stats.recent7Days")}
          />
          <StatsCard
            title={t("dashboard.stats.cronJobs")}
            value={loading ? "--" : data ? `${data.cronJobs.enabled}/${data.cronJobs.total}` : "--"}
            icon={<Timer size={18} />}
            iconColor="var(--warning)"
            subtitle={t("dashboard.stats.cronJobsSub")}
          />
          <StatsCard
            title={t("dashboard.stats.skills")}
            value={loading ? "--" : (data?.skills ?? 0)}
            icon={<Puzzle size={18} />}
            iconColor="var(--accent)"
            subtitle={t("dashboard.stats.skillsSub")}
          />
          <StatsCard
            title={t("dashboard.stats.uptime")}
            value={data?.uptimeMs ? formatUptimeShort(data.uptimeMs) : loading ? "--" : "--"}
            icon={<Zap size={18} />}
            iconColor="var(--positive)"
            subtitle={t("dashboard.stats.uptimeSub")}
          />
        </div>

        <div style={{ marginBottom: "16px" }}>
          <h3
            style={{
              fontSize: "12px",
              fontWeight: 600,
              color: "var(--text-muted)",
              textTransform: "uppercase",
              letterSpacing: "0",
              marginBottom: "10px",
            }}
          >
            {t("dashboard.quickActions")}
          </h3>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <a
              href="/activities/migrate"
              onClick={async (e) => {
                e.preventDefault();
                try {
                  const r = await fetch("/api/activities/migrate", { method: "POST" });
                  const d = await r.json();
                  alert(`Imported ${d.imported} activities`);
                  window.location.reload();
                } catch {
                  alert("Migration failed");
                }
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border)",
                background: "var(--surface)",
                color: "var(--text-secondary)",
                fontSize: "12px",
                fontWeight: 600,
                textDecoration: "none",
                cursor: "pointer",
              }}
            >
              <RefreshCw size={13} /> {t("dashboard.quickActions.import")}
            </a>
            <a
              href="/memory"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border)",
                background: "var(--surface)",
                color: "var(--text-secondary)",
                fontSize: "12px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              <Brain size={13} /> {t("dashboard.quickActions.memory")}
            </a>
            <a
              href="/sessions"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border)",
                background: "var(--surface)",
                color: "var(--text-secondary)",
                fontSize: "12px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              <MessageSquare size={13} /> {t("dashboard.quickActions.sessions")}
            </a>
            <a
              href="/search"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border)",
                background: "var(--surface)",
                color: "var(--text-secondary)",
                fontSize: "12px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              {t("dashboard.quickActions.search")}
            </a>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "16px" }}>
          <SystemInfo uptimeMs={data?.uptimeMs} />

          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
              <Activity size={16} style={{ color: "var(--info)" }} />
              <h3
                style={{
                  fontFamily: "var(--font-heading)",
                  fontSize: "14px",
                  fontWeight: 600,
                  color: "var(--text-primary)",
                }}
              >
                {t("dashboard.recentActivity")}
              </h3>
            </div>
            {recentActivities.length > 0 ? (
              <ActivityFeed activities={recentActivities} compact />
            ) : (
              <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
                {loading ? t("common.loading") : t("dashboard.noActivity")}
              </p>
            )}
          </div>
        </div>
      </section>

      <style>{`
        .homeHeroTitle {
          font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
          font-size: 78px;
          font-weight: 1000;
          -webkit-text-stroke: 0.45px currentColor;
        }

        .homeHeroName {
          font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
          font-size: 36px;
          font-weight: 1000;
          -webkit-text-stroke: 0.35px currentColor;
        }

        .homeHeroPosterImage {
          transform: translateX(-20px);
        }

        @media (max-width: 900px) {
          .homeHeroTitle {
            font-size: 56px;
          }

          .homeHeroName {
            font-size: 30px;
          }

          .homeHeroPosterImage {
            transform: translateX(-10px);
          }
        }

        @media (max-width: 560px) {
          .homeHeroTitle {
            font-size: 40px;
          }

          .homeHeroName {
            font-size: 24px;
          }

          .homeHeroPosterImage {
            transform: none;
          }
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
}

function formatUptimeShort(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${minutes}m`;
}
