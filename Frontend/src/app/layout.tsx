import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { AgencyProvider } from "@/components/agency-provider";
import { LandingContentProvider } from "@/components/landing-content-provider";
import { Toaster } from "@/components/ui/sonner";
import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";
import {
  agencyIconMetadata,
  fetchAgencyForMetadata,
} from "@/lib/agency-icons";

/**
 * Vazirmatn — Core high-usage weights preloaded for instant above-the-fold render:
 *   • Regular (400) → Body text
 *   • Medium  (500) → Form controls, badges, buttons
 *   • Bold    (700) → Titles and headings
 */
const vazirmatn = localFont({
  src: [
    { path: "../../public/Fonts/Vazirmatn-Regular.ttf", weight: "400", style: "normal" },
    { path: "../../public/Fonts/Vazirmatn-Medium.ttf", weight: "500", style: "normal" },
    { path: "../../public/Fonts/Vazirmatn-Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-vazirmatn",
  display: "swap",
  preload: true,
});

/**
 * Secondary weights loaded on-demand (preload: false) to prevent downloading
 * 1.5MB of unused font files during initial page load.
 */
const vazirmatnExtended = localFont({
  src: [
    { path: "../../public/Fonts/Vazirmatn-Thin.ttf", weight: "100", style: "normal" },
    { path: "../../public/Fonts/Vazirmatn-ExtraLight.ttf", weight: "200", style: "normal" },
    { path: "../../public/Fonts/Vazirmatn-Light.ttf", weight: "300", style: "normal" },
    { path: "../../public/Fonts/Vazirmatn-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "../../public/Fonts/Vazirmatn-ExtraBold.ttf", weight: "800", style: "normal" },
    { path: "../../public/Fonts/Vazirmatn-Black.ttf", weight: "900", style: "normal" },
  ],
  variable: "--font-vazirmatn-extended",
  display: "swap",
  preload: false,
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#480010" },
    { media: "(prefers-color-scheme: dark)", color: "#1C1214" },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const agency = await fetchAgencyForMetadata();
  return {
    title: "املاک پالیز | خرید، فروش و اجاره املاک",
    description:
      "جستجوی هوشمند املاک، نقشهٔ تعاملی و مشاوران حرفه‌ای در املاک پالیز — خرید، فروش و اجاره با استانداردی لوکس.",
    icons: agencyIconMetadata(agency),
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: "املاک پالیز",
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fa"
      dir="rtl"
      suppressHydrationWarning
      className={`${vazirmatn.variable} ${vazirmatnExtended.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AgencyProvider>
            <LandingContentProvider>
              {children}
              <ServiceWorkerRegister />
              <Toaster />
            </LandingContentProvider>
          </AgencyProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
