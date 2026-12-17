"use client";

import { useState } from "react";
import type { HealthFacility } from "../types/facility";
import { Stethoscope } from "lucide-react";

import FacilityImagePlaceholder from "./FacilityImagePlaceholder";

import {
  getFacilityLocationLabel,
  getFamilyDoctors,
} from "../lib/facilityPresentation";

interface FacilityCardProps {
  facility: HealthFacility & {
    distanceKm?: number;
  };
  onDetails?: (facility: HealthFacility) => void;
}

type IconName = "hospital" | "location" | "phone" | "bed" | "arrow";

function CardIcon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === "hospital" && (
        <>
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <path d="M12 6v6M9 9h6M9 21v-5h6v5" />
        </>
      )}

      {name === "location" && (
        <>
          <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
          <circle cx="12" cy="10" r="2.5" />
        </>
      )}

      {name === "phone" && (
        <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.7 3a2 2 0 0 1-.6 2.1L8 10a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.6l3 .7a2 2 0 0 1 1.7 2Z" />
      )}

      {name === "bed" && (
        <>
          <path d="M3 18V6M21 18V9a3 3 0 0 0-3-3h-7v9M3 15h18M3 18v3M21 18v3" />
          <circle cx="7" cy="10" r="2" />
        </>
      )}

      {name === "arrow" && <path d="M5 12h14m-6-6 6 6-6 6" />}
    </svg>
  );
}

function safeUrl(value?: string | null): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);

    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export default function FacilityCard({
  facility,
  onDetails,
}: FacilityCardProps) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const locationLabel = getFacilityLocationLabel(facility);

  const familyDoctors = getFamilyDoctors(facility);

  const imageUrl =
    safeUrl(facility.thumbnailUrl) ||
    facility.images.map(safeUrl).find(Boolean) ||
    null;

  const phone = facility.primaryPhone || facility.phones[0] || null;

  const phoneHref = phone ? phone.replace(/[^\d+]/g, "") : "";

  const lat = facility.location?.lat;
  const lng = facility.location?.lng;

  const hasLocation =
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180;

  const mapUrl =
    safeUrl(facility.location?.googleMapsUrl) ||
    (hasLocation
      ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
      : null);

  const sourceUrl = safeUrl(facility.sourceUrl);

  return (
    <article className="facility-card">
      {/* Tesis görseli */}

      <div className="facility-card-media">
        {imageUrl && failedImage !== imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={facility.name}
            className="facility-card-image"
            loading="lazy"
            decoding="async"
            onError={() => setFailedImage(imageUrl)}
          />
        ) : (
          <FacilityImagePlaceholder facility={facility} variant="card" />
        )}

        <span className="facility-category-badge">{facility.category}</span>
      </div>

      {/* Tesis bilgileri */}

      <div className="facility-card-body">
        <div className="facility-card-status">
          <span
            className={`facility-location-status ${
              hasLocation ? "available" : "unavailable"
            }`}
          >
            <span className="facility-status-dot" />

            {hasLocation ? "Konum mevcut" : "Koordinat bulunmuyor"}
          </span>

          {typeof facility.distanceKm === "number" &&
            Number.isFinite(facility.distanceKm) &&
            facility.distanceKm >= 0 && (
              <span className="facility-distance">
                {facility.distanceKm.toLocaleString("tr-TR", {
                  maximumFractionDigits: 1,
                })}{" "}
                km
              </span>
            )}
        </div>

        <h3 className="facility-card-title">{facility.name}</h3>

        <div className="facility-card-information">
          <div className="facility-info-row">
            <CardIcon name="location" />

            <span>{locationLabel}</span>
          </div>

          {facility.address && (
            <p className="facility-card-address">{facility.address}</p>
          )}

          {typeof facility.bedCapacity === "number" &&
            facility.bedCapacity > 0 && (
              <div className="facility-info-row">
                <CardIcon name="bed" />

                <span>
                  {facility.bedCapacity.toLocaleString("tr-TR")} yatak
                  kapasitesi
                </span>
              </div>
            )}

          {familyDoctors.length > 0 && (
            <div className="facility-doctor-summary">
              <div className="facility-doctor-summary-icon">
                <Stethoscope
                  size={18}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </div>

              <div className="facility-doctor-summary-content">
                <strong>
                  {familyDoctors.length.toLocaleString("tr-TR")} Aile Hekimi
                </strong>

                <span>
                  Hekim bilgileri tesis detaylarında
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Kart işlemleri */}

        <div className="facility-card-actions">
          {onDetails ? (
            <button
              type="button"
              className="facility-detail-button"
              onClick={() => onDetails(facility)}
            >
              Detayları incele
              <CardIcon name="arrow" size={16} />
            </button>
          ) : sourceUrl ? (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="facility-detail-button"
            >
              Resmî kaynak
              <CardIcon name="arrow" size={16} />
            </a>
          ) : (
            <span className="facility-source-unavailable">
              Kaynak bağlantısı yok
            </span>
          )}

          {phoneHref && /\d/.test(phoneHref) && (
            <a
              href={`tel:${phoneHref}`}
              className="facility-action-button"
              aria-label={`${facility.name} telefonla ara`}
              title="Telefonla ara"
            >
              <CardIcon name="phone" />
            </a>
          )}

          {mapUrl && (
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="facility-action-button"
              aria-label={`${facility.name} haritada aç`}
              title="Haritada aç"
            >
              <CardIcon name="location" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
