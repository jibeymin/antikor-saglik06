import type { HealthFacility } from "../types/facility";

import { getProvinceConfig, normalizeProvince } from "./provinces";

const FAMILY_DOCTOR_PREFIX = /^Aile Hekimi:\s*/i;

export function getFacilityProvince(facility: HealthFacility) {
  const province =
    facility.provinceCode === "02" ||
    facility.id.startsWith("02-") ||
    normalizeProvince(facility.province) === "adiyaman"
      ? "adiyaman"
      : "ankara";

  return getProvinceConfig(province);
}

export function getFacilityLocationLabel(facility: HealthFacility): string {
  const province = getFacilityProvince(facility);

  return facility.district
    ? `${facility.district}, ${province.name}`
    : province.name;
}

export function getFamilyDoctors(facility: HealthFacility): string[] {
  return Array.from(
    new Set(
      (facility.specializedServices ?? [])
        .filter((service) => FAMILY_DOCTOR_PREFIX.test(service))
        .map((service) => service.replace(FAMILY_DOCTOR_PREFIX, "").trim())
        .filter(Boolean),
    ),
  );
}

export function getOtherServices(facility: HealthFacility): string[] {
  return (facility.specializedServices ?? []).filter(
    (service) => !FAMILY_DOCTOR_PREFIX.test(service),
  );
}
