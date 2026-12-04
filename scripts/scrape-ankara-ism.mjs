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
  const qMatch = url.match(
    /[?&](?:q|ll|center)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/i,
  );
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
    text.match(
      /(?:\+?90\s*)?(?:0\s*)?(?:\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}|\b312[\s.-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}\b)/g,
    ) || [];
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
  const m = (text || "").match(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/,
  );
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
      .find((line) =>
        /\b(MAH\.|MAHALLESİ|CAD\.|CADDESİ|BULVARI|BLV\.|SOK\.|SOKAK)\b/i.test(
          line,
        ),
      );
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
      if (
        idx === 0 ||
        cells.some((c) => /MERKEZİN ADI|TESİS|HASTANE|ADRES/i.test(c))
      ) {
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
          row.some((cell) =>
            /HASTANE|TESİS|KURULUŞ|KURUM|ADI/i.test(String(cell)),
          )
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
        if (
          !name ||
          name.length < 4 ||
          /^(sira|sayi|toplam|not)/i.test(normalizeTr(name))
        )
          continue;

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
      if (!mainParsed.address && parsedSp.address)
        mainParsed.address = parsedSp.address;
      if (!mainParsed.mapEmbedUrl && parsedSp.mapEmbedUrl) {
        mainParsed.mapEmbedUrl = parsedSp.mapEmbedUrl;
      }
      if (
        (!mainParsed.lat || !mainParsed.lng) &&
        parsedSp.lat &&
        parsedSp.lng
      ) {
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
            `${pageTitle} ${mainParsed.address}`,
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

  const branchHeaders = $first(
    ".pages-content-inner > .page-content-body .page-content-header",
  );
  if (detailLinks.length === 0 && branchHeaders.length > 0) {
    console.log(`  -> ${branchHeaders.length} satır içi (inline) dal bulundu.`);
    branchHeaders.each((idx, hdr) => {
      const title = cleanText($first(hdr).find("h5").text());
      if (!title) return;
      const wrapper = $first("<div></div>");
      let next = $first(hdr).next();
      while (
        next.length &&
        !next.hasClass("page-content-header") &&
        next.attr("id") !== "ada_AltDAllar"
      ) {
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
                    `${title} ${parsed.address}`,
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

  const bodyParsed = parseContentBlock(
    $first,
    ".page-content-body-hc",
    category.url,
  );
  if (detailLinks.length === 0 && branchHeaders.length === 0) {
    const tables = $first(".page-content-body-hc table");
    if (tables.length > 0 && !bodyParsed.mapEmbedUrl) {
      tables.each((_, tbl) => {
        const tblFacilities = parseFacilityTable(
          $first,
          tbl,
          category,
          category.url,
        );
        facilities.push(...tblFacilities);
      });
      console.log(`  -> Tablodan ${facilities.length} tesis okundu.`);
    } else if (
      bodyParsed.attachments.some((a) => a.type === "xlsx") &&
      !bodyParsed.address
    ) {
      for (const att of bodyParsed.attachments.filter(
        (a) => a.type === "xlsx",
      )) {
        const xlsxFacilities = await parseExcelFacilities(att, category);
        console.log(
          `  -> Excel'den (${att.title}) ${xlsxFacilities.length} tesis okundu.`,
        );
        facilities.push(...xlsxFacilities);
      }
    } else if (
      bodyParsed.address ||
      bodyParsed.mapEmbedUrl ||
      bodyParsed.images.length > 0
    ) {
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
          source:
            bodyParsed.lat && bodyParsed.lng ? "google_maps_iframe" : null,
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
        query,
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
          console.log(
            `  [GEOCODE] ${fac.name} -> ${fac.location.lat}, ${fac.location.lng}`,
          );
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
  const rootDropdown = $root(
    'a[href="/TR-80707/saglik-tesislerimiz.html"]',
  ).closest("li.dropdown");
  rootDropdown
    .find("> ul.dropdown-menu > li.dropdown-submenu")
    .each((_, catLi) => {
      const catHref = absoluteUrl(
        $root(catLi).children("a").first().attr("href"),
        ROOT_URL,
      );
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

  const districts = [
    ...new Set(allFacilities.map((f) => f.district).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b, "tr-TR"));

  const meta = {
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
