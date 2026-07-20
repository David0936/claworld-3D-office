"use client";

import { useState } from "react";
import { Dock } from "@/components/Dock";
import { TopBar } from "@/components/TopBar";
import { StatusBar } from "@/components/StatusBar";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { useIsMobile } from "@/hooks/useIsMobile";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isMobile = useIsMobile();
  const [chatOpen, setChatOpen] = useState(false);

  return (
    <div className="app-shell">
      <Dock onChatToggle={() => setChatOpen((v) => !v)} />
      <div
        className="app-content"
        style={{
          marginLeft: isMobile ? 0 : "216px",
          marginTop: isMobile ? "52px" : "52px",
          marginBottom: isMobile ? "64px" : "28px",
        }}
      >
        <TopBar />
        <main className="app-main">
          <div className="page-stack">{children}</div>
        </main>
      </div>
      <StatusBar />
      <ChatPanel isOpen={chatOpen} onClose={() => setChatOpen(false)} />
    </div>
  );
}
