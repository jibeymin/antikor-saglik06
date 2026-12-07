"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import BrandLogo from "./BrandLogo";
import type { ScrapeMeta } from "../types/facility";
import { getHealthMeta } from "../lib/healthClient";

const SOURCE_URL =
  "https://ankaraism.saglik.gov.tr/TR-80707/saglik-tesislerimiz.html";

export default function Footer() {
  const [meta, setMeta] = useState<ScrapeMeta | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadMeta() {
      try {
        const data = await getHealthMeta();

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
  }, []);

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
            <Link href="/" className="footer-brand">
              <BrandLogo />

              <div>
                <strong>Antikor Sağlık 06</strong>

                <span>Ankara Sağlık Tesisleri Rehberi</span>
              </div>
            </Link>

            <p className="footer-description">
              Ankara genelindeki hastanelere, sağlık merkezlerine ve sağlık
              kuruluşlarının iletişim bilgilerine tek noktadan ulaşmanızı
              sağlayan dijital sağlık rehberi.
            </p>
          </div>

          {/* Hızlı bağlantılar */}

          <nav className="footer-links" aria-label="Alt menü">
            <h3>Hızlı Bağlantılar</h3>

            <Link href="/">Ana Sayfa</Link>

            <Link href="/#tesisler">Sağlık Tesisleri</Link>

            <a href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
              Resmî Veri Kaynağı ↗
            </a>
          </nav>

          {/* Geliştirici bağlantıları */}

          <nav className="footer-links" aria-label="Geliştirici bağlantıları">
            <h3>Geliştiriciler</h3>

            <a href="/api/tesisler" target="_blank" rel="noopener noreferrer">
              Sağlık Tesisleri API ↗
            </a>

            <a
              href="/api/kategoriler"
              target="_blank"
              rel="noopener noreferrer"
            >
              Kategoriler API ↗
            </a>

            <a href="/api/health" target="_blank" rel="noopener noreferrer">
              Sistem Durumu ↗
            </a>

            <a
              href="/data/tesisler.json"
              target="_blank"
              rel="noopener noreferrer"
            >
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

              <a href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
                Ankara İl Sağlık Müdürlüğü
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
            durumlarda <a href="tel:112">112 Acil Çağrı Merkezi'ni</a> arayınız.
          </p>
        </div>

        {/* Alt bilgi */}

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Antikor Sağlık 06</span>

          <span>Antikor Projeleri · Ankara, Türkiye</span>
        </div>
      </div>
    </footer>
  );
}
