# Senin İçin Satır Satır Kodlama Rehberi (Backend, Bot, Actions & Mobil Retrofit)

Bu dosya **senin** yazacağın tüm dosyaların **birebir tam kodlarını** içerir:
- **Etap 1:** Kök proje ayarları ve ortak veri modeli
- **Etap 2:** Ankara İSM derin kazıyıcı bot (`scripts/scrape-ankara-ism.mjs`) ve GitHub Actions
- **Etap 3:** Backend API uçları (`/api/tesisler`, `/api/tesisler/[id]`, `/api/kategoriler`, `/api/health`)
- **Etap 4:** Android Studio Mobil Retrofit & Tema kodları

---

## Etap 1: Kök Konfigürasyon Dosyaları

### 1.1 `package.json`
**Dosya yolu:** `package.json`

```json
{
  "name": "antikor-saglik-06",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "scrape": "node scripts/scrape-ankara-ism.mjs",
    "scrape:geocode": "node scripts/scrape-ankara-ism.mjs --geocode"
  },
  "dependencies": {
    "cheerio": "^1.0.0",
    "lucide-react": "^0.475.0",
    "next": "^15.2.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "xlsx": "^0.18.5"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4.0.0",
    "@types/node": "^22.13.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "tailwindcss": "^4.0.0",
    "typescript": "^5.7.3"
  }
}
```

### 1.2 `tsconfig.json`
**Dosya yolu:** `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

### 1.3 `postcss.config.mjs`
**Dosya yolu:** `postcss.config.mjs`

```javascript
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
```

### 1.4 `next.config.ts`
**Dosya yolu:** `next.config.ts`

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "dosyaism.saglik.gov.tr",
      },
      {
        protocol: "https",
        hostname: "ankaraism.saglik.gov.tr",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET, OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "Content-Type, Authorization" },
        ],
      },
      {
        source: "/data/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Cache-Control", value: "public, max-age=3600, s-maxage=3600" },
        ],
      },
    ];
  },
};

export default nextConfig;
```

### 1.5 `vercel.json`
**Dosya yolu:** `vercel.json`

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "nextjs",
  "regions": ["fra1"]
}
```

### 1.6 Ortak Veri Modeli (`src/types/facility.ts`)
**Dosya yolu:** `src/types/facility.ts`

```typescript
export interface FacilityLocation {
  lat: number | null;
  lng: number | null;
  source: "google_maps_iframe" | "nominatim_geocode" | null;
  mapEmbedUrl: string | null;
  googleMapsUrl: string | null;
}

export interface FacilityAttachment {
  title: string;
  url: string;
  type: "xlsx" | "pdf" | "doc" | "other";
}

export interface FacilitySubPage {
  title: string;
  url: string;
  phones: string[];
  address: string | null;
  images: string[];
  mapEmbedUrl: string | null;
  lat: number | null;
  lng: number | null;
}

export interface HealthFacility {
  id: string;
  name: string;
  slug: string;
  category: string;
  categoryId: string;
  district: string | null;
  address: string | null;
  phones: string[];
  primaryPhone: string | null;
  website: string | null;
  email: string | null;
  bedCapacity: number | null;
  specializedServices: string[];
  subHospitals: string[];
  images: string[];
  thumbnailUrl: string | null;
  location: FacilityLocation;
  attachments: FacilityAttachment[];
  subPages: FacilitySubPage[];
  rawNotes: string | null;
  sourceUrl: string;
  updatedAt: string;
}

export interface CategorySummary {
  id: string;
  name: string;
  slug: string;
  sourceUrl: string;
  count: number;
}

export interface ScrapeMeta {
  source: string;
  scrapedAt: string;
  totalFacilities: number;
  totalCategories: number;
  withImagesCount: number;
  withLocationCount: number;
  districts: string[];
}

export interface FacilityApiResponse {
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    scrapedAt: string;
  };
  data: Array<HealthFacility & { distanceKm?: number }>;
}
```

> Bu dosyaları ekledikten sonra terminalde `npm install` çalıştır.

---

## Etap 2: Ankara İSM Derin Kazıyıcı Bot ve GitHub Actions

### 2.1 Derin Kazıyıcı Bot (`scripts/scrape-ankara-ism.mjs`)
**Dosya yolu:** `scripts/scrape-ankara-ism.mjs`

```javascript
/**
 * Ankara İl Sağlık Müdürlüğü Derin Veri Çekici Bot
 * Hedef: https://ankaraism.saglik.gov.tr/TR-80707/saglik-tesislerimiz.html
 *
 * Çıktılar:
 *  - public/data/tesisler.json
 *  - public/data/kategoriler.json
 *  - public/data/meta.json
 *
 * Kullanım:
 *  node scripts/scrape-ankara-ism.mjs            # Hızlı çekim (sayfalardan gelen tüm konumlar)
 *  node scripts/scrape-ankara-ism.mjs --geocode  # Eksik koordinatları Nominatim ile tamamlar
 */

import fs from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";
import * as XLSX from "xlsx";

const BASE_URL = "https://ankaraism.saglik.gov.tr";
const ROOT_URL = `${BASE_URL}/TR-80707/saglik-tesislerimiz.html`;
const OUTPUT_DIR = path.join(process.cwd(), "public", "data");
const SHOULD_GEOCODE = process.argv.includes("--geocode");

