import { status } from "@/lib/sessionServer";
import { Session } from "@/components/layout/Session";
import { Suspense } from "react";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import "./dashboard.css";
import "./support.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title:
    process.env.NEXT_PUBLIC_GLC_ADMIN === "1"
      ? "GLC Support Admin"
      : "GLC Support Console v3.4 — Green Land Capital",
  description:
    "Green Land Capital Support Operations, Ticket Management, Live Omnichannel Inbox, and Analytics Hub.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F6F9FC] text-[#0F2A3F] font-sans selection:bg-[#EAF3FB] selection:text-[#2780C4]">
        <Suspense fallback={<p className="p-8">Opening workspace…</p>}>
          <Workspace>{children}</Workspace>
        </Suspense>
      </body>
    </html>
  );
}

async function Workspace({ children }: { children: React.ReactNode }) {
  const initial = await status();
  return (
    <Session initial={initial}>{initial.active ? children : null}</Session>
  );
}
