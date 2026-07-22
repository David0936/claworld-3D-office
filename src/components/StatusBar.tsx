"use client";

import { useState, useEffect } from "react";
import { Cpu, HardDrive, Wifi } from "lucide-react";
import { BRANDING } from "@/config/branding";
import { useI18n } from "@/i18n/context";
import { useIsMobile } from "@/hooks/useIsMobile";

export function StatusBar() {
  const { lang } = useI18n();
  const isMobile = useIsMobile();
  const [time, setTime] = useState("");
  const [uptime, setUptime] = useState("");

  useEffect(() => {
    const locale = lang === "ja" ? "ja-JP" : lang === "en" ? "en-US" : lang === "zh-TW" ? "zh-TW" : "zh-CN";
    const update = () => {
      setTime(
        new Date().toLocaleTimeString(locale, {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        })
      );
      setUptime(
        new Date().toLocaleDateString(
          locale,
          lang === "en"
            ? { weekday: "short", month: "short", day: "numeric" }
            : { weekday: "short", month: "numeric", day: "numeric" },
        )
      );
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [lang]);

  return (
    <footer
      style={{
        position: "fixed",
        bottom: 0,
        right: 0,
        left: isMobile ? 0 : "216px",
        height: isMobile ? "38px" : "28px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: isMobile ? "0 12px" : "0 14px",
        backgroundColor: "#000000",
        backdropFilter: "none",
        borderTop: "1px solid var(--border)",
        boxShadow: "0 -1px 0 rgba(255,255,255,0.03)",
        fontSize: "10px",
        color: "var(--text-muted)",
        zIndex: 30,
      }}
    >
      {/* Left side */}
      <div style={{ display: "flex", alignItems: "center", gap: isMobile ? "8px" : "12px" }}>
        <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <Wifi size={11} style={{ color: "var(--positive)" }} />
          {lang === "en" ? "System Online" : "系统在线"}
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <Cpu size={11} />
          {lang === "en" ? "Normal" : "运行正常"}
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <HardDrive size={11} />
          {lang === "en" ? "SQLite" : "本地数据库"}
        </span>
      </div>

      {/* Center */}
      {!isMobile && (
      <span style={{ color: "var(--text-secondary)", fontWeight: 500 }}>
        {BRANDING.agentName} / {lang === "en" ? "Claworld" : "龙虾办公室"}
      </span>
      )}

      {/* Right side */}
      <div style={{ display: "flex", alignItems: "center", gap: isMobile ? "8px" : "14px" }}>
        <span>{uptime}</span>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>
          {time}
        </span>
      </div>
    </footer>
  );
}