const ANKARA_DISTRICTS = [
  "Akyurt",
  "Altındağ",
  "Ayaş",
  "Bala",
  "Beypazarı",
  "Çamlıdere",
  "Çankaya",
  "Çubuk",
  "Elmadağ",
  "Etimesgut",
  "Evren",
  "Gölbaşı",
  "Güdül",
  "Haymana",
  "Kahramankazan",
  "Kalecik",
  "Keçiören",
  "Kızılcahamam",
  "Mamak",
  "Nallıhan",
  "Polatlı",
  "Pursaklar",
  "Sincan",
  "Şereflikoçhisar",
  "Yenimahalle",
];

const USER_AGENT =
  "AntikorSaglik06Bot/1.0 (+https://github.com/jibeymin/antikor-saglik06)";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cleanText(text) {
  return (text || "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeTr(text) {
  return (text || "")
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

function slugify(text) {
  return normalizeTr(text)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function extractTrId(url) {
  const m = String(url || "").match(/\/TR-(\d+)\//i);
  return m ? m[1] : null;
}

function absoluteUrl(href, base = BASE_URL) {
  if (!href) return null;
  try {
    return new URL(href.trim(), base).href;
  } catch {
    return null;
  }
}

async function fetchHtml(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.5",
        },
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.text();
    } catch (err) {
      if (attempt === retries) throw err;
      await sleep(700 * attempt);
    }
  }
}

async function fetchBuffer(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const ab = await res.arrayBuffer();
  return Buffer.from(ab);
}

/**
 * Google Maps embed / URL içinden koordinat çıkarır.
 */
function parseCoordinatesFromMapUrl(url) {
  if (!url) return { lat: null, lng: null };
  const pbMatch = url.match(/!2d(-?\d+\.\d+)!3d(-?\d+\.\d+)/);
  if (pbMatch) {
    const lng = Number(pbMatch[1]);
    const lat = Number(pbMatch[2]);
    if (lat > 35 && lat < 43 && lng > 25 && lng < 46) {
      return { lat, lng };
    }
  }
  const atMatch = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (lat > 35 && lat < 43 && lng > 25 && lng < 46) {
      return { lat, lng };
    }
  }
  const qMatch = url.match(/[?&](?:q|ll|center)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/i);
  if (qMatch) {
    const lat = Number(qMatch[1]);
    const lng = Number(qMatch[2]);
    if (lat > 35 && lat < 43 && lng > 25 && lng < 46) {
      return { lat, lng };
    }
  }
  return { lat: null, lng: null };
}

function detectDistrict(...texts) {
  const combined = normalizeTr(texts.filter(Boolean).join(" "));
  for (const d of ANKARA_DISTRICTS) {
    const nd = normalizeTr(d);
    const re = new RegExp(`(^|[^a-z])${nd}([^a-z]|$)`, "i");
    if (re.test(combined)) return d;
  }
  return null;
}

function extractPhones(text) {
  if (!text) return [];
  const matches =
    text.match(/(?:\+?90\s*)?(?:0\s*)?(?:\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}|\b312[\s.-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}\b)/g) ||
    [];
  const set = new Set();
  for (const raw of matches) {
    const digits = raw.replace(/\D/g, "");
    if (digits.length === 10 && digits.startsWith("312")) {
      set.add(`0${digits}`);
    } else if (digits.length === 11 && digits.startsWith("0")) {
      set.add(digits);
    } else if (digits.length === 12 && digits.startsWith("90")) {
      set.add(`0${digits.slice(2)}`);
    } else if (digits.length >= 10) {
      set.add(cleanText(raw));
    }
  }
  return [...set];
}

function extractEmails(text) {
  const m = (text || "").match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return m ? m[0].toLowerCase() : null;
}

