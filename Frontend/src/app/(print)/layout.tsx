import { Providers } from "@/components/providers";
import { AuthGuard } from "@/components/auth/auth-guard";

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
