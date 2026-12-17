export type ProvinceSlug = "ankara" | "adiyaman";

export interface ProvinceConfig {
  slug: ProvinceSlug;
  name: string;
  plateCode: string;
  title: string;
  description: string;
  sourceName: string;
  sourceUrl: string;
}
