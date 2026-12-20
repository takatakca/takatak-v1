import { NetworkStatusBanner } from "@/components/network/network-status-banner";
import { PwaRegister } from "@/components/pwa/pwa-register";
import { ClickPendingProvider } from "@/components/ui/click-pending-provider";
import { PWA_THEME_COLOR } from "@/lib/pwa/manifest";
import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { HOME_LANGUAGE_HEADER, serverUiLanguage } from "@/lib/website/home-seo";
import localFont from "next/font/local";
import "./globals.css";

// Not preloaded: the public website uses its own fonts, so preloading these on
// every page only delays the first paint on phones. The dashboard still gets them.
const geistSans = localFont({
  src: "../../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-geist-sans",
  preload: false,
});

const geistMono = localFont({
  src: "../../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-geist-mono",
  preload: false,
});

export const metadata: Metadata = {
  title: "TAKATAK",
  description: "La plateforme officielle de TAKATAK.",
  applicationName: "TAKATAK",
  appleWebApp: { capable: true, title: "TAKATAK", statusBarStyle: "black" },
  other: {
    "facebook-domain-verification": "k0ljn63sckxxmi9vxlf7umsnc4gcfk",
  },
};

// Installable app (PWA): browser bar and phone status bar in the TAKATAK navy.
export const viewport: Viewport = {
  themeColor: PWA_THEME_COLOR,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const lang = serverUiLanguage((await headers()).get(HOME_LANGUAGE_HEADER));
  return (
    <html
      lang={lang}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <NetworkStatusBanner />
        <PwaRegister />
        <ClickPendingProvider>{children}</ClickPendingProvider>
      </body>
    </html>
  );
}
