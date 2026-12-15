export interface FacilityLocation {
  lat: number | null;
  lng: number | null;
  source: "google_maps_iframe" | "nominatim_geocode" | null;
  mapEmbedUrl: string | null;
  googleMapsUrl: string | null;
}

export interface FacilityAttachment {
  title: string;
  url: string;
  type: "xlsx" | "pdf" | "doc" | "other";
}

export interface FacilitySubPage {
  title: string;
  url: string;
  phones: string[];
  address: string | null;
  images: string[];
  mapEmbedUrl: string | null;
  lat: number | null;
  lng: number | null;
}

export interface HealthFacility {
  id: string;
  name: string;
  slug: string;
  category: string;
  categoryId: string;
  province?: string;
  provinceCode?: string;
  district: string | null;
  address: string | null;
  phones: string[];
  primaryPhone: string | null;
  website: string | null;
  email: string | null;
  bedCapacity: number | null;
  specializedServices: string[];
  subHospitals: string[];
  images: string[];
  thumbnailUrl: string | null;
  location: FacilityLocation;
  attachments: FacilityAttachment[];
  subPages: FacilitySubPage[];
  rawNotes: string | null;
  sourceUrl: string;
  updatedAt: string;
}

export interface CategorySummary {
  id: string;
  name: string;
  slug: string;
  sourceUrl: string;
  count: number;
}

export interface ScrapeMeta {
  province?: string;
  provinceCode?: string;
  source: string;
  scrapedAt: string;
  totalFacilities: number;
  totalCategories: number;
  withImagesCount: number;
  withLocationCount: number;
  districts: string[];
}

export interface ProvinceSummary {
  id: "ankara" | "adiyaman";
  code: string;
  name: string;
  source: string;
  totalFacilities: number;
  totalCategories: number;
  withImagesCount: number;
  withLocationCount: number;
  districts: string[];
  scrapedAt: string;
}

export interface FacilityApiResponse {
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    scrapedAt: string;
    province?: string;
  };
  data: Array<HealthFacility & { distanceKm?: number }>;
}
