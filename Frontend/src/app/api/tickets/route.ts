import { NextResponse } from "next/server";
import { forwardToKaraPardaz } from "@/lib/karapardaz-client";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const queryString = searchParams.toString();
  const path = `/api/v1/tickets${queryString ? `?${queryString}` : ""}`;

  try {
    const res = await forwardToKaraPardaz(path, { method: "GET" });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error("[TICKETS_PROXY_GET_ERROR]", error);
    return NextResponse.json(
      { ok: false, message: "خطا در برقراری ارتباط با سامانه پشتیبانی کاراپردازآوند." },
      { status: 502 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const res = await forwardToKaraPardaz("/api/v1/tickets", {
      method: "POST",
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error("[TICKETS_PROXY_POST_ERROR]", error);
    return NextResponse.json(
      { ok: false, message: "خطا در ثبت تیکت در سامانه کاراپردازآوند." },
      { status: 502 },
    );
  }
}
