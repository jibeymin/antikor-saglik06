import { NextRequest, NextResponse } from "next/server";
import { getAllFacilities, resolveProvinceParam } from "@/lib/facilities";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const ilParam = request.nextUrl.searchParams.get("il") || request.nextUrl.searchParams.get("province");
  const province = ilParam ? resolveProvinceParam(ilParam) : "ankara";

  const facilities = getAllFacilities(province);
  let found = facilities.find((f) => f.id === id || f.slug === id);

  // Eğer il parametresi verilmediyse ve Ankara'da bulunamadıysa Adıyaman verisinde de ara
  if (!found && !ilParam) {
    const allProvinces = getAllFacilities("tumu");
    found = allProvinces.find((f) => f.id === id || f.slug === id);
  }

  if (!found) {
    return NextResponse.json(
      { error: "Tesis bulunamadı", id },
      { status: 404 },
    );
  }

  return NextResponse.json({ data: found });
}