function parseContentBlock($, rootEl, sourceUrl) {
  const clone = $(rootEl).clone();
  const images = new Set();

  clone.find("ul.adasoftPhotoBox a").each((_, a) => {
    const href = absoluteUrl($(a).attr("href"), sourceUrl);
    if (href && /\.(png|jpe?g|webp|gif)$/i.test(href)) {
      images.add(href);
    }
  });

  clone.find("img").each((_, img) => {
    const src = absoluteUrl($(img).attr("src"), sourceUrl);
    if (src && !/WebResource|sablon|logo|icon|bayrak/i.test(src)) {
      const fullRes = src.replace(/\/Resim\/(\d+)\/1\//, "/Resim/$1/0/");
      images.add(fullRes);
    }
  });

  let mapEmbedUrl = null;
  let lat = null;
  let lng = null;
  clone.find("iframe").each((_, iframe) => {
    const src = $(iframe).attr("src") || "";
    if (/google\.com\/maps|maps\.google/i.test(src)) {
      mapEmbedUrl = src;
      const coords = parseCoordinatesFromMapUrl(src);
      if (coords.lat && coords.lng) {
        lat = coords.lat;
        lng = coords.lng;
      }
    }
  });

  const attachments = [];
  let website = null;
  clone.find("a").each((_, a) => {
    const href = absoluteUrl($(a).attr("href"), sourceUrl);
    const linkText = cleanText($(a).text());
    if (!href || href.startsWith("javascript:")) return;

    if (/\.(xlsx?|pdf|docx?)(\?|$)/i.test(href)) {
      const extMatch = href.match(/\.(xlsx?|pdf|docx?)(\?|$)/i);
      const ext = extMatch ? extMatch[1].toLowerCase() : "other";
      const type = ext.startsWith("xls")
        ? "xlsx"
        : ext === "pdf"
        ? "pdf"
        : ext.startsWith("doc")
        ? "doc"
        : "other";
      attachments.push({
        title: linkText || path.basename(new URL(href).pathname),
        url: href,
        type,
      });
      return;
    }

    if (/google\.com\/maps|maps\.app\.goo\.gl/i.test(href)) {
      if (!lat || !lng) {
        const c = parseCoordinatesFromMapUrl(href);
        if (c.lat && c.lng) {
          lat = c.lat;
          lng = c.lng;
        }
      }
      return;
    }

    if (!linkText) return;
    if (
      /^https?:\/\//i.test(href) &&
      !href.includes("ankaraism.saglik.gov.tr") &&
      !href.includes("dosyaism.saglik.gov.tr")
    ) {
      website = href;
    }
  });

  clone.find("br").replaceWith("\n");
  clone.find("p, div, tr, li, h1, h2, h3, h4, h5").each((_, el) => {
    $(el).append("\n");
  });
  const rawText = clone
    .text()
    .replace(/\u00a0/g, " ")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");

  const bedMatch = rawText.match(/Yatak Kapasitesi\s*:\s*([\d.]+)/i);
  const bedCapacity = bedMatch ? Number(bedMatch[1].replace(/\./g, "")) : null;

  let address = null;
  const addrMatch = rawText.match(/(?:Adres|ADRES)\s*:\s*([^\n]+)/i);
  if (addrMatch) {
    address = cleanText(addrMatch[1]);
  } else {
    const fallbackAddr = rawText
      .split("\n")
      .find((line) => /\b(MAH\.|MAHALLESİ|CAD\.|CADDESİ|BULVARI|BLV\.|SOK\.|SOKAK)\b/i.test(line));
    if (fallbackAddr) address = cleanText(fallbackAddr);
  }

  const lines = rawText.split("\n");
  const specializedServices = [];
  const subHospitals = [];
  let section = null;
  for (const line of lines) {
    if (/^Özellikli Hizmetler\s*:?$/i.test(line)) {
      section = "services";
      continue;
    }
    if (/^Hastaneler\s*:?$/i.test(line)) {
      section = "hospitals";
      continue;
    }
    if (/^(Adres|Telefon|İnternet Sitesi|Yatak Kapasitesi)\s*:/i.test(line)) {
      section = null;
      continue;
    }
    if (section === "services" && line.startsWith("-")) {
      specializedServices.push(cleanText(line.slice(1)));
    } else if (section === "hospitals" && line.startsWith("-")) {
      subHospitals.push(cleanText(line.slice(1)));
    }
  }

  const phones = extractPhones(rawText);
  const email = extractEmails(rawText);

  return {
    images: [...images],
    mapEmbedUrl,
    lat,
    lng,
    website,
    attachments,
    bedCapacity,
    address,
    phones,
    email,
    specializedServices,
    subHospitals,
    rawText,
  };
}

function parseFacilityTable($, tableEl, category, sourceUrl) {
  const rows = [];
  const headers = [];
  $(tableEl)
    .find("tr")
    .each((idx, tr) => {
      const cells = $(tr)
        .find("th, td")
        .map((_, td) => cleanText($(td).text()))
        .get();
      if (cells.length < 3) return;
      if (idx === 0 || cells.some((c) => /MERKEZİN ADI|TESİS|HASTANE|ADRES/i.test(c))) {
        if (headers.length === 0) {
          headers.push(...cells.map((c) => normalizeTr(c)));
        }
        return;
      }

      const colIndex = (patterns) =>
        headers.findIndex((h) => patterns.some((p) => h.includes(p)));

      const iDist = colIndex(["ilce"]);
      const iName = colIndex(["adi", "tesis", "hastane", "merkez"]);
      const iAddr = colIndex(["adres"]);
      const iTel = colIndex(["telefon", "tel"]);

      const name = (iName >= 0 ? cells[iName] : cells[2] || cells[1]) || "";
      if (!name || /^\d+$/.test(name)) return;

      const address = iAddr >= 0 ? cells[iAddr] : cells[3] || null;
      const district =
        (iDist >= 0 ? cells[iDist] : null) || detectDistrict(address, name);
      const phoneRaw = iTel >= 0 ? cells[iTel] : cells[4] || "";
      const phones = extractPhones(phoneRaw);

      rows.push({
        id: `tbl-${slugify(name)}`,
        name,
        slug: slugify(name),
        category: category.name,
        categoryId: category.id,
        district: district || detectDistrict(address, name),
        address: address || null,
        phones,
        primaryPhone: phones[0] || null,
        website: null,
        email: null,
        bedCapacity: null,
        specializedServices: [],
        subHospitals: [],
        images: [],
        thumbnailUrl: null,
        location: {
          lat: null,
          lng: null,
          source: null,
          mapEmbedUrl: null,
          googleMapsUrl: null,
        },
        attachments: [],
        subPages: [],
        rawNotes: null,
        sourceUrl,
        updatedAt: new Date().toISOString(),
      });
    });
  return rows;
}

async function parseExcelFacilities(attachment, category) {
  try {
    const buf = await fetchBuffer(attachment.url);
    const wb = XLSX.read(buf, { type: "buffer" });
    const facilities = [];

    for (const sheetName of wb.SheetNames) {
      const sheet = wb.Sheets[sheetName];
      const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
      if (matrix.length < 2) continue;

      let headerIdx = matrix.findIndex((row) => {
        const nonEmpty = row.filter((c) => cleanText(String(c)).length > 0);
        return (
          nonEmpty.length >= 3 &&
          row.some((cell) => /HASTANE|TESİS|KURULUŞ|KURUM|ADI/i.test(String(cell)))
        );
      });
      if (headerIdx === -1) headerIdx = 0;

      const headers = matrix[headerIdx].map((c) => normalizeTr(String(c)));
      const findCol = (keys) =>
        headers.findIndex((h) => keys.some((k) => h.includes(k)));

      const iName = findCol(["hastane", "tesis", "kurulus", "kurum", "adi"]);
      const iDist = findCol(["ilce"]);
      const iAddr = findCol(["adres"]);
      const iTel = findCol(["santral", "telefon", "tel", "iletisim", "numara"]);
      const iEmail = findCol(["kep", "eposta", "e-posta", "mail"]);
      const iWeb = findCol(["web", "site", "internet"]);
      const iBed = findCol(["yatak"]);

      for (let r = headerIdx + 1; r < matrix.length; r++) {
        const row = matrix[r].map((c) => cleanText(String(c)));
        const name = iName >= 0 ? row[iName] : row[1] || row[0];
        if (!name || name.length < 4 || /^(sira|sayi|toplam|not)/i.test(normalizeTr(name))) continue;

        const address = iAddr >= 0 ? row[iAddr] || null : null;
        const district =
          detectDistrict(iDist >= 0 ? row[iDist] : null, address, name) ||
          (iDist >= 0 && row[iDist] ? row[iDist] : null);
        const phones = iTel >= 0 ? extractPhones(row[iTel]) : [];
        const emailRaw = iEmail >= 0 ? row[iEmail] : "";
        const email = extractEmails(emailRaw);
        const websiteRaw = iWeb >= 0 ? row[iWeb] : "";
        const website =
          websiteRaw && /\.[a-z]{2,}/i.test(websiteRaw)
            ? websiteRaw.startsWith("http")
              ? websiteRaw
              : `https://${websiteRaw}`
            : null;
        const bedNum =
          iBed >= 0 && /^\d+$/.test(row[iBed].replace(/\D/g, ""))
            ? Number(row[iBed].replace(/\D/g, ""))
            : null;

        facilities.push({
          id: `xlsx-${slugify(name)}`,
          name,
          slug: slugify(name),
          category: category.name,
          categoryId: category.id,
          district,
          address,
          phones,
          primaryPhone: phones[0] || null,
          website,
          email,
          bedCapacity: bedNum,
          specializedServices: [],
          subHospitals: [],
          images: [],
          thumbnailUrl: null,
          location: {
            lat: null,
            lng: null,
            source: null,
            mapEmbedUrl: null,
            googleMapsUrl: null,
          },
          attachments: [attachment],
          subPages: [],
          rawNotes: `Kaynak Excel: ${attachment.title} (${sheetName})`,
          sourceUrl: attachment.url,
          updatedAt: new Date().toISOString(),
        });
      }
    }
    return facilities;
  } catch (err) {
    console.warn(`[WARN] Excel okunamadı (${attachment.url}):`, err.message);
    return [];
  }
}

async function scrapeFacilityDetail(url, titleHint, category) {
  const html = await fetchHtml(url);
  const $ = cheerio.load(html);

  const pageTitle =
    cleanText($(".page-content-header h5").first().text()) || titleHint;
  const id = extractTrId(url) || slugify(pageTitle);

  const mainParsed = parseContentBlock($, ".page-content-body-hc", url);

  const subPageLinks = [];
  $("#ada_AltSayfalar ul#page_listed li a").each((_, a) => {
    const href = absoluteUrl($(a).attr("href"), url);
    const text = cleanText($(a).text());
    if (href && text) subPageLinks.push({ title: text, url: href });
  });

  const subPages = [];
  for (const sp of subPageLinks.slice(0, 6)) {
    if (/haber|duyuru|etkinlik|video|egitim/i.test(sp.title)) continue;
    await sleep(120);
    try {
      const spHtml = await fetchHtml(sp.url);
      const $sp = cheerio.load(spHtml);
      const parsedSp = parseContentBlock($sp, ".page-content-body-hc", sp.url);
      subPages.push({
        title: sp.title,
        url: sp.url,
        phones: parsedSp.phones,
        address: parsedSp.address,
        images: parsedSp.images,
        mapEmbedUrl: parsedSp.mapEmbedUrl,
        lat: parsedSp.lat,
        lng: parsedSp.lng,
      });

      for (const img of parsedSp.images) {
        if (!mainParsed.images.includes(img)) mainParsed.images.push(img);
      }
      for (const p of parsedSp.phones) {
        if (!mainParsed.phones.includes(p)) mainParsed.phones.push(p);
      }
      if (!mainParsed.address && parsedSp.address) mainParsed.address = parsedSp.address;
      if (!mainParsed.mapEmbedUrl && parsedSp.mapEmbedUrl) {
        mainParsed.mapEmbedUrl = parsedSp.mapEmbedUrl;
      }
      if ((!mainParsed.lat || !mainParsed.lng) && parsedSp.lat && parsedSp.lng) {
        mainParsed.lat = parsedSp.lat;
        mainParsed.lng = parsedSp.lng;
      }
    } catch (err) {
      console.warn(`[WARN] Alt sayfa hatası (${sp.url}):`, err.message);
    }
  }

  const district = detectDistrict(mainParsed.address, pageTitle);
  const googleMapsUrl =
    mainParsed.lat && mainParsed.lng
      ? `https://www.google.com/maps?q=${mainParsed.lat},${mainParsed.lng}`
      : mainParsed.address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${pageTitle} ${mainParsed.address}`
        )}`
      : null;

  return {
    id,
    name: pageTitle,
    slug: slugify(pageTitle),
    category: category.name,
    categoryId: category.id,
    district,
    address: mainParsed.address,
    phones: mainParsed.phones,
    primaryPhone: mainParsed.phones[0] || null,
    website: mainParsed.website,
    email: mainParsed.email,
    bedCapacity: mainParsed.bedCapacity,
    specializedServices: mainParsed.specializedServices,
    subHospitals: mainParsed.subHospitals,
    images: mainParsed.images,
    thumbnailUrl: mainParsed.images[0] || null,
    location: {
      lat: mainParsed.lat,
      lng: mainParsed.lng,
      source: mainParsed.lat && mainParsed.lng ? "google_maps_iframe" : null,
      mapEmbedUrl: mainParsed.mapEmbedUrl,
      googleMapsUrl,
    },
    attachments: mainParsed.attachments,
    subPages,
    rawNotes: null,
    sourceUrl: url,
    updatedAt: new Date().toISOString(),
  };
}

async function scrapeCategory(category, menuLinks = []) {
  console.log(`\n[KATEGORİ] ${category.name} -> ${category.url}`);
  const firstHtml = await fetchHtml(category.url);
  const $first = cheerio.load(firstHtml);

  const facilities = [];

  const pageUrls = [category.url];
  $first("#ada_AltSayfalar_pager a.sayfalandirici_sayfa").each((_, a) => {
    const href = absoluteUrl($first(a).attr("href"), category.url);
    if (href && !pageUrls.includes(href)) pageUrls.push(href);
  });

  const detailLinks = [];
  const seenLinkUrls = new Set();
  const pushDetailLink = (url, name) => {
    if (!url || !name || seenLinkUrls.has(url) || url === category.url) return;
    seenLinkUrls.add(url);
    detailLinks.push({ url, name });
  };

  for (const pUrl of pageUrls) {
    const html = pUrl === category.url ? firstHtml : await fetchHtml(pUrl);
    const $ = cheerio.load(html);
    $("#ada_AltSayfalar ul#page_listed li a").each((_, a) => {
      const href = absoluteUrl($(a).attr("href"), pUrl);
      const name = cleanText($(a).text());
      pushDetailLink(href, name);
    });
    await sleep(100);
  }

  for (const ml of menuLinks) {
    pushDetailLink(ml.url, ml.name);
  }

  if (detailLinks.length > 0) {
    console.log(`  -> ${detailLinks.length} alt tesis sayfası bulundu.`);
    for (const item of detailLinks) {
      try {
        const fac = await scrapeFacilityDetail(item.url, item.name, category);
        facilities.push(fac);
      } catch (err) {
        console.warn(`  [WARN] Tesis çekilemedi (${item.url}):`, err.message);
      }
      await sleep(120);
    }
  }

  const branchHeaders = $first(".pages-content-inner > .page-content-body .page-content-header");
  if (detailLinks.length === 0 && branchHeaders.length > 0) {
    console.log(`  -> ${branchHeaders.length} satır içi (inline) dal bulundu.`);
    branchHeaders.each((idx, hdr) => {
      const title = cleanText($first(hdr).find("h5").text());
      if (!title) return;
      const wrapper = $first("<div></div>");
      let next = $first(hdr).next();
      while (next.length && !next.hasClass("page-content-header") && next.attr("id") !== "ada_AltDAllar") {
        wrapper.append(next.clone());
        next = next.next();
      }
      const parsed = parseContentBlock($first, wrapper, category.url);
      const district = detectDistrict(parsed.address, title);
      facilities.push({
        id: `${category.id}-inline-${idx + 1}`,
        name: title,
        slug: slugify(title),
        category: category.name,
        categoryId: category.id,
        district,
        address: parsed.address,
        phones: parsed.phones,
        primaryPhone: parsed.phones[0] || null,
        website: parsed.website,
        email: parsed.email,
        bedCapacity: parsed.bedCapacity,
        specializedServices: parsed.specializedServices,
        subHospitals: parsed.subHospitals,
        images: parsed.images,
        thumbnailUrl: parsed.images[0] || null,
        location: {
          lat: parsed.lat,
          lng: parsed.lng,
          source: parsed.lat && parsed.lng ? "google_maps_iframe" : null,
          mapEmbedUrl: parsed.mapEmbedUrl,
          googleMapsUrl:
            parsed.lat && parsed.lng
              ? `https://www.google.com/maps?q=${parsed.lat},${parsed.lng}`
              : parsed.address
              ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  `${title} ${parsed.address}`
                )}`
              : null,
        },
        attachments: parsed.attachments,
        subPages: [],
        rawNotes: null,
        sourceUrl: category.url,
        updatedAt: new Date().toISOString(),
      });
    });
  }

  const bodyParsed = parseContentBlock($first, ".page-content-body-hc", category.url);
  if (detailLinks.length === 0 && branchHeaders.length === 0) {
    const tables = $first(".page-content-body-hc table");
    if (tables.length > 0 && !bodyParsed.mapEmbedUrl) {
      tables.each((_, tbl) => {
        const tblFacilities = parseFacilityTable($first, tbl, category, category.url);
        facilities.push(...tblFacilities);
      });
      console.log(`  -> Tablodan ${facilities.length} tesis okundu.`);
    } else if (
      bodyParsed.attachments.some((a) => a.type === "xlsx") &&
      !bodyParsed.address
    ) {
      for (const att of bodyParsed.attachments.filter((a) => a.type === "xlsx")) {
        const xlsxFacilities = await parseExcelFacilities(att, category);
        console.log(`  -> Excel'den (${att.title}) ${xlsxFacilities.length} tesis okundu.`);
        facilities.push(...xlsxFacilities);
      }
    } else if (bodyParsed.address || bodyParsed.mapEmbedUrl || bodyParsed.images.length > 0) {
      facilities.push({
        id: category.id,
        name: category.name,
        slug: slugify(category.name),
        category: category.name,
        categoryId: category.id,
        district: detectDistrict(bodyParsed.address, category.name),
        address: bodyParsed.address,
        phones: bodyParsed.phones,
        primaryPhone: bodyParsed.phones[0] || null,
        website: bodyParsed.website,
        email: bodyParsed.email,
        bedCapacity: bodyParsed.bedCapacity,
        specializedServices: bodyParsed.specializedServices,
        subHospitals: bodyParsed.subHospitals,
        images: bodyParsed.images,
        thumbnailUrl: bodyParsed.images[0] || null,
        location: {
          lat: bodyParsed.lat,
          lng: bodyParsed.lng,
          source: bodyParsed.lat && bodyParsed.lng ? "google_maps_iframe" : null,
          mapEmbedUrl: bodyParsed.mapEmbedUrl,
          googleMapsUrl:
            bodyParsed.lat && bodyParsed.lng
              ? `https://www.google.com/maps?q=${bodyParsed.lat},${bodyParsed.lng}`
              : null,
        },
        attachments: bodyParsed.attachments,
        subPages: [],
        rawNotes: null,
        sourceUrl: category.url,
        updatedAt: new Date().toISOString(),
      });
      console.log(`  -> Tekil tesis sayfası olarak eklendi.`);
    }
  }

  return facilities;
}

async function enrichLocations(facilities, previousById) {
  let geocodedCount = 0;
  for (const fac of facilities) {
    if (fac.location.lat && fac.location.lng) continue;

    const prev = previousById.get(fac.id);
    if (prev?.location?.lat && prev?.location?.lng) {
      fac.location = prev.location;
      continue;
    }

    if (!SHOULD_GEOCODE) continue;

    const query = fac.address
      ? `${fac.name}, ${fac.address}, Ankara, Türkiye`
      : `${fac.name}, ${fac.district || ""} Ankara, Türkiye`;

    try {
      await sleep(1100);
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
        query
      )}`;
      const res = await fetch(url, {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(10000),
      });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json) && json[0]?.lat && json[0]?.lon) {
          fac.location.lat = Number(json[0].lat);
          fac.location.lng = Number(json[0].lon);
          fac.location.source = "nominatim_geocode";
          fac.location.googleMapsUrl = `https://www.google.com/maps?q=${fac.location.lat},${fac.location.lng}`;
          geocodedCount++;
          console.log(`  [GEOCODE] ${fac.name} -> ${fac.location.lat}, ${fac.location.lng}`);
        }
      }
    } catch {
      // Sessiz geç
    }
  }
  if (SHOULD_GEOCODE) {
    console.log(`\n[GEOCODE] Toplam ${geocodedCount} eksik koordinat tamamlandı.`);
  }
}

