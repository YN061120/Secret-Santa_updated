import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import Decor from "./Decor";

export const metadata: Metadata = { title: "Secret Santa", robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b2419" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700&display=swap" /></head>
      <body>
        <Decor />
        <main>{children}</main>
        <footer dir="ltr">© 2027 Youssef Nabil. All rights reserved.</footer>
      </body>
    </html>
  );
}
