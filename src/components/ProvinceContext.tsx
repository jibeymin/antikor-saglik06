"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";

import { useSearchParams } from "next/navigation";

import type { ProvinceConfig, ProvinceSlug } from "../types/province";

import {
  DEFAULT_PROVINCE,
  getProvinceConfig,
  normalizeProvince,
} from "../lib/provinces";

interface ProvinceContextValue {
  province: ProvinceSlug;
  provinceConfig: ProvinceConfig;
  provinceLabel: string;
  plateCode: string;
  setProvince: (province: ProvinceSlug) => void;
}

const ProvinceContext = createContext<ProvinceContextValue | null>(null);

export default function ProvinceProvider({
  children,
}: {
  children: ReactNode;
}) {
  const searchParams = useSearchParams();

  const province = normalizeProvince(searchParams.get("il"));

  const provinceConfig = getProvinceConfig(province);

  const setProvince = useCallback(
    (nextProvince: ProvinceSlug) => {
      if (nextProvince === province) {
        return;
      }

      const url = new URL(window.location.href);

      if (nextProvince === DEFAULT_PROVINCE) {
        url.searchParams.delete("il");
      } else {
        url.searchParams.set("il", nextProvince);
      }

      window.history.pushState(
        null,
        "",
        `${url.pathname}${url.search}${url.hash}`,
      );
    },
    [province],
  );

  const value = useMemo<ProvinceContextValue>(
    () => ({
      province,
      provinceConfig,
      provinceLabel: provinceConfig.name,
      plateCode: provinceConfig.plateCode,
      setProvince,
    }),
    [province, provinceConfig, setProvince],
  );

  return (
    <ProvinceContext.Provider value={value}>
      {children}
    </ProvinceContext.Provider>
  );
}

export function useProvince() {
  const context = useContext(ProvinceContext);

  if (!context) {
    throw new Error(
      "useProvince, ProvinceProvider içerisinde kullanılmalıdır.",
    );
  }

  return context;
}
