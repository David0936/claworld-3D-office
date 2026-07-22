"use client";

import { Bell, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { useI18n } from "@/i18n/context";
import { useIsMobile } from "@/hooks/useIsMobile";

const pageTitles: Record<string, { zh: string; en: string }> = {
  "/": { zh: "首页", en: "Dashboard" },
  "/activities": { zh: "活动日志", en: "Activity Log" },
  "/agents": { zh: "智能体团队", en: "Agents" },
  "/office": { zh: "龙虾办公室", en: "Office" },
  "/library": { zh: "资产库", en: "Library" },
  "/shop": { zh: "商店", en: "Shop" },
  "/tenants": { zh: "房间", en: "Tenants" },
  "/search": { zh: "搜索", en: "Search" },
  "/cron": { zh: "定时任务", en: "Cron Jobs" },
  "/skills": { zh: "技能", en: "Skills" },
  "/files": { zh: "文件", en: "Files" },
  "/costs": { zh: "成本分析", en: "Cost Analysis" },
  "/git": { zh: "Git 状态", en: "Git Status" },
  "/memory": { zh: "记忆", en: "Memory" },
  "/sessions": { zh: "会话", en: "Sessions" },
  "/calendar": { zh: "日历", en: "Calendar" },
  "/terminal": { zh: "终端", en: "Terminal" },
  "/settings": { zh: "设置", en: "Settings" },
};

export function TopBar() {
  const pathname = usePathname();
  const { lang, setLang, availableLangs } = useI18n();
  const isMobile = useIsMobile();
  const [langOpen, setLangOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isZh = lang === "zh-CN" || lang === "zh-TW";
  const title = pageTitles[pathname]?.[isZh ? "zh" : "en"] || (isZh ? "龙虾办公室" : "Claworld");
  const currentLang = availableLangs.find((entry) => entry.code === lang);
  const shortLabel = currentLang?.short || lang.toUpperCase();

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setLangOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <header
      style={{
        position: "fixed",
        top: 0,
        right: 0,
        left: isMobile ? 0 : "216px",
        height: "52px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: isMobile ? "0 14px" : "0 20px",
        backgroundColor: "#000000",
        backdropFilter: "none",
        borderBottom: "1px solid var(--border)",
        boxShadow: "0 1px 0 rgba(255,255,255,0.03)",
        zIndex: 30,
      }}
    >
      <div style={{ display: "flex", alignItems: "center" }}>
        <div
          style={{
            fontFamily: "var(--font-heading)",
            fontSize: "15px",
            fontWeight: 700,
            color: "var(--text-primary)",
            letterSpacing: "-0.3px",
          }}
        >
          {title}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <div style={{ position: "relative" }} ref={dropdownRef}>
          <button
            onClick={() => setLangOpen(!langOpen)}
            style={{
              minHeight: "34px",
              padding: "0 10px",
              borderRadius: "var(--radius-md)",
              border: langOpen ? "1px solid rgba(245,247,250,0.24)" : "1px solid var(--border)",
              background: langOpen ? "var(--accent-soft)" : "rgba(255,255,255,0.02)",
              color: langOpen ? "var(--text-primary)" : "var(--text-secondary)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "4px",
              fontSize: "12px",
              fontWeight: 600,
              transition: "all 0.15s",
            }}
          >
            <span style={{ fontSize: "13px" }}>{currentLang?.flag}</span>
            <span>{shortLabel}</span>
          </button>

          {langOpen && (
            <div
              style={{
                position: "absolute",
                top: "calc(100% + 6px)",
                right: 0,
                background: "var(--surface-elevated)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-lg)",
                padding: "6px",
                minWidth: "160px",
                boxShadow: "0 1px 0 rgba(255,255,255,0.03)",
                zIndex: 100,
              }}
            >
              {availableLangs.map((entry) => (
                <button
                  key={entry.code}
                  onClick={() => {
                    setLang(entry.code as typeof lang);
                    setLangOpen(false);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "var(--radius-md)",
                    border: "none",
                    background: lang === entry.code ? "var(--accent-soft)" : "transparent",
                    color: lang === entry.code ? "var(--accent)" : "var(--text-primary)",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontWeight: lang === entry.code ? 600 : 400,
                    textAlign: "left",
                    transition: "all 0.1s",
                  }}
                  onMouseEnter={(event) => {
                    if (lang !== entry.code) {
                      (event.currentTarget as HTMLButtonElement).style.background = "var(--surface)";
                    }
                  }}
                  onMouseLeave={(event) => {
                    if (lang !== entry.code) {
                      (event.currentTarget as HTMLButtonElement).style.background = "transparent";
                    }
                  }}
                >
                  <span style={{ fontSize: "16px" }}>{entry.flag}</span>
                  <span style={{ flex: 1 }}>{entry.label}</span>
                  {lang === entry.code && <span style={{ fontSize: "10px", opacity: 0.6 }}>✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        <Link
          href="/search"
          style={{
            width: "34px",
            height: "34px",
            borderRadius: "var(--radius-md)",
            background: "transparent",
            border: "1px solid var(--border)",
            color: "var(--text-secondary)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textDecoration: "none",
            transition: "all 0.15s",
          }}
        >
          <Search size={16} />
        </Link>

        <button
          style={{
            width: "34px",
            height: "34px",
            borderRadius: "var(--radius-md)",
            background: "transparent",
            border: "1px solid var(--border)",
            color: "var(--text-secondary)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
          }}
        >
          <Bell size={16} />
        </button>
      </div>
    </header>
  );
}
