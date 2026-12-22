import { NextRequest, NextResponse } from "next/server";
import {
  getAllFacilities,
  getScrapeMeta,
  haversineKm,
  normalizeTurkish,
  resolveProvinceParam,
} from "@/lib/facilities";
import type { HealthFacility } from "@/types/facility";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const province = resolveProvinceParam(sp.get("il") || sp.get("province"));
  const q = normalizeTurkish(sp.get("q") || "");
  const kategori = normalizeTurkish(sp.get("kategori") || "");
  const ilce = normalizeTurkish(sp.get("ilce") || "");
  const hasLocation = sp.get("hasLocation") === "true";
  const hasImage = sp.get("hasImage") === "true";

  const userLat = sp.get("lat") ? Number(sp.get("lat")) : null;
  const userLng = sp.get("lng") ? Number(sp.get("lng")) : null;

  const rawPage = Number(sp.get("sayfa") || sp.get("page") || 1);
  const rawLimit = Number(sp.get("limit") || 50);
  const page = Number.isFinite(rawPage) ? Math.max(1, Math.trunc(rawPage)) : 1;
  const limit = Number.isFinite(rawLimit)
    ? Math.min(250, Math.max(1, Math.trunc(rawLimit)))
    : 50;

  const all = getAllFacilities(province);
  const meta = getScrapeMeta(province);

  let filtered: Array<HealthFacility & { distanceKm?: number }> = all.filter(
    (item) => {
      if (kategori && kategori !== "tumu") {
        const catMatch =
          normalizeTurkish(item.category).includes(kategori) ||
          normalizeTurkish(item.categoryId) === kategori;
        if (!catMatch) return false;
      }

      if (ilce && ilce !== "tumu") {
        if (!item.district || normalizeTurkish(item.district) !== ilce)
          return false;
      }

      if (
        hasLocation &&
        (typeof item.location?.lat !== "number" ||
          typeof item.location?.lng !== "number" ||
          !Number.isFinite(item.location.lat) ||
          !Number.isFinite(item.location.lng))
      )
        return false;
      if (hasImage && item.images.length === 0) return false;

      if (q) {
        const haystack = normalizeTurkish(
          [
            item.name,
            item.category,
            item.province,
            item.district,
            item.address,
            ...item.specializedServices,
            ...item.subHospitals,
          ]
            .filter(Boolean)
            .join(" "),
        );
        if (!haystack.includes(q)) return false;
      }

      return true;
    },
  );

  if (
    userLat !== null &&
    userLng !== null &&
    !Number.isNaN(userLat) &&
    !Number.isNaN(userLng)
  ) {
    filtered = filtered
      .map((item) => {
        if (item.location.lat && item.location.lng) {
          return {
            ...item,
            distanceKm: haversineKm(
              userLat,
              userLng,
              item.location.lat,
              item.location.lng,
            ),
          };
        }
        return item;
      })
      .sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const paginated = filtered.slice(start, start + limit);

  return NextResponse.json({
    meta: {
      total,
      page,
      limit,
      totalPages,
      scrapedAt: meta.scrapedAt,
      province,
    },
    data: paginated,
  });
}
