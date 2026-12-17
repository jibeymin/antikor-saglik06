import type { ProvinceConfig, ProvinceSlug } from "../types/province";

export const DEFAULT_PROVINCE: ProvinceSlug = "ankara";

export const PROVINCES: Record<ProvinceSlug, ProvinceConfig> = {
  ankara: {
    slug: "ankara",
    name: "Ankara",
    plateCode: "06",
    title: "Ankara Sağlık Tesisleri",
    description:
      "Ankara genelindeki sağlık tesislerini keşfedin. Hastanelere, sağlık merkezlerine ve iletişim bilgilerine tek noktadan ulaşın.",
    sourceName: "Ankara İl Sağlık Müdürlüğü",
    sourceUrl:
      "https://ankaraism.saglik.gov.tr/TR-80707/saglik-tesislerimiz.html",
  },

  adiyaman: {
    slug: "adiyaman",
    name: "Adıyaman",
    plateCode: "02",
    title: "Adıyaman Sağlık Tesisleri",
    description:
      "Adıyaman genelindeki sağlık tesislerini keşfedin. Hastanelere, sağlık merkezlerine ve iletişim bilgilerine tek noktadan ulaşın.",
    sourceName: "Adıyaman İl Sağlık Müdürlüğü",
    sourceUrl:
      "https://adiyamanism.saglik.gov.tr/TR-55740/saglik-tesislerimiz.html",
  },
};

export const PROVINCE_LIST: ProvinceConfig[] = Object.values(PROVINCES);

export function isProvinceSlug(value: unknown): value is ProvinceSlug {
  return value === "ankara" || value === "adiyaman";
}

export function normalizeProvince(value?: string | null): ProvinceSlug {
  const normalized = (value ?? "")
    .trim()
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i");

  if (normalized === "adiyaman" || normalized === "02") {
    return "adiyaman";
  }

  return DEFAULT_PROVINCE;
}

export function getProvinceConfig(
  province: ProvinceSlug = DEFAULT_PROVINCE,
): ProvinceConfig {
  return PROVINCES[province];
}

export function getProvinceHref(province: ProvinceSlug): string {
  return province === DEFAULT_PROVINCE ? "/" : `/?il=${province}`;
}
