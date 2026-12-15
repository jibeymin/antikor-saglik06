/**
 * Adıyaman İl Sağlık Müdürlüğü Veri Çekici Bot
 * Hedef: https://adiyamanism.saglik.gov.tr/TR-55740/saglik-tesislerimiz.html
 *
 * Çıktılar:
 *  - public/data/adiyaman/tesisler.json
 *  - public/data/adiyaman/kategoriler.json
 *  - public/data/adiyaman/meta.json
 *
 * Kullanım:
 *  node scripts/scrape-adiyaman-ism.mjs            # Hızlı çekim + alt kurum sitelerinden harita konumu
 *  node scripts/scrape-adiyaman-ism.mjs --geocode  # Eksik koordinatları Nominatim ile tamamlar
 */

import fs from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";

const BASE_URL = "https://adiyamanism.saglik.gov.tr";
const ROOT_URL = `${BASE_URL}/TR-55740/saglik-tesislerimiz.html`;
const OUTPUT_DIR = path.join(process.cwd(), "public", "data", "adiyaman");
const SHOULD_GEOCODE = process.argv.includes("--geocode");

const PROVINCE_NAME = "Adıyaman";
const PROVINCE_CODE = "02";

const ADIYAMAN_DISTRICTS = [
  "Merkez",
  "Besni",
  "Çelikhan",
  "Gerger",
  "Gölbaşı",
  "Kahta",
  "Samsat",
  "Sincik",
  "Tut",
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

function toTitleCaseTr(text) {
  return cleanText(text)
    .toLocaleLowerCase("tr-TR")
    .split(" ")
    .map((word) => {
      if (!word) return "";
      if (word.includes("-")) {
        return word
          .split("-")
          .map((part) =>
            part
              ? part[0].toLocaleUpperCase("tr-TR") + part.slice(1)
              : "",
          )
          .join("-");
      }
      return word[0].toLocaleUpperCase("tr-TR") + word.slice(1);
    })
    .join(" ");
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
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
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

function isValidAdiyamanCoords(lat, lng) {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 37.2 &&
    lat <= 38.5 &&
    lng >= 37.2 &&
    lng <= 39.4
  );
}

function parseCoordinatesFromMapUrl(url) {
  if (!url) return { lat: null, lng: null };
  const pbMatch = url.match(/!2d(-?\d+\.\d+)!3d(-?\d+\.\d+)/);
  if (pbMatch) {
    const lng = Number(pbMatch[1]);
    const lat = Number(pbMatch[2]);
    if (isValidAdiyamanCoords(lat, lng)) {
      return { lat, lng };
    }
  }
  const atMatch = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (isValidAdiyamanCoords(lat, lng)) {
      return { lat, lng };
    }
  }
  const qMatch = url.match(
    /[?&](?:q|ll|center)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/i,
  );
  if (qMatch) {
    const lat = Number(qMatch[1]);
    const lng = Number(qMatch[2]);
    if (isValidAdiyamanCoords(lat, lng)) {
      return { lat, lng };
    }
  }
  return { lat: null, lng: null };
}

function detectDistrict(...texts) {
  const combined = normalizeTr(texts.filter(Boolean).join(" "));
  for (const d of ADIYAMAN_DISTRICTS) {
    const nd = normalizeTr(d);
    const re = new RegExp(`(^|[^a-z])${nd}([^a-z]|$)`, "i");
    if (re.test(combined)) return d;
  }
  return null;
}

