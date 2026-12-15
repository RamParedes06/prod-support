import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import AppShell from "./components/AppShell";
import { SupportProvider } from "./components/SupportProvider";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Qube SmartLocker — Support Console",
  description: "Production support command center for Qube SmartLocker operations",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#f6f8fb] text-slate-900">
        <SupportProvider>
          <AppShell>{children}</AppShell>
        </SupportProvider>
      </body>
    </html>
  );
}
