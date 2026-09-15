import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "FC SOTOYAMA", description: "FC SOTOYAMA 出欠管理" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ja"><body>{children}</body></html>;
}
