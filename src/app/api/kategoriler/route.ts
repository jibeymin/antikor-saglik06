import { NextResponse } from "next/server";
import { getAllCategories, getScrapeMeta } from "@/lib/facilities";

export async function GET() {
  const categories = getAllCategories();
  const meta = getScrapeMeta();

  return NextResponse.json({
    categories,
    districts: meta.districts,
    scrapedAt: meta.scrapedAt,
  });
}
