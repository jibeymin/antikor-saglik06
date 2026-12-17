import type { ScrapeMeta } from "../types/facility";
import type { ProvinceSlug } from "../types/province";
import { DEFAULT_PROVINCE } from "./provinces";

const pendingRequests = new Map<ProvinceSlug, Promise<ScrapeMeta>>();

export function getHealthMeta(
  province: ProvinceSlug = DEFAULT_PROVINCE,
): Promise<ScrapeMeta> {
  const existingRequest = pendingRequests.get(province);

  if (existingRequest) {
    return existingRequest;
  }

  const params = new URLSearchParams({
    il: province,
  });

  const request = fetch(`/api/health?${params.toString()}`, {
    cache: "no-store",
  })
    .then(async (response) => {
      if (!response.ok) {
        throw new Error("Veri bilgileri alınamadı.");
      }

      const data: ScrapeMeta = await response.json();

      const values = [
        data.totalFacilities,
        data.totalCategories,
        data.withImagesCount,
        data.withLocationCount,
      ];

      if (
        !values.every(
          (value) =>
            typeof value === "number" && Number.isFinite(value) && value >= 0,
        )
      ) {
        throw new Error("Geçersiz istatistik verisi.");
      }

      return data;
    })
    .finally(() => {
      pendingRequests.delete(province);
    });

  pendingRequests.set(province, request);

  return request;
}
