# Antikor Sağlık 06 — Etap Etap Proje Planı

Bu repo, kodlamaya başlamadan önce **klasör iskeletini** ve **ekip içi görev planını** içerir. Kodlar Beyza (Tasarım & Frontend) ve Backend geliştiricisi (Bot, API, Mobil entegrasyon) tarafından ilgili klasörlere yazılacaktır.

---

## 1. Sistem Mimarisi (GitHub + GitHub Actions + Vercel + Mobil)

1. **Veri Toplama Botu (`scripts/` + `.github/workflows/`):**
   - `https://ankaraism.saglik.gov.tr/TR-80707/saglik-tesislerimiz.html` adresini düzenli aralıklarla (GitHub Actions cron + manuel tetikleme) tarar.
   - Çektiği tüm tesisleri yapılandırılmış JSON olarak `public/data/` klasörüne kaydeder ve repoya otomatik commit atar.
2. **Backend API (`src/app/api/` + `src/lib/` + `src/types/`):**
   - Vercel üzerinde çalışan Next.js API Route'ları `public/data/` altındaki JSON verilerini filtreler, arar, kullanıcının konumuna göre mesafe sıralaması yapar ve CORS açık şekilde mobil uygulamaya sunar.
3. **Web Arayüzü (`src/app/` + `src/components/` + `public/assets/`):**
   - Beyza'nın logosunu ve belirlenen **Midnight Navy / Light Theme** renk paletini kullanır.
4. **Mobil Uygulama (`mobile/`):**
   - Vercel URL'si üzerinden Retrofit veya doğrudan statik JSON (`/data/tesisler.json`) tüketir.

**Neden Bot GitHub Actions'ta çalışmalı?**
Vercel Serverless fonksiyonlarında istek başına süre sınırı vardır. 150+ sayfayı ve alt sayfaları tek bir HTTP isteğinde kazımak zaman aşımına takılır. Botu GitHub Actions üzerinde çalıştırıp çıktıyı `public/data/` klasörüne yazdırmak hem ücretsizdir hem de Vercel CDN üzerinden sıfır gecikmeyle yanıt verir.

---

## 2. Etap Etap İş Bölümü

| Etap | Sorumlu | Yapılacaklar | Rehber |
| :--- | :--- | :--- | :--- |
| **Etap 1** | **Beyza** | GitHub repo ayarları (Collaborator + Actions yazma izni), logo ekleme (`public/assets/`) | [ETAP 1](docs/ETAP_1_BEYZA_GITHUB_VE_TASARIM.md) |
| **Etap 2** | **Beyza** | Midnight Navy & Light Theme CSS kurulumu, Navbar, Kart, Filtre ve Detay Modal UI kodlaması | [ETAP 1](docs/ETAP_1_BEYZA_GITHUB_VE_TASARIM.md) |
| **Etap 3** | **Backend** | Hedef sitedeki 5 HTML/Excel yapısını çeken kazıyıcı bot (`scripts/`) ve JSON çıktıları (`public/data/`) | [ETAP 2](docs/ETAP_2_BACKEND_BOT_VE_API.md) |
| **Etap 4** | **Backend** | Tip tanımları (`src/types/`), yardımcı fonksiyonlar (`src/lib/`), API uçları (`src/app/api/`) ve GitHub Actions workflow (`.github/workflows/`) | [ETAP 2](docs/ETAP_2_BACKEND_BOT_VE_API.md) |
| **Etap 5** | **Ortak** | Vercel'e GitHub reposunu bağlama, CORS & görsel domain izinleri, canlı endpoint testleri | [ETAP 3](docs/ETAP_3_VERCEL_DEPLOY_VE_MOBIL_RETROFIT.md) |
| **Etap 6** | **Backend / Mobil** | Android Retrofit DTO, servis arayüzü ve harita/arama entegrasyonu | [ETAP 3](docs/ETAP_3_VERCEL_DEPLOY_VE_MOBIL_RETROFIT.md) |

---

## 3. Tema Renk Paleti (Kesin Referans)

### Midnight Navy (Dark Mode)
| Rol | HEX |
| :--- | :--- |
| Background | `#00082D` |
| Surface | `#07143C` |
| Card | `#0D1C4D` |
| Elevated | `#15275A` |
| Silver | `#B4B4B4` |
| Text | `#F2F4FF` |

### Light Theme (Light Mode)
| Rol | HEX |
| :--- | :--- |
| Background | `#F2F4FF` |
| Surface | `#FFFFFF` |
| Card | `#FFFFFF` |
| Elevated | `#E7EBF7` |
| Secondary text | `#475569` |
| Text | `#00082D` |

---

## 4. Klasör Yapısı ve Sahiplik

```text
antikor-saglik06/
├── .github/workflows/       -> (Backend) Otomatik bot GitHub Actions dosyası
├── docs/                    -> Etap etap rehberler
├── mobile/                  -> (Mobil) Retrofit / JSON entegrasyon notları veya kodu
├── public/
│   ├── assets/              -> (Beyza) Logo ve statik tasarım görselleri
│   └── data/                -> (Backend/Bot) Üretilecek JSON verileri
├── scripts/                 -> (Backend) Ankara İSM kazıyıcı bot scripti
└── src/
    ├── types/               -> (Ortak Kontrat) TypeScript veri modelleri
    ├── lib/                 -> (Backend) JSON okuma, TR normalize arama, Haversine mesafe
    ├── components/          -> (Beyza) Tema, Navbar, Kart, Filtre ve Detay bileşenleri
    └── app/
        └── api/
            ├── health/      -> (Backend) Sistem ve son çekim durumu
            ├── kategoriler/ -> (Backend) Kategori ve ilçe listesi
            └── tesisler/    -> (Backend) Liste, arama, filtre, mesafe ve [id] detay ucu
```