async function main() {
  console.log("=== Ankara İl Sağlık Müdürlüğü Bot Başlatılıyor ===");
  console.log(`Kaynak: ${ROOT_URL}`);

  const prevMap = new Map();
  const prevPath = path.join(OUTPUT_DIR, "tesisler.json");
  if (fs.existsSync(prevPath)) {
    try {
      const prevData = JSON.parse(fs.readFileSync(prevPath, "utf8"));
      for (const item of prevData) prevMap.set(item.id, item);
    } catch {
      // ignore
    }
  }

  const rootHtml = await fetchHtml(ROOT_URL);
  const $root = cheerio.load(rootHtml);

  const categories = [];
  $root("#ada_AltSayfalar ul#page_listed li a").each((_, a) => {
    const url = absoluteUrl($root(a).attr("href"), ROOT_URL);
    const name = cleanText($root(a).text());
    const id = extractTrId(url) || slugify(name);
    if (url && name) {
      categories.push({ id, name, slug: slugify(name), url });
    }
  });

  console.log(`Toplam ${categories.length} ana kategori bulundu.`);

  const menuByCategoryId = new Map();
  const rootDropdown = $root('a[href="/TR-80707/saglik-tesislerimiz.html"]').closest("li.dropdown");
  rootDropdown.find("> ul.dropdown-menu > li.dropdown-submenu").each((_, catLi) => {
    const catHref = absoluteUrl($root(catLi).children("a").first().attr("href"), ROOT_URL);
    const catId = extractTrId(catHref);
    if (!catId) return;
    const links = [];
    $root(catLi)
      .find("> ul.dropdown-menu > li > a")
      .each((_, a) => {
        const url = absoluteUrl($root(a).attr("href"), ROOT_URL);
        const name = cleanText($root(a).text());
        if (url && name && url !== catHref) links.push({ url, name });
      });
    menuByCategoryId.set(catId, links);
  });

  const allFacilities = [];
  const seenIds = new Set();
  const categorySummaries = [];

  for (const cat of categories) {
    const items = await scrapeCategory(cat, menuByCategoryId.get(cat.id) || []);
    let addedForCat = 0;
    for (const item of items) {
      const uniqueKey = `${item.id}::${item.slug}`;
      if (seenIds.has(uniqueKey)) continue;
      seenIds.add(uniqueKey);
      allFacilities.push(item);
      addedForCat++;
    }
    categorySummaries.push({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      sourceUrl: cat.url,
      count: addedForCat,
    });
  }

  await enrichLocations(allFacilities, prevMap);

  const districts = [...new Set(allFacilities.map((f) => f.district).filter(Boolean))].sort(
    (a, b) => a.localeCompare(b, "tr-TR")
  );

  const meta = {
    source: ROOT_URL,
    scrapedAt: new Date().toISOString(),
    totalFacilities: allFacilities.length,
    totalCategories: categorySummaries.length,
    withImagesCount: allFacilities.filter((f) => f.images.length > 0).length,
    withLocationCount: allFacilities.filter((f) => f.location.lat && f.location.lng).length,
    districts,
  };

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(OUTPUT_DIR, "tesisler.json"),
    JSON.stringify(allFacilities, null, 2),
    "utf8"
  );
  fs.writeFileSync(
    path.join(OUTPUT_DIR, "kategoriler.json"),
    JSON.stringify(categorySummaries, null, 2),
    "utf8"
  );
  fs.writeFileSync(
    path.join(OUTPUT_DIR, "meta.json"),
    JSON.stringify(meta, null, 2),
    "utf8"
  );

  console.log("\n=== TAMAMLANDI ===");
  console.log(`Toplam Tesis   : ${meta.totalFacilities}`);
  console.log(`Görselli Tesis : ${meta.withImagesCount}`);
  console.log(`Konumlu Tesis  : ${meta.withLocationCount}`);
  console.log(`İlçe Sayısı    : ${meta.districts.length}`);
}

