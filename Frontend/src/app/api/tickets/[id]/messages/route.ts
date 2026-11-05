import { NextResponse } from "next/server";
import { forwardToKaraPardaz } from "@/lib/karapardaz-client";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  try {
    const body = await request.json();
    const res = await forwardToKaraPardaz(`/api/v1/tickets/${id}/messages`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error("[TICKETS_PROXY_MESSAGE_ERROR]", error);
    return NextResponse.json(
      { ok: false, message: "خطا در ارسال پاسخ به کاراپردازآوند." },
      { status: 502 },
    );
  }
}
