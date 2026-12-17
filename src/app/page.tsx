"use client";

import StatsOverview from "../components/StatsOverview";
import FacilityDirectory from "../components/FacilityDirectory";
import ProvinceSwitcher from "../components/ProvinceSwitcher";
import { useProvince } from "../components/ProvinceContext";

export default function HomePage() {
  const { province, provinceConfig, plateCode } = useProvince();

  return (
    <main id="main-content" className="app-container" tabIndex={-1}>
      <ProvinceSwitcher />

      <section className="hero">
        <div className="hero-content">
          <span className="hero-badge">ANTİKOR SAĞLIK {plateCode}</span>

          <h1>{provinceConfig.title}</h1>

          <p>{provinceConfig.description}</p>

          <a
            className="hero-source"
            href={provinceConfig.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg
              width="16"
              height="16"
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
            Kaynak: {provinceConfig.sourceName}
          </a>
        </div>
      </section>

      <StatsOverview key={`stats-${province}`} province={province} />

      <FacilityDirectory key={`directory-${province}`} province={province} />
    </main>
  );
}
