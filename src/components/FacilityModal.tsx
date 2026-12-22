"use client";

import { useEffect, useRef, useState } from "react";
import type { HealthFacility } from "../types/facility";
import { Stethoscope } from "lucide-react";

import FacilityImagePlaceholder from "./FacilityImagePlaceholder";

import {
  getFacilityProvince,
  getFacilityLocationLabel,
  getFamilyDoctors,
  getOtherServices,
} from "../lib/facilityPresentation";

interface FacilityModalProps {
  facility: HealthFacility;
  onClose: () => void;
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

function safeMapEmbed(value?: string | null): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);

    const allowedHosts = [
      "www.google.com",
      "google.com",
      "maps.google.com",
      "www.google.com.tr",
      "maps.google.com.tr",
    ];

    const validPath =
      url.pathname === "/maps/embed" ||
      url.pathname.startsWith("/maps/embed/") ||
      (url.pathname === "/maps" && url.searchParams.get("output") === "embed");

    if (
      url.protocol === "https:" &&
      allowedHosts.includes(url.hostname) &&
      validPath
    ) {
      return url.href;
    }

    return null;
  } catch {
    return null;
  }
}

export default function FacilityModal({
  facility,
  onClose,
}: FacilityModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const provinceConfig = getFacilityProvince(facility);

  const locationLabel = getFacilityLocationLabel(facility);

  const familyDoctors = getFamilyDoctors(facility);

  const otherServices = getOtherServices(facility);

  const images = Array.from(
    new Set(
      [facility.thumbnailUrl, ...facility.images]
        .map(safeUrl)
        .filter((url): url is string => Boolean(url)),
    ),
  );

  const currentImage = images[activeImage];

  const phones = Array.from(
    new Set(
      [facility.primaryPhone, ...facility.phones].filter(
        (phone): phone is string => Boolean(phone),
      ),
    ),
  );

  const website = safeUrl(facility.website);
  const sourceUrl = safeUrl(facility.sourceUrl);
  const mapEmbedUrl = safeMapEmbed(facility.location?.mapEmbedUrl);

  const lat = facility.location?.lat;
  const lng = facility.location?.lng;

  const hasCoordinates =
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180;

  const mapUrl =
    safeUrl(facility.location?.googleMapsUrl) ||
    (hasCoordinates
      ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
      : null);

  const attachments = facility.attachments.filter((attachment) =>
    safeUrl(attachment.url),
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousFocus = document.activeElement as HTMLElement | null;

    const previousOverflow = document.body.style.overflow;

    if (!dialog.open) {
      dialog.showModal();
    }

    document.body.style.overflow = "hidden";

    return () => {
      if (dialog.open) {
        dialog.close();
      }

      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, []);

  function previousImage() {
    setActiveImage((index) =>
      images.length ? (index - 1 + images.length) % images.length : 0,
    );
  }

  function nextImage() {
    setActiveImage((index) =>
      images.length ? (index + 1) % images.length : 0,
    );
  }

  function markImageFailed(url: string) {
    setFailedImages((previous) =>
      previous.includes(url) ? previous : [...previous, url],
    );
  }

  return (
    <dialog
      ref={dialogRef}
      className="facility-dialog"
      aria-labelledby="facility-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="facility-modal-panel">
        {/* Modal başlığı */}

        <header className="facility-modal-header">
          <div className="facility-modal-heading">
            <span className="modal-eyebrow">SAĞLIK TESİSİ DETAYI</span>

            <h2 id="facility-modal-title">{facility.name}</h2>

            <p>
              {facility.category} · {locationLabel}
            </p>
          </div>

          <button
            type="button"
            className="modal-close-button"
            onClick={onClose}
            aria-label="Detay penceresini kapat"
            autoFocus
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        <div className="facility-modal-content">
          {/* Fotoğraf galerisi */}

          <section className="modal-gallery" aria-label="Tesis fotoğrafları">
            <div className="modal-main-image">
              {currentImage && !failedImages.includes(currentImage) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={currentImage}
                  alt={`${facility.name} - Fotoğraf ${activeImage + 1}`}
                  onError={() => markImageFailed(currentImage)}
                />
              ) : (
                <div className="modal-image-placeholder">
                  <svg
                    width="56"
                    height="56"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="4" y="3" width="16" height="18" rx="2" />
                    <path d="M12 6v6M9 9h6M9 21v-5h6v5" />
                  </svg>

                  <FacilityImagePlaceholder
                    facility={facility}
                    variant="modal"
                  />
                </div>
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    className="gallery-arrow gallery-prev"
                    onClick={previousImage}
                    aria-label="Önceki fotoğraf"
                  >
                    ‹
                  </button>

                  <button
                    type="button"
                    className="gallery-arrow gallery-next"
                    onClick={nextImage}
                    aria-label="Sonraki fotoğraf"
                  >
                    ›
                  </button>

                  <span className="gallery-counter" aria-live="polite">
                    {activeImage + 1} / {images.length}
                  </span>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="modal-thumbnails">
                {images.map((image, index) => (
                  <button
                    type="button"
                    key={image}
                    className={`modal-thumbnail ${
                      activeImage === index ? "active" : ""
                    }`}
                    onClick={() => setActiveImage(index)}
                    aria-label={`${index + 1}. fotoğrafı göster`}
                    aria-pressed={activeImage === index}
                  >
                    {!failedImages.includes(image) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={image}
                        alt=""
                        loading="lazy"
                        onError={() => markImageFailed(image)}
                      />
                    ) : (
                      <span>Görsel yok</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Genel bilgiler */}

          <section className="modal-section">
            <h3>Genel Bilgiler</h3>

            <div className="modal-info-grid">
              <div className="modal-info-card">
                <span>İl / Plaka Kodu</span>

                <strong>
                  {provinceConfig.name} · {provinceConfig.plateCode}
                </strong>
              </div>

              <div className="modal-info-card">
                <span>İlçe</span>

                <strong>{facility.district || "Belirtilmemiş"}</strong>
              </div>

              <div className="modal-info-card">
                <span>Yatak kapasitesi</span>
                <strong>
                  {typeof facility.bedCapacity === "number"
                    ? `${facility.bedCapacity.toLocaleString("tr-TR")} yatak`
                    : "Belirtilmemiş"}
                </strong>
              </div>

              <div className="modal-info-card">
                <span>Telefon</span>

                {phones.length > 0 ? (
                  phones.map((phone) => {
                    const number = phone.replace(/[^\d+]/g, "");

                    return /\d/.test(number) ? (
                      <a key={phone} href={`tel:${number}`}>
                        {phone}
                      </a>
                    ) : (
                      <strong key={phone}>{phone}</strong>
                    );
                  })
                ) : (
                  <strong>Belirtilmemiş</strong>
                )}
              </div>

              <div className="modal-info-card">
                <span>Web sitesi</span>

                {website ? (
                  <a href={website} target="_blank" rel="noopener noreferrer">
                    Web sitesini ziyaret et ↗
                  </a>
                ) : (
                  <strong>Belirtilmemiş</strong>
                )}
              </div>

              {facility.email && (
                <div className="modal-info-card">
                  <span>E-posta</span>

                  <a href={`mailto:${facility.email}`}>{facility.email}</a>
                </div>
              )}

              <div className="modal-info-card modal-info-wide">
                <span>Adres</span>

                <strong>
                  {facility.address || "Adres bilgisi bulunmuyor"}
                </strong>
              </div>
              {facility.rawNotes?.trim() && (
                <div className="modal-info-card modal-info-wide">
                  <span>Ek Tesis Bilgileri</span>

                  <strong className="modal-raw-notes">
                    {facility.rawNotes}
                  </strong>
                </div>
              )}
            </div>
          </section>

          {/* Özellikli hizmetler */}

          {/* Bağlı aile hekimleri */}

          {familyDoctors.length > 0 && (
            <section className="modal-section">
              <div className="modal-section-heading">
                <h3>Bağlı Aile Hekimleri</h3>

                <span className="modal-section-count">
                  {familyDoctors.length} hekim
                </span>
              </div>

              <div className="modal-doctor-grid">
                {familyDoctors.map((doctor) => (
                  <article className="modal-doctor-card" key={doctor}>
                    <div className="modal-doctor-icon">
                      <Stethoscope
                        size={22}
                        strokeWidth={1.7}
                        aria-hidden="true"
                      />
                    </div>

                    <div className="modal-doctor-information">
                      <strong>{doctor}</strong>

                      <span>Aile Hekimi</span>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Diğer özellikli hizmetler */}

          {otherServices.length > 0 && (
            <section className="modal-section">
              <h3>Özellikli Hizmetler</h3>

              <div className="modal-service-list">
                {otherServices.map((service, index) => (
                  <span
                    className="modal-service-chip"
                    key={`${service}-${index}`}
                  >
                    {service}
                  </span>
                ))}
              </div>
            </section>
          )}
          {/* Bağlı hastaneler */}

          {facility.subHospitals.length > 0 && (
            <section className="modal-section">
              <h3>Bağlı Hastaneler</h3>

              <div className="modal-linked-list">
                {facility.subHospitals.map((hospital, index) => (
                  <div className="modal-list-item" key={`${hospital}-${index}`}>
                    {hospital}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Google Haritalar */}

          <section className="modal-section">
            <h3>Konum Bilgisi</h3>

            {mapEmbedUrl ? (
              <iframe
                className="modal-map"
                src={mapEmbedUrl}
                title={`${facility.name} konumu`}
                loading="lazy"
                referrerPolicy="no-referrer"
                allowFullScreen
              />
            ) : (
              <div className="modal-map-placeholder">
                {hasCoordinates
                  ? "Tesisin koordinat bilgisi mevcut."
                  : "Gömülü harita veya koordinat bilgisi bulunmuyor."}
              </div>
            )}

            {hasCoordinates && (
              <p className="modal-coordinates">
                Enlem: {lat} · Boylam: {lng}
              </p>
            )}

            {mapUrl && (
              <a
                className="modal-primary-button"
                href={mapUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Google Haritalar&apos;da aç ↗
              </a>
            )}
          </section>

          {/* PDF ve Excel belgeleri */}

          {attachments.length > 0 && (
            <section className="modal-section">
              <h3>Belgeler ve Dosyalar</h3>

              <div className="modal-linked-list">
                {attachments.map((attachment, index) => (
                  <a
                    className="modal-list-item"
                    key={`${attachment.url}-${index}`}
                    href={safeUrl(attachment.url)!}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>{attachment.title || "Belgeyi aç"}</span>

                    <span className="modal-file-type">
                      {attachment.type.toUpperCase()}
                    </span>
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* Ek resmî sayfalar */}

          {facility.subPages.length > 0 && (
            <section className="modal-section">
              <h3>Ek Bilgiler</h3>

              <div className="modal-linked-list">
                {facility.subPages.map((page, index) => {
                  const url = safeUrl(page.url);

                  return (
                    <div className="modal-subpage" key={`${page.url}-${index}`}>
                      {url ? (
                        <a href={url} target="_blank" rel="noopener noreferrer">
                          {page.title} ↗
                        </a>
                      ) : (
                        <strong>{page.title}</strong>
                      )}

                      {page.address && <p>{page.address}</p>}

                      {page.phones.map((phone, phoneIndex) => (
                        <p key={`${phone}-${phoneIndex}`}>{phone}</p>
                      ))}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Modal alt alanı */}

        <footer className="facility-modal-footer">
          <span>Kaynak: {provinceConfig.sourceName}</span>

          {sourceUrl && (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="modal-secondary-button"
            >
              Resmî kaynağı görüntüle ↗
            </a>
          )}
        </footer>
      </div>
    </dialog>
  );
}
