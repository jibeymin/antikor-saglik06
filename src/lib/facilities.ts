import fs from "node:fs";
import path from "node:path";
import type {
  CategorySummary,
  HealthFacility,
  ScrapeMeta,
} from "@/types/facility";

const DATA_DIR = path.join(process.cwd(), "public", "data");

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

function readJsonFile<T>(fileName: string, fallback: T): T {
  const filePath = path.join(DATA_DIR, fileName);
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
  } catch {
    return fallback;
  }
}

export function getAllFacilities(): HealthFacility[] {
  return readJsonFile<HealthFacility[]>("tesisler.json", []);
}

export function getAllCategories(): CategorySummary[] {
  return readJsonFile<CategorySummary[]>("kategoriler.json", []);
}

export function getScrapeMeta(): ScrapeMeta {
  return readJsonFile<ScrapeMeta>("meta.json", {
    source: "https://ankaraism.saglik.gov.tr/TR-80707/saglik-tesislerimiz.html",
    scrapedAt: new Date(0).toISOString(),
    totalFacilities: 0,
    totalCategories: 0,
    withImagesCount: 0,
    withLocationCount: 0,
    districts: [],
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
