import type { Metadata } from "next";

import { TvRoomView } from "@/components/tv-room/tv-room-view";

export const metadata: Metadata = {
  title: "TV Room | نمایش املاک ویژه",
  description:
    "نمایش تمام‌صفحه املاک ویژه برای تلویزیون دفتر — بدون نیاز به ورود.",
  robots: { index: false, follow: false },
};

/**
 * Public digital-signage board for office TVs.
 * Data source: landing featured listings (same CMS picks as the site).
 */
export default function TvRoomPage() {
  return <TvRoomView />;
}
