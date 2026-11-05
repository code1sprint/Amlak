import { NextResponse } from "next/server";
import { forwardToKaraPardaz } from "@/lib/karapardaz-client";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId") || "";

  try {
    const res = await forwardToKaraPardaz(
      `/api/v1/tickets/${id}?userId=${encodeURIComponent(userId)}`,
      { method: "GET" },
    );
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error("[TICKETS_PROXY_DETAIL_ERROR]", error);
    return NextResponse.json(
      { ok: false, message: "خطا در دریافت اطلاعات تیکت." },
      { status: 502 },
    );
  }
}