main().catch((err) => {
  console.error("Bot hatası:", err);
  process.exit(1);
});
```

### 2.2 GitHub Actions Otomasyonu (`.github/workflows/scrape-and-deploy.yml`)
**Dosya yolu:** `.github/workflows/scrape-and-deploy.yml`

```yaml
name: Ankara Sağlık Tesisleri Bot

on:
  schedule:
    # Her gün Türkiye saati ile 04:00'te (UTC 01:00) otomatik çalışır
    - cron: "0 1 * * *"
  workflow_dispatch:
    inputs:
      geocode:
        description: "Eksik konumları Nominatim ile tamamla"
        required: false
        default: "true"
        type: boolean

permissions:
  contents: write

jobs:
  scrape-and-commit:
    runs-on: ubuntu-latest
    steps:
      - name: Depoyu çek
        uses: actions/checkout@v4

      - name: Node.js kur
        uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: "npm"

      - name: Bağımlılıkları yükle
        run: npm ci

      - name: Ankara İSM Botunu çalıştır
        run: |
          if [ "${{ github.event.inputs.geocode }}" = "false" ]; then
            npm run scrape
          else
            npm run scrape:geocode
          fi

      - name: Değişiklikleri GitHub'a kaydet (Vercel otomatik deploy eder)
        run: |
          git config user.name "antikor-saglik-bot"
          git config user.email "bot@antikor-saglik-06.local"
          git add public/data/
          if git diff --staged --quiet; then
            echo "Veride değişiklik yok."
          else
            git commit -m "chore(data): Ankara sağlık tesisleri otomatik güncellendi [skip ci]"
            git push
          fi
