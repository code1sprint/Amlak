import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "برگه PDF",
};

export default function PrintPropertiesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
