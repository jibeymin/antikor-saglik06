import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import ThemeProvider from "../components/ThemeProvider";
import ProvinceProvider from "../components/ProvinceContext";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

import "./globals.css";

export const metadata: Metadata = {
  title: "Antikor Sağlık 06",
  description: "Ankara ve Adıyaman Sağlık Tesisleri Rehberi",
  applicationName: "Antikor Sağlık 06",
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
    apple: "/logo-optimized.png",
  },
};

const themeScript = `
  try {
    const theme = localStorage.getItem("antikor-saglik06-theme");

    document.documentElement.dataset.theme =
      theme === "light" ? "light" : "dark";
  } catch {
    document.documentElement.dataset.theme = "dark";
  }
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr" data-theme="dark" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: themeScript,
          }}
        />
      </head>

      <body>
        <ThemeProvider>
          <Suspense
            fallback={
              <div className="app-container" role="status">
                Sağlık rehberi yükleniyor...
              </div>
            }
          >
            <ProvinceProvider>
              <a href="#main-content" className="skip-link">
                Ana içeriğe geç
              </a>

              <Navbar />

              {children}

              <Footer />
            </ProvinceProvider>
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  );
}
