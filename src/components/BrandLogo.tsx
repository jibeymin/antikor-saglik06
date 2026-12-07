"use client";

import Image from "next/image";
import { useState } from "react";

export default function BrandLogo() {
  const [failed, setFailed] = useState(false);

  return (
    <div className="brand-logo">
      {!failed ? (
        <Image
          src="/logo-optimized.png"
          alt="Antikor Sağlık 06"
          width={56}
          height={56}
          className="brand-logo-image"
          onError={() => setFailed(true)}
          priority
        />
      ) : (
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" />
        </svg>
      )}
    </div>
  );
}