function extractPhones(text) {
  if (!text) return [];
  const matches =
    text.match(
      /(?:\+?90\s*)?(?:0\s*)?(?:\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}|\b416[\s.-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}\b|\b444[\s.-]*\d{2}[\s.-]*\d{2}\b)/g,
    ) || [];
  const set = new Set();
  for (const raw of matches) {
    const digits = raw.replace(/\D/g, "");
    if (digits.length === 7 && digits.startsWith("444")) {
      set.add(digits);
    } else if (digits.length === 10 && digits.startsWith("416")) {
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
  const m = (text || "").match(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/,
  );
  return m ? m[0].toLowerCase() : null;
}

function isPlaceholderWebsite(url) {
  if (!url) return true;
  try {
    const u = new URL(url);
    if (
      u.hostname === "adiyamanism.saglik.gov.tr" &&
      (u.pathname === "/" || u.pathname === "")
    ) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

function buildGoogleMapsUrl(name, address, lat, lng) {
  if (lat && lng) {
    return `https://www.google.com/maps?q=${lat},${lng}`;
  }
  if (address) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${name} ${address}`,
    )}`;
  }
  return null;
}

function createFacilityRecord({
  id,
  name,
  category,
  district = null,
  address = null,
  phones = [],
  website = null,
  email = null,
  bedCapacity = null,
  specializedServices = [],
  subHospitals = [],
  images = [],
  lat = null,
  lng = null,
  mapEmbedUrl = null,
  attachments = [],
  subPages = [],
  rawNotes = null,
  sourceUrl,
}) {
  const slug = slugify(name);
  const resolvedDistrict = district || detectDistrict(address, name);
  const googleMapsUrl = buildGoogleMapsUrl(name, address, lat, lng);

  return {
    id,
    name,
    slug,
    category: category.name,
    categoryId: category.id,
    province: PROVINCE_NAME,
    provinceCode: PROVINCE_CODE,
    district: resolvedDistrict,
    address: address || null,
    phones,
    primaryPhone: phones[0] || null,
    website: website || null,
    email: email || null,
    bedCapacity,
    specializedServices,
    subHospitals,
    images,
    thumbnailUrl: images[0] || null,
    location: {
      lat,
      lng,
      source: lat && lng ? "google_maps_iframe" : null,
      mapEmbedUrl,
      googleMapsUrl,
    },
    attachments,
    subPages,
    rawNotes,
    sourceUrl,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Adıyaman İSM kart tabanlı kategori sayfalarını (Hastaneler, İSM, TSM, ADSM, SHM vb.) ayrıştırır.
 */
function parseAdiyamanCards($, category, pageUrl) {
  const body = $("#div_print .page-content-body");
  const cardEls = body.find("div").filter((_, el) => {
    const style = $(el).attr("style") || "";
    if (!/border-radius\s*:\s*12px/i.test(style)) return false;
    const childDivs = $(el).children("div");
    if (childDivs.length < 2) return false;
    const hasFlexRow =
      childDivs.filter((__, ch) =>
        ($(ch).attr("style") || "").includes("display:flex"),
      ).length > 0;
    const hasLink = $(el).children("a").length > 0;
    return hasFlexRow || hasLink;
  });

  const results = [];
  const redirectLinks = [];

  cardEls.each((_, el) => {
    const childDivs = $(el).children("div");
    const title = cleanText(childDivs.eq(1).text());
    if (!title) return;

    let address = null;
    const phoneTexts = [];
    let email = null;
    let kepAddress = null;

    childDivs.slice(2).each((__, row) => {
      const rowStyle = $(row).attr("style") || "";
      if (!rowStyle.includes("display:flex")) return;
      const label = normalizeTr(cleanText($(row).children().eq(0).text()));
      const valueEl = $(row).children().eq(1);
      const value = cleanText(valueEl.text());
      if (!value) return;

      if (label.includes("adres") && !label.includes("kep")) {
        address = value;
      } else if (label.includes("telefon") || label === "tel") {
        phoneTexts.push(value);
      } else if (label.includes("eposta") || label.includes("e-posta")) {
        const mailHref = valueEl.find('a[href^="mailto:"]').attr("href");
        email =
          extractEmails(mailHref ? mailHref.replace(/^mailto:/i, "") : value) ||
          email;
      } else if (label.includes("kep")) {
        kepAddress = value;
      }
    });

    let website = null;
    $(el)
      .children("a")
      .each((__, a) => {
        const href = absoluteUrl($(a).attr("href"), pageUrl);
        if (!href) return;
        if (href.startsWith("tel:")) {
          phoneTexts.push(href.replace(/^tel:/i, ""));
          return;
        }
        if (href.startsWith("mailto:")) {
          email = email || extractEmails(href.replace(/^mailto:/i, ""));
          return;
        }
        if (/TR-58884\/aile-sagligi-merkezleri\.html/i.test(href)) {
          redirectLinks.push(href);
          return;
        }
        if (/^https?:\/\//i.test(href) && !isPlaceholderWebsite(href)) {
          website = href;
        }
      });

    // Yalnızca alt sayfaya yönlendiren yer tutucu kartları atla (örn. ASM yönlendirme kartı)
    if (!address && phoneTexts.length === 0 && !email && redirectLinks.length > 0) {
      return;
    }

    const phones = extractPhones(phoneTexts.join(" "));
    const slug = slugify(title);
    const id = `${PROVINCE_CODE}-${category.id}-${slug}`;

    results.push(
      createFacilityRecord({
        id,
        name: title,
        category,
        address,
        phones,
        website,
        email,
        rawNotes: kepAddress ? `KEP Adresi: ${kepAddress}` : null,
        sourceUrl: pageUrl,
      }),
    );
  });

  return { results, redirectLinks: [...new Set(redirectLinks)] };
}

/**
 * Adıyaman ASM özel sayfasını (TR-58884) ilçe ilçe ve <details> bazında ayrıştırır.
 */
async function scrapeAdiyamanAsmPage(url, category) {
  console.log(`  -> ASM detay sayfası taranıyor: ${url}`);
  const html = await fetchHtml(url);
  const $ = cheerio.load(html);
  const facilities = [];

  $('[id^="asm-ilce-"]').each((_, anchor) => {
    const headerText = cleanText(
      $(anchor).prev().find("span > span").first().text() ||
        $(anchor).prev().text(),
    );
    const district = detectDistrict(headerText) || "Merkez";
    const grid = $(anchor).next();

    grid.find("details").each((__, detailsEl) => {
      const summary = $(detailsEl).children("summary").first();
      const titleSpans = summary.find("span > span");
      const rawTitle = cleanText(titleSpans.eq(0).text());
      if (!rawTitle) return;

      const addrSpan = titleSpans.eq(1).clone();
      addrSpan.find("span").first().remove();
      const address = cleanText(addrSpan.text()) || null;

      const formattedRaw = toTitleCaseTr(rawTitle);
      const hasAsmSuffix = /aile sagligi merkezi|\basm\b/i.test(
        normalizeTr(formattedRaw),
      );
      const name = hasAsmSuffix
        ? formattedRaw
        : `${district} ${formattedRaw} Aile Sağlığı Merkezi`;

      const doctors = [];
      $(detailsEl)
        .children("div")
        .first()
        .children("div")
        .each((idx, docDiv) => {
          const docText = cleanText($(docDiv).text());
          if (!docText) return;
          if (idx === 0 && /^aile hekimi$/i.test(normalizeTr(docText))) return;
          doctors.push(`Aile Hekimi: ${docText}`);
        });

      const id = `${PROVINCE_CODE}-asm-${slugify(district)}-${slugify(rawTitle)}`;
      facilities.push(
        createFacilityRecord({
          id,
          name,
          category,
          district,
          address,
          specializedServices: doctors,
          rawNotes:
            doctors.length > 0
              ? `${doctors.length} Aile Hekimi birimi kayıtlı`
              : null,
          sourceUrl: url,
        }),
      );
    });
  });

  console.log(`  -> ASM sayfasından ${facilities.length} tesis okundu.`);
  return facilities;
}

/**
 * Kurumların kendi alt sitelerindeki İletişim / Ulaşım sayfalarından Google Haritalar embed konumunu çeker.
 */
async function enrichLocationsFromSubSites(facilities) {
  const siteCache = new Map();
  let foundCount = 0;

  for (const fac of facilities) {
    if (!fac.website || (fac.location.lat && fac.location.lng)) continue;
    if (isPlaceholderWebsite(fac.website)) continue;

    let mapResult = siteCache.get(fac.website);
    if (mapResult === undefined) {
      mapResult = { lat: null, lng: null, mapEmbedUrl: null };
      try {
        await sleep(120);
        const homeHtml = await fetchHtml(fac.website);
        const $home = cheerio.load(homeHtml);

        const checkIframes = ($doc) => {
          let found = null;
          $doc("iframe").each((_, f) => {
            const src = $doc(f).attr("src") || "";
            if (/google\.com\/maps|maps\.google/i.test(src)) {
              const coords = parseCoordinatesFromMapUrl(src);
              if (coords.lat && coords.lng) {
                found = { ...coords, mapEmbedUrl: src };
                return false;
              }
            }
          });
          return found;
        };

        let found = checkIframes($home);
        if (!found) {
          const contactLinks = [];
          $home("a").each((_, a) => {
            const href = absoluteUrl($home(a).attr("href"), fac.website);
            const txt = cleanText($home(a).text());
            if (
              href &&
              href.startsWith(new URL(fac.website).origin) &&
              /iletisim|iletişim|ulasim|ulaşım/i.test(normalizeTr(txt + " " + href))
            ) {
              if (!contactLinks.includes(href)) contactLinks.push(href);
            }
          });

          for (const cUrl of contactLinks.slice(0, 2)) {
            await sleep(100);
            const cHtml = await fetchHtml(cUrl);
            const $c = cheerio.load(cHtml);
            found = checkIframes($c);
            if (found) break;
          }
        }

        if (found) mapResult = found;
      } catch {
        // Alt site zaman aşımı olursa sessiz geç
      }
      siteCache.set(fac.website, mapResult);
    }

    if (mapResult.lat && mapResult.lng) {
      fac.location.lat = mapResult.lat;
      fac.location.lng = mapResult.lng;
      fac.location.source = "google_maps_iframe";
      fac.location.mapEmbedUrl = mapResult.mapEmbedUrl;
      fac.location.googleMapsUrl = `https://www.google.com/maps?q=${mapResult.lat},${mapResult.lng}`;
      foundCount++;
    }
  }

  console.log(
    `\n[ALT SİTE HARİTA] ${foundCount} tesisin konumu kurum web sitesinden alındı.`,
  );
}

async function enrichLocationsWithGeocode(facilities, previousById) {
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
      ? `${fac.name}, ${fac.address}, Adıyaman, Türkiye`
      : `${fac.name}, ${fac.district || ""} Adıyaman, Türkiye`;

    try {
      await sleep(1100);
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
        query,
      )}`;
      const res = await fetch(url, {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(10000),
      });
      if (res.ok) {
        const json = await res.json();
        const lat = Number(json?.[0]?.lat);
        const lng = Number(json?.[0]?.lon);
        if (isValidAdiyamanCoords(lat, lng)) {
          fac.location.lat = lat;
          fac.location.lng = lng;
          fac.location.source = "nominatim_geocode";
          fac.location.googleMapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;
          geocodedCount++;
          console.log(`  [GEOCODE] ${fac.name} -> ${lat}, ${lng}`);
        }
      }
    } catch {
      // Sessiz geç
    }
  }

  if (SHOULD_GEOCODE) {
    console.log(
      `\n[GEOCODE] Toplam ${geocodedCount} eksik koordinat tamamlandı.`,
    );
  }
}

function mergeFacility(existing, incoming) {
  return {
    ...existing,
    district: existing.district || incoming.district,
    address: existing.address || incoming.address,
    phones: [...new Set([...existing.phones, ...incoming.phones])],
    primaryPhone: existing.primaryPhone || incoming.primaryPhone,
    website: existing.website || incoming.website,
    email: existing.email || incoming.email,
    rawNotes: existing.rawNotes || incoming.rawNotes,
    specializedServices: [
      ...new Set([
        ...existing.specializedServices,
        ...incoming.specializedServices,
      ]),
    ],
  };
}

async function scrapeCategory(category) {
  console.log(`\n[KATEGORİ] ${category.name} -> ${category.url}`);
  const html = await fetchHtml(category.url);
  const $ = cheerio.load(html);

  const { results, redirectLinks } = parseAdiyamanCards(
    $,
    category,
    category.url,
  );
  const collected = [...results];

  if (
    redirectLinks.length > 0 ||
    normalizeTr(category.name).includes("aile sagligi merkezleri")
  ) {
    const asmUrl =
      redirectLinks[0] || `${BASE_URL}/TR-58884/aile-sagligi-merkezleri.html`;
    const asmFacilities = await scrapeAdiyamanAsmPage(asmUrl, category);
    collected.push(...asmFacilities);
  }

  console.log(`  -> ${collected.length} ham kayıt okundu.`);
  return collected;
}

async function main() {
  console.log("=== Adıyaman İl Sağlık Müdürlüğü Bot Başlatılıyor ===");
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

  const byKey = new Map();
  const categoryCountMap = new Map();

  for (const cat of categories) {
    const items = await scrapeCategory(cat);
    let addedForCat = 0;

    for (const item of items) {
      const key = `${cat.id}::${item.slug}`;
      if (byKey.has(key)) {
        byKey.set(key, mergeFacility(byKey.get(key), item));
      } else {
        byKey.set(key, item);
        addedForCat++;
      }
    }

    categoryCountMap.set(cat.id, addedForCat);
    await sleep(120);
  }

  const allFacilities = [...byKey.values()];

  await enrichLocationsFromSubSites(allFacilities);
  await enrichLocationsWithGeocode(allFacilities, prevMap);

  const categorySummaries = categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    sourceUrl: cat.url,
    count: categoryCountMap.get(cat.id) || 0,
  }));

  const districts = [
    ...new Set(allFacilities.map((f) => f.district).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b, "tr-TR"));

  const meta = {
    province: PROVINCE_NAME,
    provinceCode: PROVINCE_CODE,
    source: ROOT_URL,
    scrapedAt: new Date().toISOString(),
    totalFacilities: allFacilities.length,
    totalCategories: categorySummaries.length,
    withImagesCount: allFacilities.filter((f) => f.images.length > 0).length,
    withLocationCount: allFacilities.filter(
      (f) => f.location.lat && f.location.lng,
    ).length,
    districts,
  };

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(OUTPUT_DIR, "tesisler.json"),
    JSON.stringify(allFacilities, null, 2),
    "utf8",
  );
  fs.writeFileSync(
    path.join(OUTPUT_DIR, "kategoriler.json"),
    JSON.stringify(categorySummaries, null, 2),
    "utf8",
  );
  fs.writeFileSync(
    path.join(OUTPUT_DIR, "meta.json"),
    JSON.stringify(meta, null, 2),
    "utf8",
  );

  console.log("\n=== ADIYAMAN TAMAMLANDI ===");
  console.log(`Toplam Tesis   : ${meta.totalFacilities}`);
  console.log(`Kategori Sayısı: ${meta.totalCategories}`);
  console.log(`Konumlu Tesis  : ${meta.withLocationCount}`);
  console.log(`İlçe Sayısı    : ${meta.districts.length}`);
}

main().catch((err) => {
  console.error("Adıyaman bot hatası:", err);
  process.exit(1);
});
