"use client";

import Link from "next/link";
import BrandLogo from "./BrandLogo";
import ThemeToggle from "./ThemeToggle";
import { useProvince } from "./ProvinceContext";
import { getProvinceHref } from "../lib/provinces";

export default function Navbar() {
  const { province, provinceLabel, plateCode } = useProvince();

  return (
    <header className="app-navbar">
      <div className="navbar-inner">
        <Link href={getProvinceHref(province)} className="navbar-brand">
          <BrandLogo />

          <div className="navbar-brand-text">
            <span className="navbar-brand-title">
              Antikor Sağlık {plateCode}
            </span>

            <span className="navbar-brand-subtitle">
              {provinceLabel} Sağlık Tesisleri Rehberi
            </span>
          </div>
        </Link>

        <div className="navbar-actions">
          <span className="navbar-location">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            {provinceLabel}, Türkiye
          </span>

          <span className="navbar-divider" />

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
