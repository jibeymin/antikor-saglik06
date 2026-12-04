# Beyza İçin Satır Satır Kodlama Rehberi (Logo, Tema ve Tasarım)

Bu dosya **Beyza**'nın oluşturacağı ve düzenleyeceği tüm dosyaların **birebir tam kodlarını** içerir.
Her başlığın altındaki dosya yoluna göre kodu açıp yerleştirmen yeterlidir.

> **Ön Koşul:** Senin veya backend arkadaşının kök dizinde `package.json`, `tsconfig.json`, `postcss.config.mjs` ve `src/types/facility.ts` dosyalarını oluşturup `npm install` çalıştırmış olması gerekir. (Henüz oluşturmadıysa önce `BENIM_BACKEND_KODLAMA_REHBERI.md` içindeki **Etap 1** dosyalarını ekleyin.)

---

## Adım 1: Logo Dosyası (`public/assets/logo.svg`)

**Dosya yolu:** `public/assets/logo.svg`

*(Eğer kendi PNG logonu kullanacaksan dosyanı `public/assets/logo.png` olarak kaydet ve Adım 5'teki `Navbar.tsx` içinde `src="/assets/logo.svg"` yerine `src="/assets/logo.png"` yaz.)*

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <rect width="64" height="64" rx="16" fill="#0D1C4D"/>
  <rect x="2" y="2" width="60" height="60" rx="14" stroke="#38BDF8" stroke-opacity="0.35" stroke-width="2"/>
  <path d="M26 16H38V26H48V38H38V48H26V38H16V26H26V16Z" fill="#F2F4FF"/>
  <circle cx="48" cy="16" r="5" fill="#38BDF8"/>
</svg>
```

---

## Adım 2: Tema Renkleri (`src/app/globals.css`)

**Dosya yolu:** `src/app/globals.css`

Görseldeki **Midnight Navy** ve **Light Theme** paletinin birebir CSS değişkenleri:

```css
@import "tailwindcss";

/*
 * TEMA RENK DEĞİŞKENLERİ
 * Midnight Navy (Dark): #00082D, #07143C, #0D1C4D, #15275A, #B4B4B4, #F2F4FF
 * Light Theme (Light) : #F2F4FF, #FFFFFF, #FFFFFF, #E7EBF7, #475569, #00082D
 */

:root,
[data-theme="dark"] {
  --bg: #00082d;
  --surface: #07143c;
  --card: #0d1c4d;
  --elevated: #15275a;
  --text: #f2f4ff;
  --text-secondary: #b4b4b4;
  --border: rgba(242, 244, 255, 0.12);
  --accent: #38bdf8;
  --accent-soft: rgba(56, 189, 248, 0.14);
}

[data-theme="light"] {
  --bg: #f2f4ff;
  --surface: #ffffff;
  --card: #ffffff;
  --elevated: #e7ebf7;
  --text: #00082d;
  --text-secondary: #475569;
  --border: rgba(0, 8, 45, 0.1);
  --accent: #0d1c4d;
  --accent-soft: rgba(13, 28, 77, 0.08);
}

* {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  padding: 0;
  background-color: var(--bg);
  color: var(--text);
  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.theme-surface {
  background-color: var(--surface);
  border-color: var(--border);
}

.theme-card {
  background-color: var(--card);
  border-color: var(--border);
}

.theme-elevated {
  background-color: var(--elevated);
  border-color: var(--border);
}

.theme-text-secondary {
  color: var(--text-secondary);
}
```

---

## Adım 3: Tema Sağlayıcısı (`src/components/ThemeProvider.tsx`)

**Dosya yolu:** `src/components/ThemeProvider.tsx`

```tsx
"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemeMode = "dark" | "light";

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>("dark");

  useEffect(() => {
    const saved = window.localStorage.getItem("antikor-theme") as ThemeMode | null;
    const initial = saved === "light" || saved === "dark" ? saved : "dark";
    setTheme(initial);
    document.documentElement.setAttribute("data-theme", initial);
  }, []);

  const toggleTheme = () => {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    window.localStorage.setItem("antikor-theme", next);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
```

---

## Adım 4: Ana Yerleşim (`src/app/layout.tsx`)

**Dosya yolu:** `src/app/layout.tsx`

```tsx
import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";

export const metadata: Metadata = {
  title: "Ankara Sağlık Tesisleri Rehberi | Antikor Sağlık 06",
  description:
    "Ankara İl Sağlık Müdürlüğü verileriyle tüm hastaneler, sağlık merkezleri, konum ve iletişim bilgileri.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" data-theme="dark" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
```

---

## Adım 5: Üst Bar ve Logo (`src/components/Navbar.tsx`)

**Dosya yolu:** `src/components/Navbar.tsx`

```tsx
"use client";

import Image from "next/image";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

interface NavbarProps {
  totalFacilities: number;
  scrapedAt: string;
}

export function Navbar({ totalFacilities, scrapedAt }: NavbarProps) {
  const { theme, toggleTheme } = useTheme();

  const formattedDate =
    scrapedAt && !scrapedAt.startsWith("1970")
      ? new Date(scrapedAt).toLocaleDateString("tr-TR", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "Hazırlanıyor";

  return (
    <header className="theme-surface sticky top-0 z-30 border-b backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* LOGO ALANI: PNG yüklediysen src="/assets/logo.png" yap */}
        <div className="flex items-center gap-3">
          <div className="theme-elevated flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border">
            <Image
              src="/assets/logo.svg"
              alt="Ankara Sağlık Tesisleri Logo"
              width={44}
              height={44}
              className="h-full w-full object-contain"
              priority
            />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight sm:text-lg">
              Ankara Sağlık Tesisleri
            </h1>
            <p className="theme-text-secondary text-xs">
              {totalFacilities} tesis • Güncelleme: {formattedDate}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href="/api/tesisler"
            target="_blank"
            rel="noopener noreferrer"
            className="theme-elevated hidden rounded-lg border px-3 py-1.5 text-xs font-medium transition hover:opacity-85 sm:inline-flex"
          >
            API JSON
          </a>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Temayı değiştir"
            className="theme-elevated flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition hover:opacity-90"
          >
            {theme === "dark" ? (
              <>
                <Sun className="h-4 w-4 text-amber-300" />
                <span className="hidden sm:inline">Light Theme</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-indigo-700" />
                <span className="hidden sm:inline">Midnight Navy</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
```

---

## Adım 6: Tesis Kartı (`src/components/FacilityCard.tsx`)

**Dosya yolu:** `src/components/FacilityCard.tsx`

```tsx
"use client";

import { Building2, MapPin, Phone, BedDouble, ArrowUpRight } from "lucide-react";
import type { HealthFacility } from "@/types/facility";

interface FacilityCardProps {
  facility: HealthFacility;
  onSelect: (facility: HealthFacility) => void;
}

export function FacilityCard({ facility, onSelect }: FacilityCardProps) {
  const hasCoords = Boolean(facility.location.lat && facility.location.lng);

  return (
    <article
      onClick={() => onSelect(facility)}
      className="theme-card group flex cursor-pointer flex-col overflow-hidden rounded-2xl border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl"
    >
      {/* Görsel Alanı */}
      <div className="theme-elevated relative h-44 w-full overflow-hidden border-b">
        {facility.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={facility.thumbnailUrl}
            alt={facility.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 opacity-60">
            <Building2 className="h-10 w-10" />
            <span className="text-xs font-medium">Görsel bulunmuyor</span>
          </div>
        )}

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span
            className="rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md"
            style={{
              backgroundColor: "rgba(0, 8, 45, 0.78)",
              color: "#F2F4FF",
            }}
          >
            {facility.category}
          </span>
        </div>

        {facility.bedCapacity && (
          <span
            className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
            style={{
              backgroundColor: "rgba(13, 28, 77, 0.88)",
              color: "#F2F4FF",
            }}
          >
            <BedDouble className="h-3.5 w-3.5" />
            {facility.bedCapacity} Yatak
          </span>
        )}
      </div>

      {/* İçerik Alanı */}
      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div>
          <h2 className="line-clamp-2 text-base font-bold leading-snug">
            {facility.name}
          </h2>

          {facility.district && (
            <p className="theme-text-secondary mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              {facility.district}, Ankara
            </p>
          )}

          {facility.address && (
            <p className="theme-text-secondary mt-1.5 line-clamp-2 text-xs leading-relaxed">
              {facility.address}
            </p>
          )}
        </div>

        <div
          className="flex items-center justify-between gap-2 border-t pt-3 text-xs"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="flex items-center gap-1.5 truncate">
            <Phone className="h-3.5 w-3.5 shrink-0 opacity-75" />
            <span className="truncate font-medium">
              {facility.primaryPhone || "Telefon yok"}
            </span>
          </div>

          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold"
            style={{
              backgroundColor: "var(--accent-soft)",
              color: "var(--accent)",
            }}
          >
            {hasCoords ? "Konum Var" : "Detay"}
            <ArrowUpRight className="h-3 w-3" />
          </span>
        </div>
      </div>
    </article>
  );
}
```

---

## Adım 7: Tesis Detay Modalı (`src/components/FacilityModal.tsx`)

**Dosya yolu:** `src/components/FacilityModal.tsx`

```tsx
"use client";

import {
  X,
  MapPin,
  Phone,
  Globe,
  BedDouble,
  FileSpreadsheet,
  ExternalLink,
  Navigation,
} from "lucide-react";
import type { HealthFacility } from "@/types/facility";

interface FacilityModalProps {
  facility: HealthFacility | null;
  onClose: () => void;
}

export function FacilityModal({ facility, onClose }: FacilityModalProps) {
  if (!facility) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="theme-surface relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Başlık */}
        <div
          className="flex items-start justify-between gap-4 border-b pb-4"
          style={{ borderColor: "var(--border)" }}
        >
          <div>
            <span
              className="inline-block rounded-full px-2.5 py-1 text-xs font-semibold"
              style={{
                backgroundColor: "var(--accent-soft)",
                color: "var(--accent)",
              }}
            >
              {facility.category}
            </span>
            <h2 className="mt-2 text-xl font-bold">{facility.name}</h2>
            {facility.district && (
              <p className="theme-text-secondary mt-1 text-sm">
                {facility.district} / Ankara
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="theme-elevated cursor-pointer rounded-xl border p-2 transition hover:opacity-80"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Görseller */}
        {facility.images.length > 0 && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {facility.images.slice(0, 4).map((img, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={img + i}
                src={img}
                alt={`${facility.name} görsel ${i + 1}`}
                className="theme-elevated h-48 w-full rounded-xl border object-cover"
              />
            ))}
          </div>
        )}

        {/* Temel Bilgiler */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {facility.address && (
            <div className="theme-card rounded-xl border p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider opacity-75">
                <MapPin className="h-4 w-4" /> Adres
              </div>
              <p className="mt-1.5 text-sm leading-relaxed">{facility.address}</p>
            </div>
          )}

          {facility.phones.length > 0 && (
            <div className="theme-card rounded-xl border p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider opacity-75">
                <Phone className="h-4 w-4" /> Telefonlar
              </div>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {facility.phones.map((p) => (
                  <a
                    key={p}
                    href={`tel:${p.replace(/\s+/g, "")}`}
                    className="theme-elevated rounded-lg border px-2.5 py-1 text-sm font-medium hover:opacity-80"
                  >
                    {p}
                  </a>
                ))}
              </div>
            </div>
          )}

          {facility.bedCapacity && (
            <div className="theme-card rounded-xl border p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider opacity-75">
                <BedDouble className="h-4 w-4" /> Yatak Kapasitesi
              </div>
              <p className="mt-1.5 text-lg font-bold">{facility.bedCapacity} Yatak</p>
            </div>
          )}

          {facility.website && (
            <div className="theme-card rounded-xl border p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider opacity-75">
                <Globe className="h-4 w-4" /> İnternet Sitesi
              </div>
              <a
                href={facility.website}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold underline"
              >
                {facility.website}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </div>

        {/* Alt Hastaneler */}
        {facility.subHospitals.length > 0 && (
          <div className="theme-card mt-4 rounded-xl border p-4">
            <h3 className="text-sm font-bold">Kampüs / Alt Hastaneler</h3>
            <ul className="mt-2 grid grid-cols-1 gap-1.5 text-sm sm:grid-cols-2">
              {facility.subHospitals.map((h) => (
                <li key={h} className="theme-text-secondary">
                  • {h}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Özellikli Hizmetler */}
        {facility.specializedServices.length > 0 && (
          <div className="theme-card mt-4 rounded-xl border p-4">
            <h3 className="text-sm font-bold">Özellikli Hizmetler</h3>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {facility.specializedServices.map((srv) => (
                <span
                  key={srv}
                  className="theme-elevated rounded-lg border px-2.5 py-1 text-xs font-medium"
                >
                  {srv}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Konum / Harita */}
        {(facility.location.mapEmbedUrl || facility.location.googleMapsUrl) && (
          <div className="theme-card mt-4 rounded-xl border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">Konum Bilgisi</h3>
                {facility.location.lat && facility.location.lng && (
                  <p className="theme-text-secondary text-xs">
                    Koordinatlar: {facility.location.lat}, {facility.location.lng} (
                    {facility.location.source})
                  </p>
                )}
              </div>

              {facility.location.googleMapsUrl && (
                <a
                  href={facility.location.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="theme-elevated inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold hover:opacity-85"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Google Haritalar&apos;da Aç
                </a>
              )}
            </div>

            {facility.location.mapEmbedUrl && (
              <iframe
                src={facility.location.mapEmbedUrl}
                title={`${facility.name} harita`}
                className="mt-3 h-64 w-full rounded-xl border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            )}
          </div>
        )}

        {/* Ek Dosyalar */}
        {facility.attachments.length > 0 && (
          <div className="theme-card mt-4 rounded-xl border p-4">
            <h3 className="text-sm font-bold">Ek Belgeler</h3>
            <div className="mt-2 flex flex-col gap-2">
              {facility.attachments.map((att) => (
                <a
                  key={att.url}
                  href={att.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="theme-elevated inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium hover:opacity-85"
                >
                  <FileSpreadsheet className="h-4 w-4 shrink-0" />
                  <span className="truncate">{att.title}</span>
                </a>
              ))}
            </div>
          </div>
        )}

        <div
          className="theme-text-secondary mt-5 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs"
          style={{ borderColor: "var(--border)" }}
        >
          <span>API Ucu: /api/tesisler/{facility.id}</span>
          <a
            href={facility.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 underline"
          >
            Resmi Kaynak Sayfası <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );
}
```

---

## Adım 8: Ana Dizin, Arama ve Filtreleme (`src/components/FacilityDirectory.tsx`)

**Dosya yolu:** `src/components/FacilityDirectory.tsx`

```tsx
"use client";

import { useMemo, useState } from "react";
import { Search, Filter, MapPin, Image as ImageIcon } from "lucide-react";
import type { CategorySummary, HealthFacility, ScrapeMeta } from "@/types/facility";
import { Navbar } from "./Navbar";
import { FacilityCard } from "./FacilityCard";
import { FacilityModal } from "./FacilityModal";

interface FacilityDirectoryProps {
  initialFacilities: HealthFacility[];
  categories: CategorySummary[];
  meta: ScrapeMeta;
}

function normalizeTr(str: string): string {
  return str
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

export function FacilityDirectory({
  initialFacilities,
  categories,
  meta,
}: FacilityDirectoryProps) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("tumu");
  const [selectedDistrict, setSelectedDistrict] = useState<string>("tumu");
  const [onlyWithLocation, setOnlyWithLocation] = useState(false);
  const [onlyWithImage, setOnlyWithImage] = useState(false);
  const [activeFacility, setActiveFacility] = useState<HealthFacility | null>(null);

  const filtered = useMemo(() => {
    const nq = normalizeTr(query.trim());
    return initialFacilities.filter((f) => {
      if (selectedCategory !== "tumu" && f.categoryId !== selectedCategory) return false;
      if (selectedDistrict !== "tumu" && f.district !== selectedDistrict) return false;
      if (onlyWithLocation && (!f.location.lat || !f.location.lng)) return false;
      if (onlyWithImage && f.images.length === 0) return false;
      if (nq) {
        const hay = normalizeTr(
          [
            f.name,
            f.category,
            f.district,
            f.address,
            ...f.specializedServices,
            ...f.subHospitals,
          ]
            .filter(Boolean)
            .join(" ")
        );
        if (!hay.includes(nq)) return false;
      }
      return true;
    });
  }, [
    initialFacilities,
    query,
    selectedCategory,
    selectedDistrict,
    onlyWithLocation,
    onlyWithImage,
  ]);

  return (
    <div className="min-h-screen">
      <Navbar totalFacilities={meta.totalFacilities} scrapedAt={meta.scrapedAt} />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Özet Kartlar */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="theme-card rounded-2xl border p-4">
            <p className="theme-text-secondary text-xs font-medium">Toplam Tesis</p>
            <p className="mt-1 text-2xl font-bold">{meta.totalFacilities}</p>
          </div>
          <div className="theme-card rounded-2xl border p-4">
            <p className="theme-text-secondary text-xs font-medium">Kategori</p>
            <p className="mt-1 text-2xl font-bold">{meta.totalCategories}</p>
          </div>
          <div className="theme-card rounded-2xl border p-4">
            <p className="theme-text-secondary text-xs font-medium">Konumlu Tesis</p>
            <p className="mt-1 text-2xl font-bold">{meta.withLocationCount}</p>
          </div>
          <div className="theme-card rounded-2xl border p-4">
            <p className="theme-text-secondary text-xs font-medium">Görselli Tesis</p>
            <p className="mt-1 text-2xl font-bold">{meta.withImagesCount}</p>
          </div>
        </section>

        {/* Arama ve Filtreler */}
        <section className="theme-surface mt-5 rounded-2xl border p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-6">
              <Search className="theme-text-secondary pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Hastane, poliklinik, ilçe veya hizmet ara (örn: Diyaliz, Bilkent)..."
                className="theme-elevated w-full rounded-xl border py-2.5 pr-4 pl-10 text-sm outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="theme-elevated w-full rounded-xl border px-3 py-2.5 text-sm outline-none"
              >
                <option value="tumu">Tüm İlçeler ({meta.districts.length})</option>
                {meta.districts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 md:col-span-3">
              <button
                type="button"
                onClick={() => setOnlyWithLocation((v) => !v)}
                className="theme-elevated flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition"
                style={
                  onlyWithLocation
                    ? {
                        backgroundColor: "var(--accent)",
                        color: "var(--bg)",
                      }
                    : undefined
                }
              >
                <MapPin className="h-3.5 w-3.5" /> Konumlu
              </button>

              <button
                type="button"
                onClick={() => setOnlyWithImage((v) => !v)}
                className="theme-elevated flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition"
                style={
                  onlyWithImage
                    ? {
                        backgroundColor: "var(--accent)",
                        color: "var(--bg)",
                      }
                    : undefined
                }
              >
                <ImageIcon className="h-3.5 w-3.5" /> Görselli
              </button>
            </div>
          </div>

          {/* Kategori Seçici */}
          <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
            <Filter className="theme-text-secondary h-4 w-4 shrink-0" />
            <button
              type="button"
              onClick={() => setSelectedCategory("tumu")}
              className="theme-elevated shrink-0 cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition"
              style={
                selectedCategory === "tumu"
                  ? { backgroundColor: "var(--accent)", color: "var(--bg)" }
                  : undefined
              }
            >
              Tümü ({initialFacilities.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className="theme-elevated shrink-0 cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition"
                style={
                  selectedCategory === cat.id
                    ? { backgroundColor: "var(--accent)", color: "var(--bg)" }
                    : undefined
                }
              >
                {cat.name} ({cat.count})
              </button>
            ))}
          </div>
        </section>

        {/* Sonuç Sayısı */}
        <div className="mt-5 flex items-center justify-between">
          <p className="theme-text-secondary text-sm">
            <strong style={{ color: "var(--text)" }}>{filtered.length}</strong> tesis listeleniyor
          </p>
        </div>

        {/* Kart Grid */}
        {filtered.length === 0 ? (
          <div className="theme-card mt-4 rounded-2xl border p-12 text-center">
            <p className="text-base font-semibold">
              {initialFacilities.length === 0
                ? "Henüz veri çekilmemiş. Terminalde `npm run scrape` çalıştırın."
                : "Arama kriterlerinize uygun tesis bulunamadı."}
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((facility) => (
              <FacilityCard
                key={`${facility.id}-${facility.slug}`}
                facility={facility}
                onSelect={setActiveFacility}
              />
            ))}
          </div>
        )}
      </main>

      <FacilityModal
        facility={activeFacility}
        onClose={() => setActiveFacility(null)}
      />
    </div>
  );
}
```

---

## Adım 9: Ana Sayfa (`src/app/page.tsx`)

**Dosya yolu:** `src/app/page.tsx`

```tsx
import {
  getAllCategories,
  getAllFacilities,
  getScrapeMeta,
} from "@/lib/facilities";
import { FacilityDirectory } from "@/components/FacilityDirectory";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const facilities = getAllFacilities();
  const categories = getAllCategories();
  const meta = getScrapeMeta();

  return (
    <FacilityDirectory
      initialFacilities={facilities}
      categories={categories}
      meta={meta}
    />
  );
}
```
