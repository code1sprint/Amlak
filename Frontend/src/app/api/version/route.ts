import { NextResponse } from "next/server";
import { getLatestRelease } from "@/constants/changelog";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// Unique timestamp captured at server initialization
const serverStartTime = new Date().toISOString();

export async function GET() {
  const latestRelease = getLatestRelease();
  return NextResponse.json(
    {
      version: latestRelease?.version ?? "1.5.0",
      releaseDate: latestRelease?.date ?? "",
      serverStartTime,
    },
    {
      headers: {
        "Cache-Control": "no-cache, no-store, must-revalidate, max-age=0",
        Pragma: "no-cache",
        Expires: "0",
      },
    }
  );
}
