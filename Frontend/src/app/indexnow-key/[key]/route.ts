import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Serves the IndexNow ownership key at /{KEY}.txt via rewrite.
 * Key is public by design (IndexNow protocol); leave INDEXNOW_KEY unset to 404.
 */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ key: string }> },
) {
  const expected = (process.env.INDEXNOW_KEY || "").trim();
  const { key } = await ctx.params;
  const requested = (key || "").trim();

  if (!expected || requested !== expected) {
    return new NextResponse("Not Found", { status: 404 });
  }

  return new NextResponse(expected, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
