"use client";

import { useEffect, useState } from "react";

import type {
  CategorySummary,
  FacilityApiResponse,
  HealthFacility,
} from "../types/facility";

import type { ProvinceSlug } from "../types/province";

import { DEFAULT_PROVINCE, getProvinceConfig } from "../lib/provinces";

import FacilityCard from "./FacilityCard";
import FacilityModal from "./FacilityModal";
interface CategoriesResponse {
  categories: CategorySummary[];
  districts: string[];
  scrapedAt: string;
}

const PAGE_SIZE = 24;

interface FacilityDirectoryProps {
  province?: ProvinceSlug;
}

export default function FacilityDirectory({
  province = DEFAULT_PROVINCE,
}: FacilityDirectoryProps) {
  const provinceLabel = getProvinceConfig(province).name;
  const [query, setQuery] = useState("");
  const [district, setDistrict] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);

  const [result, setResult] = useState<FacilityApiResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [filterError, setFilterError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [selectedFacility, setSelectedFacility] =
    useState<HealthFacility | null>(null);

  // Kategoriler ve ilçeler

  useEffect(() => {
    const controller = new AbortController();

    async function loadFilters() {
      setFilterError(false);

      try {
        const params = new URLSearchParams({
          il: province,
        });

        const response = await fetch(`/api/kategoriler?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Filtreler alınamadı.");
        }

        const data: CategoriesResponse = await response.json();

        if (!Array.isArray(data.categories) || !Array.isArray(data.districts)) {
          throw new Error("Geçersiz filtre verisi.");
        }

        if (!controller.signal.aborted) {
          setCategories(data.categories);
          setDistricts(data.districts);
        }
      } catch {
        if (!controller.signal.aborted) {
          setFilterError(true);
        }
      }
    }

    void loadFilters();

    return () => controller.abort();
  }, [province, retry]);

  // Sağlık tesisleri

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError(false);

    const timeout = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          il: province,
        });

        if (query.trim()) {
          params.set("q", query.trim());
        }

        if (district) {
          params.set("ilce", district);
        }

        if (category) {
          params.set("kategori", category);
        }

        params.set("sayfa", String(page));
        params.set("limit", String(PAGE_SIZE));

        const response = await fetch(`/api/tesisler?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Tesisler alınamadı.");
        }

        const data: FacilityApiResponse = await response.json();

        if (!Array.isArray(data.data) || !data.meta) {
          throw new Error("Geçersiz tesis verisi.");
        }

        if (!controller.signal.aborted) {
          setResult(data);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError(true);
          setResult(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [province, query, district, category, page, retry]);

  const hasFilters = Boolean(query || district || category);

  function resetFilters() {
    setQuery("");
    setDistrict("");
    setCategory("");
    setPage(1);
  }

  function selectCategory(id: string) {
    setCategory(id);
    setPage(1);
  }

  return (
    <section
      id="tesisler"
      className="facility-directory"
      aria-label="Sağlık tesisleri rehberi"
    >
      <div className="directory-heading">
        <div>
          <h2>{provinceLabel} Sağlık Tesisleri Rehberi</h2>

          <p>
            {provinceLabel} genelinde aradığınız sağlık kuruluşunu kolayca
            bulun.
          </p>
        </div>

        {hasFilters && (
          <button type="button" className="filter-reset" onClick={resetFilters}>
            Filtreleri temizle
          </button>
        )}
      </div>

      <div className="directory-filters">
        <div className="directory-filter-row">
          {/* Arama */}
          <div className="directory-search">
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
              <circle cx="11" cy="11" r="7" />
              <path d="m16 16 5 5" />
            </svg>

            <input
              type="search"
              placeholder={
                province === "adiyaman"
                  ? "Tesis, ilçe, adres veya doktor ara..."
                  : "Sağlık tesisi, ilçe veya adres ara..."
              }
              aria-label="Sağlık tesisi ara"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />

            {query && (
              <button
                type="button"
                className="search-clear"
                aria-label="Aramayı temizle"
                onClick={() => {
                  setQuery("");
                  setPage(1);
                }}
              >
                ×
              </button>
            )}
          </div>

          {/* İlçe seçimi */}
          <div className="directory-select">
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
              <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>

            <select
              aria-label="İlçe seç"
              value={district}
              onChange={(event) => {
                setDistrict(event.target.value);
                setPage(1);
              }}
            >
              <option value="">Tüm ilçeler</option>

              {[...districts]
                .sort((a, b) => a.localeCompare(b, "tr"))
                .map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Kategoriler */}
        <div className="directory-categories">
          <button
            type="button"
            aria-pressed={category === ""}
            className={`category-chip ${category === "" ? "active" : ""}`}
            onClick={() => selectCategory("")}
          >
            Tümü
          </button>

          {categories.map((item) => (
            <button
              type="button"
              key={item.id}
              aria-pressed={category === item.id}
              className={`category-chip ${
                category === item.id ? "active" : ""
              }`}
              onClick={() => selectCategory(item.id)}
            >
              {item.name}

              <span className="category-count">{item.count}</span>
            </button>
          ))}
        </div>

        {filterError && (
          <div className="directory-notice" role="alert">
            Kategoriler veya ilçeler yüklenemedi.
            <button
              type="button"
              className="directory-button"
              onClick={() => setRetry((value) => value + 1)}
            >
              Tekrar dene
            </button>
          </div>
        )}
      </div>

      {/* Sonuç başlığı */}
      <div className="directory-results-heading">
        <span aria-live="polite">
          {loading
            ? "Sağlık tesisleri yükleniyor..."
            : error
              ? "Tesisler yüklenemedi"
              : `${(result?.meta.total ?? 0).toLocaleString(
                  "tr-TR",
                )} sağlık tesisi bulundu`}
        </span>

        {!loading && !error && result && (
          <span>
            Sayfa {page} / {Math.max(1, result.meta.totalPages)}
          </span>
        )}
      </div>

      {/* Yükleniyor */}
      {loading && (
        <div className="facility-grid" aria-busy="true">
          {Array.from({ length: 6 }, (_, index) => (
            <div className="facility-skeleton" key={index}>
              <div className="facility-skeleton-image" />

              <div className="facility-skeleton-body">
                <span />
                <span />
                <span />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Hata */}
      {!loading && error && (
        <div className="directory-empty" role="alert">
          <h3>Sağlık tesisleri yüklenemedi</h3>
          <p>Lütfen bağlantınızı kontrol edip tekrar deneyin.</p>

          <button
            type="button"
            className="directory-button"
            onClick={() => setRetry((value) => value + 1)}
          >
            Tekrar dene
          </button>
        </div>
      )}

      {/* Sonuç bulunamadı */}
      {!loading && !error && result?.data.length === 0 && (
        <div className="directory-empty">
          <h3>Sağlık tesisi bulunamadı</h3>
          <p>Arama kelimenizi veya filtrelerinizi değiştirebilirsiniz.</p>

          {hasFilters && (
            <button
              type="button"
              className="directory-button"
              onClick={resetFilters}
            >
              Filtreleri temizle
            </button>
          )}
        </div>
      )}

      {/* Tesis listesi */}

      {!loading && !error && result && (
        <div className="facility-grid">
          {result.data.map((facility) => (
            <FacilityCard
              key={facility.id}
              facility={facility}
              onDetails={setSelectedFacility}
            />
          ))}
        </div>
      )}

      {/* Sayfalama */}
      {!loading && !error && result && result.meta.totalPages > 1 && (
        <div className="directory-pagination">
          <button
            type="button"
            className="directory-button"
            disabled={page <= 1}
            onClick={() => setPage((value) => value - 1)}
          >
            ← Önceki
          </button>

          <span>
            {page} / {result.meta.totalPages}
          </span>

          <button
            type="button"
            className="directory-button"
            disabled={page >= result.meta.totalPages}
            onClick={() => setPage((value) => value + 1)}
          >
            Sonraki →
          </button>
        </div>
      )}
      {/* Tesis detay penceresi */}

      {selectedFacility && (
        <FacilityModal
          key={selectedFacility.id}
          facility={selectedFacility}
          onClose={() => setSelectedFacility(null)}
        />
      )}
    </section>
  );
}
