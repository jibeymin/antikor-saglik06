import { NextResponse } from "next/server";
import { getScrapeMeta } from "@/lib/facilities";

export async function GET() {
  const meta = getScrapeMeta();
  return NextResponse.json({
    status: "ok",
    service: "antikor-saglik-06-api",
    ...meta,
  });
}
