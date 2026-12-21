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
 * Dana Pro Variable (DanaVF.woff2 — ~71KB) covers all weights 100–900 in one file
 * for body copy, dashboard UI, forms, and prices.
 */
const dana = localFont({
  src: "../../public/Fonts/DanaVF.woff2",
  variable: "--font-dana",
  weight: "100 900",
  style: "normal",
  display: "swap",
  preload: true,
});

/**
 * Pinar — luxury Persian display typeface for headings and hero titles.
 * Includes Medium, SemiBold, Bold, and ExtraBold weights.
 */
const pinar = localFont({
  src: [
    { path: "../../public/Fonts/Pinar-Medium.ttf", weight: "500", style: "normal" },
    { path: "../../public/Fonts/Pinar-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "../../public/Fonts/Pinar-Bold.ttf", weight: "700", style: "normal" },
    { path: "../../public/Fonts/Pinar-ExtraBold.ttf", weight: "800", style: "normal" },
  ],
  variable: "--font-pinar",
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
  const agencyName = agency.name || "املاک پالیز";
  return {
    ...publicLayoutMetadataBase(),
    title: `${agencyName} | خرید، فروش و اجاره املاک`,
    description:
      `جستجو و معرفی فایل‌های تأییدشده، مشاوران متخصص و مسیر شفاف معامله در ${agencyName}؛ خرید خانه، اجاره آپارتمان، رهن و ویلا با کارت عمومی قابل مشاهده.`,
    icons: agencyIconMetadata(agency),
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: agencyName,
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
      className={`${dana.variable} ${pinar.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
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
