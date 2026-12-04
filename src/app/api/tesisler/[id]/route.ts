import { NextResponse } from "next/server";
import { getAllFacilities } from "@/lib/facilities";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const facilities = getAllFacilities();
  const found = facilities.find((f) => f.id === id || f.slug === id);

  if (!found) {
    return NextResponse.json(
      { error: "Tesis bulunamadı", id },
      { status: 404 },
    );
  }

  return NextResponse.json({ data: found });
}