```

---

## Etap 3: Backend Yardımcı Katmanı ve REST API Uçları

### 3.1 Veri Okuma & Mesafe Hesaplama (`src/lib/facilities.ts`)
**Dosya yolu:** `src/lib/facilities.ts`

```typescript
import fs from "node:fs";
import path from "node:path";
import type { CategorySummary, HealthFacility, ScrapeMeta } from "@/types/facility";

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
  lng2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}
```

### 3.2 `GET /api/tesisler` (`src/app/api/tesisler/route.ts`)
**Dosya yolu:** `src/app/api/tesisler/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import {
  getAllFacilities,
  getScrapeMeta,
  haversineKm,
  normalizeTurkish,
} from "@/lib/facilities";
import type { HealthFacility } from "@/types/facility";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const q = normalizeTurkish(sp.get("q") || "");
  const kategori = normalizeTurkish(sp.get("kategori") || "");
  const ilce = normalizeTurkish(sp.get("ilce") || "");
  const hasLocation = sp.get("hasLocation") === "true";
  const hasImage = sp.get("hasImage") === "true";

  const userLat = sp.get("lat") ? Number(sp.get("lat")) : null;
  const userLng = sp.get("lng") ? Number(sp.get("lng")) : null;

  const page = Math.max(1, Number(sp.get("sayfa") || sp.get("page") || 1));
  const limit = Math.min(250, Math.max(1, Number(sp.get("limit") || 50)));

  const all = getAllFacilities();
  const meta = getScrapeMeta();

  let filtered: Array<HealthFacility & { distanceKm?: number }> = all.filter((item) => {
    if (kategori && kategori !== "tumu") {
      const catMatch =
        normalizeTurkish(item.category).includes(kategori) ||
        normalizeTurkish(item.categoryId) === kategori;
      if (!catMatch) return false;
    }

    if (ilce && ilce !== "tumu") {
      if (!item.district || normalizeTurkish(item.district) !== ilce) return false;
    }

    if (hasLocation && (!item.location.lat || !item.location.lng)) return false;
    if (hasImage && item.images.length === 0) return false;

    if (q) {
      const haystack = normalizeTurkish(
        [
          item.name,
          item.category,
          item.district,
          item.address,
          ...item.specializedServices,
          ...item.subHospitals,
        ]
          .filter(Boolean)
          .join(" ")
      );
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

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
              item.location.lng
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
    },
    data: paginated,
  });
}
```

### 3.3 `GET /api/tesisler/[id]` (`src/app/api/tesisler/[id]/route.ts`)
**Dosya yolu:** `src/app/api/tesisler/[id]/route.ts`

```typescript
import { NextResponse } from "next/server";
import { getAllFacilities } from "@/lib/facilities";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const facilities = getAllFacilities();
  const found = facilities.find((f) => f.id === id || f.slug === id);

  if (!found) {
    return NextResponse.json(
      { error: "Tesis bulunamadı", id },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: found });
}
```

### 3.4 `GET /api/kategoriler` (`src/app/api/kategoriler/route.ts`)
**Dosya yolu:** `src/app/api/kategoriler/route.ts`

```typescript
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
```

### 3.5 `GET /api/health` (`src/app/api/health/route.ts`)
**Dosya yolu:** `src/app/api/health/route.ts`

```typescript
import { NextResponse } from "next/server";
import { getScrapeMeta } from "@/lib/facilities";

