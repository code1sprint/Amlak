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
import { publicLayoutMetadataBase } from "@/lib/seo/metadata";

/**
 * Vazirmatn — preload ONLY 400/500/700 (S7). Extra weights were preloading 9 TTF in prod.
 * Prefer font-bold (700) over font-extrabold/black on public first paint.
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
    ...publicLayoutMetadataBase(),
    title: "املاک پالیز | خرید، فروش و اجاره املاک",
    description:
      "جستجو و معرفی فایل‌های تأییدشده، مشاوران متخصص و مسیر شفاف معامله در املاک پالیز؛ خرید خانه، اجاره آپارتمان، رهن و ویلا با کارت عمومی قابل مشاهده.",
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
      className={`${vazirmatn.variable} h-full antialiased`}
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
