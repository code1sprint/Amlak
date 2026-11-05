import { NextResponse } from "next/server";
import { forwardToKaraPardaz } from "@/lib/karapardaz-client";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  try {
    const body = await request.json();
    const res = await forwardToKaraPardaz(`/api/v1/tickets/${id}/close`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error("[TICKETS_PROXY_CLOSE_ERROR]", error);
    return NextResponse.json(
      { ok: false, message: "خطا در بستن تیکت در کاراپردازآوند." },
      { status: 502 },
    );
  }
}
