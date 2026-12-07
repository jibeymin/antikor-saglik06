import type { ScrapeMeta } from "../types/facility";

let pendingRequest: Promise<ScrapeMeta> | null = null;

export function getHealthMeta(): Promise<ScrapeMeta> {
  if (pendingRequest) {
    return pendingRequest;
  }

  pendingRequest = fetch("/api/health", {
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
      pendingRequest = null;
    });

  return pendingRequest;
}
