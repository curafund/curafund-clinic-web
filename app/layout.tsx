import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Public_Sans } from "next/font/google";
import { connection } from "next/server";
import { ClinicSessionProvider } from "@/components/ClinicSession";
import { SiteNav } from "@/components/SiteNav";
import messages from "@/messages/en.json";
import "./globals.css";

// Downloaded at build time and served by the app: no runtime font request.
const sans = Public_Sans({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-public-sans", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-plex-mono", display: "swap" });

export const metadata: Metadata = {
  title: messages.site.name,
  description: messages.site.description,
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f6f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1614" },
  ],
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Render per request so Next.js can put the CSP nonce from proxy.ts on its scripts.
  await connection();
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen antialiased">
        <a
          href="#main"
          className="sr-only rounded-sm bg-scrub px-4 py-2 font-semibold text-on-scrub focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10"
        >
          {messages.site.skip}
        </a>
        <p role="status" className="border-b border-line bg-card px-4 py-2 text-center text-sm text-iodine">
          {messages.site.testnetBanner}
        </p>
        <ClinicSessionProvider>
          <SiteNav />
          {children}
        </ClinicSessionProvider>
      </body>
    </html>
  );
}
