import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/app-shell";

export const metadata: Metadata = { title: "FC SOTOYAMA", description: "FC SOTOYAMA 出欠管理" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ja" suppressHydrationWarning><body><AppShell>{children}</AppShell></body></html>;
}
