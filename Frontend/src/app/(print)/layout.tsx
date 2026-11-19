import type { Metadata } from "next";

import { Providers } from "@/components/providers";
import { AuthGuard } from "@/components/auth/auth-guard";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function PrintLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Providers>
      <AuthGuard>{children}</AuthGuard>
    </Providers>
  );
}
