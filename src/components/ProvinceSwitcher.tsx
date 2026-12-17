"use client";

import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";

import type { ProvinceSummary } from "../types/facility";
import { PROVINCE_LIST } from "../lib/provinces";
import { useProvince } from "./ProvinceContext";

interface ProvincesApiResponse {
  provinces: ProvinceSummary[];
}

export default function ProvinceSwitcher() {
  const { province, setProvince } = useProvince();

  const [summaries, setSummaries] = useState<ProvinceSummary[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProvinces() {
      try {
        const response = await fetch("/api/iller", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("İl bilgileri alınamadı.");
        }

        const data: ProvincesApiResponse = await response.json();

        if (!controller.signal.aborted && Array.isArray(data.provinces)) {
          setSummaries(data.provinces);
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        console.error("İl bilgileri yüklenemedi:", error);
      }
    }

    void loadProvinces();

    return () => {
      controller.abort();
    };
  }, []);

  return (
    <div className="province-selector">
      <div className="province-selector-heading">
        <MapPin size={16} aria-hidden="true" />

        <span>Sağlık tesisleri bölgesi</span>
      </div>

      <div className="province-switcher" role="group" aria-label="İl seçimi">
        {PROVINCE_LIST.map((item) => {
          const isActive = province === item.slug;

          const summary = summaries.find((entry) => entry.id === item.slug);

          return (
            <button
              key={item.slug}
              type="button"
              className={`province-pill${isActive ? " active" : ""}`}
              aria-pressed={isActive}
              onClick={() => setProvince(item.slug)}
            >
              <span className="province-badge">{item.plateCode}</span>

              <span className="province-pill-content">
                <span className="province-name">{item.name}</span>

                {summary && (
                  <span className="province-count">
                    {summary.totalFacilities.toLocaleString("tr-TR")} tesis
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
