import { NextRequest, NextResponse } from "next/server";
import {
  getAllCategories,
  getScrapeMeta,
  resolveProvinceParam,
} from "@/lib/facilities";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const province = resolveProvinceParam(sp.get("il") || sp.get("province"));

  const categories = getAllCategories(province);
  const meta = getScrapeMeta(province);

  return NextResponse.json({
    province,
    categories,
    districts: meta.districts,
    scrapedAt: meta.scrapedAt,
  });
}