export async function GET() {
  const meta = getScrapeMeta();
  return NextResponse.json({
    status: "ok",
    service: "antikor-saglik-06-api",
    ...meta,
  });
}
```

---

## Etap 4: Android Studio Mobil Uygulama (Kotlin + Retrofit2)

### 4.1 `build.gradle.kts` (App Modülü)
```kotlin
dependencies {
    implementation("com.squareup.retrofit2:retrofit:2.11.0")
    implementation("com.squareup.retrofit2:converter-gson:2.11.0")
    implementation("com.squareup.okhttp3:logging-interceptor:4.12.0")
    implementation("io.coil-kt:coil-compose:2.7.0")
}
```

### 4.2 `AndroidManifest.xml` İzinleri
```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
```

### 4.3 DTO Modelleri (`mobile/TesisModels.kt`)
```kotlin
package com.antikor.saglik06.data.model

data class FacilityApiResponse(
    val meta: ApiMeta,
    val data: List<HealthFacilityDto>
)

data class SingleFacilityResponse(
    val data: HealthFacilityDto
)

data class ApiMeta(
    val total: Int,
    val page: Int,
    val limit: Int,
    val totalPages: Int,
    val scrapedAt: String
)

data class CategoriesResponse(
    val categories: List<CategoryDto>,
    val districts: List<String>,
    val scrapedAt: String
)

