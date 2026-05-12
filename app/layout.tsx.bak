import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { ErrorBoundary } from "@/app/components/ErrorBoundary";
import dynamic from 'next/dynamic';
import "./globals.css";

import { FMProvider } from "@/lib/fm/GameContext";

const RealTimeLeagueManager = dynamic(() => import("@/app/components/fm/RealTimeLeagueManager"));

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Siyah Beyaz FM | Pro Manager",
  description: "Professional Football Manager - Dark Theme Edition",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} antialiased bg-black text-white`}
        style={{ fontFamily: 'var(--font-inter), system-ui, sans-serif' }}
      >
        <FMProvider>
          <RealTimeLeagueManager />
          <ErrorBoundary>
            {children}
          </ErrorBoundary>
        </FMProvider>
      </body>
    </html>
  );
}
