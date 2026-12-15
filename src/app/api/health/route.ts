import { NextRequest, NextResponse } from "next/server";
import {
  getScrapeMeta,
  getSupportedProvinces,
  resolveProvinceParam,
} from "@/lib/facilities";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const province = resolveProvinceParam(sp.get("il") || sp.get("province"));
  const meta = getScrapeMeta(province);
  const provinces = getSupportedProvinces();

  return NextResponse.json({
    status: "ok",
    service: "antikor-saglik-06-api",
    province,
    ...meta,
    provinces,
  });
}
