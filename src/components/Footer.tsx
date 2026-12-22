"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import BrandLogo from "./BrandLogo";

import type { ScrapeMeta } from "../types/facility";
import type { ProvinceSlug } from "../types/province";

import { getHealthMeta } from "../lib/healthClient";

import { getProvinceConfig, getProvinceHref } from "../lib/provinces";

import { useProvince } from "./ProvinceContext";

export default function Footer() {
  const { province } = useProvince();

  return <ProvinceFooter key={province} province={province} />;
}

function ProvinceFooter({ province }: { province: ProvinceSlug }) {
  const config = getProvinceConfig(province);

  const provinceLabel = config.name;
  const plateCode = config.plateCode;
  const sourceUrl = config.sourceUrl;
  const sourceName = config.sourceName;

  const homeHref = getProvinceHref(province);

  const apiQuery = province === "ankara" ? "" : `?il=${province}`;

  const datasetHref =
    province === "ankara"
      ? "/data/tesisler.json"
      : `/data/${province}/tesisler.json`;
  const [meta, setMeta] = useState<ScrapeMeta | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadMeta() {
      try {
        const data = await getHealthMeta(province);

        if (!cancelled) {
          setMeta(data);
        }
      } catch {
        if (!cancelled) {
          setMeta(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadMeta();

    return () => {
      cancelled = true;
    };
  }, [province]);

  const lastUpdate = meta?.scrapedAt ? new Date(meta.scrapedAt) : null;

  const formattedDate =
    lastUpdate && !Number.isNaN(lastUpdate.getTime())
      ? lastUpdate.toLocaleString("tr-TR", {
          timeZone: "Europe/Istanbul",
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "Güncelleme bilgisi bulunmuyor";

  return (
    <footer className="app-footer">
      <div className="footer-inner">
        <div className="footer-grid">
          {/* Marka bilgileri */}

          <div className="footer-brand-section">
            <Link href={homeHref} className="footer-brand">
              <BrandLogo />

              <div>
                <strong>Antikor Sağlık {plateCode}</strong>

                <span>{provinceLabel} Sağlık Tesisleri Rehberi</span>
              </div>
            </Link>

            <p className="footer-description">
              {provinceLabel} genelindeki hastanelere, sağlık merkezlerine ve
              sağlık kuruluşlarının iletişim bilgilerine tek noktadan ulaşmanızı
              sağlayan dijital sağlık rehberi.
            </p>
          </div>

          {/* Hızlı bağlantılar */}

          <nav className="footer-links" aria-label="Alt menü">
            <h3>Hızlı Bağlantılar</h3>

            <Link href={homeHref}>Ana Sayfa</Link>

            <Link href={`${homeHref}#tesisler`}>Sağlık Tesisleri</Link>

            <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
              Resmî Veri Kaynağı ↗
            </a>
          </nav>

          {/* Geliştirici bağlantıları */}

          <nav className="footer-links" aria-label="Geliştirici bağlantıları">
            <h3>Geliştiriciler</h3>

            <a
              href={`/api/tesisler${apiQuery}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Sağlık Tesisleri API ↗
            </a>

            <a
              href={`/api/kategoriler${apiQuery}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Kategoriler API ↗
            </a>

            <a
              href={`/api/health${apiQuery}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Sistem Durumu ↗
            </a>

            <a href="/api/iller" target="_blank" rel="noopener noreferrer">
              Desteklenen İller API ↗
            </a>

            <a href={datasetHref} target="_blank" rel="noopener noreferrer">
              JSON Veri Seti ↗
            </a>
          </nav>

          {/* Veri kaynağı */}

          <div className="footer-data">
            <h3>Veri Bilgileri</h3>

            <div className="footer-data-card">
              <div className="footer-data-title">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <ellipse cx="12" cy="5" rx="8" ry="3" />
                  <path d="M4 5v14a8 3 0 0 0 16 0V5" />
                  <path d="M4 12a8 3 0 0 0 16 0" />
                </svg>

                <span>Resmî veri kaynağı</span>
              </div>

              <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
                {sourceName}
              </a>

              <div className="footer-data-divider" />

              <span className="footer-update-label">Son veri güncellemesi</span>

              <strong className="footer-update-date">
                {loading ? "Yükleniyor..." : formattedDate}
              </strong>
            </div>
          </div>
        </div>

        {/* Bilgilendirme */}

        <div className="footer-disclaimer">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v5M12 7h.01" />
          </svg>

          <p>
            Bu platform bilgilendirme amaçlı bağımsız bir sağlık tesisleri
            rehberidir. Resmî bir kamu kurumu sitesi değildir. Bilgilerin
            güncelliğini ilgili sağlık kuruluşundan doğrulayınız. Acil
            durumlarda <a href="tel:112">112 Acil Çağrı Merkezi&apos;ni</a> arayınız.
          </p>
        </div>

        {/* Alt bilgi */}

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} Antikor Sağlık {plateCode}
          </span>

          <span>
            Antikor Projeleri · {provinceLabel}, Türkiye
          </span>
        </div>
      </div>
    </footer>
  );
}
