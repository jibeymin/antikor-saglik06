"use client";

import { useEffect, useState } from "react";
import type { ScrapeMeta } from "../types/facility";
import type { ProvinceSlug } from "../types/province";
import { getHealthMeta } from "../lib/healthClient";
import { DEFAULT_PROVINCE, getProvinceConfig } from "../lib/provinces";

type StatIcon = "hospital" | "layers" | "image" | "location";

function StatisticIcon({ type }: { type: StatIcon }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {type === "hospital" && (
        <>
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <path d="M12 6v6M9 9h6M9 21v-5h6v5" />
        </>
      )}

      {type === "layers" && (
        <>
          <path d="m12 3 9 5-9 5-9-5 9-5Z" />
          <path d="m3 12 9 5 9-5" />
          <path d="m3 16 9 5 9-5" />
        </>
      )}

      {type === "image" && (
        <>
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="m21 15-5-5L5 21" />
        </>
      )}

      {type === "location" && (
        <>
          <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
          <circle cx="12" cy="10" r="2.5" />
        </>
      )}
    </svg>
  );
}

interface StatsOverviewProps {
  province?: ProvinceSlug;
}

export default function StatsOverview({
  province = DEFAULT_PROVINCE,
}: StatsOverviewProps) {
  const provinceLabel = getProvinceConfig(province).name;
  const [meta, setMeta] = useState<ScrapeMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadStatistics() {
      setLoading(true);
      setError(false);
      setMeta(null);

      try {
        const data = await getHealthMeta(province);

        if (!cancelled) {
          setMeta(data);
        }
      } catch {
        if (!cancelled) {
          setError(true);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadStatistics();

    return () => {
      cancelled = true;
    };
  }, [province, retry]);

  const statistics: {
    title: string;
    value: number | undefined;
    description: string;
    icon: StatIcon;
  }[] = [
    {
      title: "Toplam sağlık tesisi",
      value: meta?.totalFacilities,
      description: "Kayıtlı sağlık kuruluşları",
      icon: "hospital",
    },
    {
      title: "Sağlık kategorisi",
      value: meta?.totalCategories,
      description: "Farklı tesis türleri",
      icon: "layers",
    },
    {
      title: "Görselli tesis",
      value: meta?.withImagesCount,
      description: "Fotoğrafı bulunan tesisler",
      icon: "image",
    },
    {
      title: "Konumlu tesis",
      value: meta?.withLocationCount,
      description: "Koordinatı bulunan tesisler",
      icon: "location",
    },
  ];

  const lastUpdate =
    !loading && !error && meta?.scrapedAt ? new Date(meta.scrapedAt) : null;

  return (
    <section
      className="stats-section"
      aria-label="Sağlık tesisi istatistikleri"
      aria-busy={loading}
    >
      <div className="stats-heading">
        <div>
          <h2>Genel Bakış</h2>
          <p>{provinceLabel} sağlık tesisleri veri özeti</p>
        </div>

        {lastUpdate && !Number.isNaN(lastUpdate.getTime()) && (
          <span className="stats-update">
            Son güncelleme:{" "}
            {lastUpdate.toLocaleString("tr-TR", {
              timeZone: "Europe/Istanbul",
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </span>
        )}
      </div>

      {error && (
        <div className="stats-error" role="alert">
          <span>İstatistikler şu anda yüklenemiyor.</span>

          <button type="button" onClick={() => setRetry((value) => value + 1)}>
            Tekrar dene
          </button>
        </div>
      )}

      <div className="stats-grid">
        {statistics.map((stat) => (
          <article className="stat-card" key={stat.icon}>
            <div className="stat-icon">
              <StatisticIcon type={stat.icon} />
            </div>

            <div className="stat-content">
              <span className="stat-title">{stat.title}</span>

              {loading ? (
                <div className="stat-skeleton" aria-label="Yükleniyor" />
              ) : (
                <strong className="stat-value">
                  {!error && typeof stat.value === "number"
                    ? stat.value.toLocaleString("tr-TR")
                    : "—"}
                </strong>
              )}

              <span className="stat-description">{stat.description}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
