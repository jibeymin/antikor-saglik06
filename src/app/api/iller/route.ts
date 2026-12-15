import { NextResponse } from "next/server";
import { getSupportedProvinces } from "@/lib/facilities";

export async function GET() {
  const provinces = getSupportedProvinces();

  return NextResponse.json({
    provinces,
  });
}
