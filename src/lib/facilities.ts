import fs from "node:fs";
import path from "node:path";
import type {
  CategorySummary,
  HealthFacility,
  ProvinceSummary,
  ScrapeMeta,
} from "@/types/facility";

export type ProvinceId = "ankara" | "adiyaman";
export type ProvinceFilter = ProvinceId | "tumu";

interface ProvinceConfig {
  id: ProvinceId;
  code: string;
  name: string;
  dataDir: string;
  defaultSource: string;
}

const DATA_ROOT = path.join(process.cwd(), "public", "data");

export const PROVINCES: Record<ProvinceId, ProvinceConfig> = {
  ankara: {
    id: "ankara",
    code: "06",
    name: "Ankara",
    dataDir: DATA_ROOT,
    defaultSource:
      "https://ankaraism.saglik.gov.tr/TR-80707/saglik-tesislerimiz.html",
  },
  adiyaman: {
    id: "adiyaman",
    code: "02",
    name: "Adıyaman",
    dataDir: path.join(DATA_ROOT, "adiyaman"),
    defaultSource:
      "https://adiyamanism.saglik.gov.tr/TR-55740/saglik-tesislerimiz.html",
  },
};

export function normalizeTurkish(text: string): string {
  return text
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c");
}

export function resolveProvinceParam(raw?: string | null): ProvinceFilter {
  const normalized = normalizeTurkish((raw || "").trim());
  if (!normalized || normalized === "ankara" || normalized === "06") {
    return "ankara";
  }
  if (normalized === "adiyaman" || normalized === "02") {
    return "adiyaman";
  }
  if (normalized === "tumu" || normalized === "all" || normalized === "hepsi") {
    return "tumu";
  }
  return "ankara";
}

function readJsonFile<T>(dir: string, fileName: string, fallback: T): T {
  const filePath = path.join(dir, fileName);
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
  } catch {
    return fallback;
  }
}

export function getAllFacilities(
  province: ProvinceFilter = "ankara",
): HealthFacility[] {
  if (province === "tumu") {
    const ankara = readJsonFile<HealthFacility[]>(
      PROVINCES.ankara.dataDir,
      "tesisler.json",
      [],
    ).map((f) => ({
      ...f,
      province: f.province || PROVINCES.ankara.name,
      provinceCode: f.provinceCode || PROVINCES.ankara.code,
    }));
    const adiyaman = readJsonFile<HealthFacility[]>(
      PROVINCES.adiyaman.dataDir,
      "tesisler.json",
      [],
    ).map((f) => ({
      ...f,
      province: f.province || PROVINCES.adiyaman.name,
      provinceCode: f.provinceCode || PROVINCES.adiyaman.code,
    }));
    return [...ankara, ...adiyaman];
  }

  const cfg = PROVINCES[province];
  return readJsonFile<HealthFacility[]>(cfg.dataDir, "tesisler.json", []);
}

export function getAllCategories(
  province: ProvinceFilter = "ankara",
): CategorySummary[] {
  if (province === "tumu") {
    const ankara = readJsonFile<CategorySummary[]>(
      PROVINCES.ankara.dataDir,
      "kategoriler.json",
      [],
    );
    const adiyaman = readJsonFile<CategorySummary[]>(
      PROVINCES.adiyaman.dataDir,
      "kategoriler.json",
      [],
    );
    const bySlug = new Map<string, CategorySummary>();
    for (const cat of [...ankara, ...adiyaman]) {
      const existing = bySlug.get(cat.slug);
      if (existing) {
        existing.count += cat.count;
      } else {
        bySlug.set(cat.slug, { ...cat });
      }
    }
    return [...bySlug.values()];
  }

  const cfg = PROVINCES[province];
  return readJsonFile<CategorySummary[]>(cfg.dataDir, "kategoriler.json", []);
}

export function getScrapeMeta(province: ProvinceFilter = "ankara"): ScrapeMeta {
  if (province === "tumu") {
    const ankaraMeta = getScrapeMeta("ankara");
    const adiyamanMeta = getScrapeMeta("adiyaman");
    const mergedDistricts = [
      ...new Set([...ankaraMeta.districts, ...adiyamanMeta.districts]),
    ].sort((a, b) => a.localeCompare(b, "tr-TR"));
    const latestScraped =
      new Date(ankaraMeta.scrapedAt).getTime() >=
      new Date(adiyamanMeta.scrapedAt).getTime()
        ? ankaraMeta.scrapedAt
        : adiyamanMeta.scrapedAt;

    return {
      province: "Tümü",
      source: `${ankaraMeta.source}, ${adiyamanMeta.source}`,
      scrapedAt: latestScraped,
      totalFacilities:
        ankaraMeta.totalFacilities + adiyamanMeta.totalFacilities,
      totalCategories: getAllCategories("tumu").length,
      withImagesCount: ankaraMeta.withImagesCount + adiyamanMeta.withImagesCount,
      withLocationCount:
        ankaraMeta.withLocationCount + adiyamanMeta.withLocationCount,
      districts: mergedDistricts,
    };
  }

  const cfg = PROVINCES[province];
  return readJsonFile<ScrapeMeta>(cfg.dataDir, "meta.json", {
    province: cfg.name,
    provinceCode: cfg.code,
    source: cfg.defaultSource,
    scrapedAt: new Date(0).toISOString(),
    totalFacilities: 0,
    totalCategories: 0,
    withImagesCount: 0,
    withLocationCount: 0,
    districts: [],
  });
}

export function getSupportedProvinces(): ProvinceSummary[] {
  return (Object.keys(PROVINCES) as ProvinceId[]).map((id) => {
    const cfg = PROVINCES[id];
    const meta = getScrapeMeta(id);
    return {
      id,
      code: cfg.code,
      name: cfg.name,
      source: meta.source,
      totalFacilities: meta.totalFacilities,
      totalCategories: meta.totalCategories,
      withImagesCount: meta.withImagesCount,
      withLocationCount: meta.withLocationCount,
      districts: meta.districts,
      scrapedAt: meta.scrapedAt,
    };
  });
}

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number(
    (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2),
  );
}