data class CategoryDto(
    val id: String,
    val name: String,
    val slug: String,
    val sourceUrl: String,
    val count: Int
)

data class HealthFacilityDto(
    val id: String,
    val name: String,
    val slug: String,
    val category: String,
    val categoryId: String,
    val district: String?,
    val address: String?,
    val phones: List<String>,
    val primaryPhone: String?,
    val website: String?,
    val email: String?,
    val bedCapacity: Int?,
    val specializedServices: List<String>,
    val subHospitals: List<String>,
    val images: List<String>,
    val thumbnailUrl: String?,
    val location: FacilityLocationDto,
    val attachments: List<AttachmentDto>,
    val sourceUrl: String,
    val updatedAt: String,
    val distanceKm: Double? = null
)

data class FacilityLocationDto(
    val lat: Double?,
    val lng: Double?,
    val source: String?,
    val mapEmbedUrl: String?,
    val googleMapsUrl: String?
)

data class AttachmentDto(
    val title: String,
    val url: String,
    val type: String
)
```

### 4.4 Retrofit Servisi (`mobile/SaglikApiService.kt`)
```kotlin
package com.antikor.saglik06.data.remote

import com.antikor.saglik06.data.model.CategoriesResponse
import com.antikor.saglik06.data.model.FacilityApiResponse
import com.antikor.saglik06.data.model.HealthFacilityDto
import com.antikor.saglik06.data.model.SingleFacilityResponse
import retrofit2.http.GET
import retrofit2.http.Path
import retrofit2.http.Query

interface SaglikApiService {

    @GET("api/tesisler")
    suspend fun getFacilities(
        @Query("q") query: String? = null,
        @Query("kategori") category: String? = null,
        @Query("ilce") district: String? = null,
        @Query("hasLocation") hasLocation: Boolean? = null,
        @Query("lat") lat: Double? = null,
        @Query("lng") lng: Double? = null,
        @Query("sayfa") page: Int = 1,
        @Query("limit") limit: Int = 50
    ): FacilityApiResponse

    @GET("api/tesisler/{id}")
    suspend fun getFacilityById(
        @Path("id") id: String
    ): SingleFacilityResponse

    @GET("api/kategoriler")
    suspend fun getCategories(): CategoriesResponse

    @GET("data/tesisler.json")
    suspend fun getAllFacilitiesRawJson(): List<HealthFacilityDto>
}
```

### 4.5 Retrofit İstemcisi (`mobile/RetrofitClient.kt`)
```kotlin
package com.antikor.saglik06.data.remote

import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory

object RetrofitClient {
    // Vercel'den alacağınız canlı domain (sonunda / işareti olmalı)
    private const val BASE_URL = "https://antikor-saglik06.vercel.app/"

    val api: SaglikApiService by lazy {
        Retrofit.Builder()
            .baseUrl(BASE_URL)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(SaglikApiService::class.java)
    }
}
```

### 4.6 Compose Tema Renkleri (`mobile/Color.kt`)
```kotlin
package com.antikor.saglik06.ui.theme

import androidx.compose.ui.graphics.Color

// Midnight Navy (Dark)
val MidnightBg = Color(0xFF00082D)
val MidnightSurface = Color(0xFF07143C)
val MidnightCard = Color(0xFF0D1C4D)
val MidnightElevated = Color(0xFF15275A)
val MidnightSilver = Color(0xFFB4B4B4)
val MidnightText = Color(0xFFF2F4FF)

// Light Theme
val LightBg = Color(0xFFF2F4FF)
val LightSurface = Color(0xFFFFFFFF)
val LightCard = Color(0xFFFFFFFF)
val LightElevated = Color(0xFFE7EBF7)
val LightSecondaryText = Color(0xFF475569)
val LightText = Color(0xFF00082D)
```
