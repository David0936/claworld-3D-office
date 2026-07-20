import type { Metadata } from "next";
import "./globals.css";
import { I18nProvider } from "@/i18n/context";

export const metadata: Metadata = {
  title: "Claworld",
  description: "AI Agent Visualization Dashboard · Powered by OpenClaw",
  icons: {
    icon: "/branding/claw-icon-v2.png",
    shortcut: "/branding/claw-icon-v2.png",
    apple: "/branding/claw-icon-v2.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body
        style={{
          backgroundColor: "var(--bg)",
          color: "var(--text-primary)",
        }}
      >
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
