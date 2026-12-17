import {
  Ambulance,
  Building2,
  Cross,
  HeartPulse,
  Hospital,
  Microscope,
  Pill,
  Smile,
  Stethoscope,
} from "lucide-react";

import type { HealthFacility } from "../types/facility";
import { getFacilityProvince } from "../lib/facilityPresentation";

interface FacilityImagePlaceholderProps {
  facility: HealthFacility;
  variant?: "card" | "modal";
}

function getCategoryIcon(category: string) {
  const value = category.toLocaleLowerCase("tr-TR");

  if (value.includes("aile sağlığı") || value.includes("aile hekim")) {
    return Stethoscope;
  }

  if (value.includes("ağız") || value.includes("diş")) {
    return Smile;
  }

  if (
    value.includes("acil") ||
    value.includes("112") ||
    value.includes("ambulans")
  ) {
    return Ambulance;
  }

  if (value.includes("hastane")) {
    return Hospital;
  }

  if (value.includes("laboratuvar")) {
    return Microscope;
  }

  if (value.includes("eczane")) {
    return Pill;
  }

  if (value.includes("sağlıklı hayat")) {
    return HeartPulse;
  }

  if (value.includes("sağlık")) {
    return Cross;
  }

  return Building2;
}

export default function FacilityImagePlaceholder({
  facility,
  variant = "card",
}: FacilityImagePlaceholderProps) {
  const Icon = getCategoryIcon(facility.category);

  const province = getFacilityProvince(facility);

  return (
    <div
      className={[
        variant === "card"
          ? "facility-image-placeholder"
          : "modal-image-placeholder",
        "facility-visual-placeholder",
        `facility-visual-${variant}`,
      ].join(" ")}
    >
      <div className="facility-placeholder-decoration" aria-hidden="true" />

      <div className="facility-placeholder-icon">
        <Icon
          size={variant === "modal" ? 42 : 30}
          strokeWidth={1.5}
          aria-hidden="true"
        />
      </div>

      <div className="facility-placeholder-content">
        <strong>
          {province.name} · {province.plateCode}
        </strong>

        <span>
          {variant === "modal"
            ? "Bu tesise ait fotoğraf mevcut değil."
            : "Tesis fotoğrafı mevcut değil"}
        </span>
      </div>
    </div>
  );
}
