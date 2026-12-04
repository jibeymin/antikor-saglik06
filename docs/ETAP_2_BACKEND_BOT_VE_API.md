# Etap 3 & 4 — Backend Rehberi (Veri Botu, Otomasyon ve API)

Bu dosya **Backend geliştiricisinin** adım adım kodlayacağı bot, JSON veri şeması, GitHub Actions ve Next.js API uçlarının teknik spesifikasyonudur.

---

## Etap 3: Ankara İSM Derin Kazıyıcı Bot (`scripts/`)

**Hedef URL:** `https://ankaraism.saglik.gov.tr/TR-80707/saglik-tesislerimiz.html`

### 1. Sitede Keşfedilen 5 Farklı Veri Yapısı
Botunu yazarken sayfadaki tüm kategorileri eksiksiz alabilmek için şu **5 yapının tamamını** işlemelisin:

1. **Ana Kategori Listesi & Sayfalama:**
   - Kök sayfadaki kategoriler `#ada_AltSayfalar ul#page_listed li a` içinde listelenir (toplam 13 kategori).
   - Çok sayfalı kategorilerde (Devlet Hastaneleri, İlçe Sağlık, KETEM) `#ada_AltSayfalar_pager a.sayfalandirici_sayfa` linklerindeki `?Sayfa=2`, `?Sayfa=3` parametreleri takip edilmelidir.
2. **Üst Menü Ağacı Fallback'i:**
   - *Entegre Devlet Hastaneleri*, *Toplum Sağlığı Merkezleri* ve *Verem Savaş Dispanserleri* kategorilerinde `#ada_AltSayfalar` boş görünebilir; ancak kök sayfadaki `li.dropdown > ul.dropdown-menu > li.dropdown-submenu` altında tüm alt tesis linkleri mevcuttur. İki kaynak birleştirilmelidir.
3. **HTML Tabloları:**
   - *Göçmen Sağlığı Merkezleri* kategorisi verileri `.page-content-body-hc table` içinde (`İLÇE`, `MERKEZİN ADI`, `ADRES`, `TELEFON`) sunar.
4. **Excel (`.xlsx`) Dosyaları:**
   - *Özel Yataklı Sağlık Tesisleri* kategorisi tesis listesini `.xlsx` eki (`dosyaism.saglik.gov.tr/Eklenti/...`) olarak yayınlar. `xlsx` (SheetJS) kütüphanesi ile indirip ayrıştırmalısın. (İlk satır başlık banner'ı olabileceği için en az 3 dolu sütunu olan satırı tablo başlığı kabul et.)
5. **Fotoğraf Galerisi & Alt Sayfalar:**
   - Tesis detaylarındaki `ul.adasoftPhotoBox` galerilerinde `<a href>` tam çözünürlüklü (`/0/`), `<img>` ise küçük resimdir (`/1/`).
   - Bazı tesislerin kendi sayfası içinde `İletişim` veya `Konum Bilgisi` alt sayfaları (`#ada_AltSayfalar`) bulunur; koordinat ve telefon için bu alt sayfalar da gezilmelidir.
   - CMS kaynaklı boş `<a href="..."></a>` etiketleri `İnternet Sitesi` olarak alınmamalı, metni boş olmayan linkler seçilmelidir.

### 2. Konum (Enlem / Boylam) Çıkarma Stratejisi
- **1. Öncelik (Google Maps Iframe):** Sayfa veya alt sayfalardaki `<iframe src="*google.com/maps*">` içinden `!2d<lng>!3d<lat>` veya `@<lat>,<lng>` koordinatlarını regex ile çıkar.
- **2. Öncelik (Geocoding Fallback):** Harita iframe'i olmayan tesisler için adresi OpenStreetMap Nominatim API'ye (`1 istek/sn` kuralına uyarak) sorgula ve sonucu önceki JSON'dan önbellekle.

### 3. Botun Üreteceği Dosyalar (`public/data/`)
- `public/data/tesisler.json` — Tüm tesislerin dizi (array) hali
- `public/data/kategoriler.json` — Kategori listesi ve tesis sayıları
- `public/data/meta.json` — `scrapedAt`, `totalFacilities`, `withImagesCount`, `withLocationCount`, `districts`

---

## Etap 4: Veri Modeli, Kütüphane ve API Uçları (`src/`)

### 1. Ortak Veri Modeli (`src/types/`)
Her tesis objesinde bulunması gereken temel alanlar:
- `id`, `name`, `slug`, `category`, `categoryId`
- `district` (Ankara'nın 25 ilçesinden biri), `address`
- `phones[]`, `primaryPhone`, `website`, `email`
- `bedCapacity`, `specializedServices[]`, `subHospitals[]`
- `images[]`, `thumbnailUrl`
- `location`: `{ lat, lng, source, mapEmbedUrl, googleMapsUrl }`
- `attachments[]` (`xlsx`, `pdf`), `subPages[]`, `sourceUrl`, `updatedAt`

### 2. Yardımcı Katman (`src/lib/`)
- `public/data/` altındaki JSON dosyalarını okuyan fonksiyonlar.
- Türkçe karakter duyarsız arama için normalizasyon (`ı→i`, `ğ→g`, `ü→u`, `ş→s`, `ö→o`, `ç→c`).
- Mobil cihaz konumuyla en yakın tesisleri bulmak için **Haversine mesafe** fonksiyonu (`distanceKm`).

### 3. API Rotaları (`src/app/api/`)

| Endpoint | Görev | Query Parametreleri |
| :--- | :--- | :--- |
| `GET /api/tesisler` | Filtreli, aramalı, sayfalı tesis listesi | `q`, `kategori`, `ilce`, `hasLocation`, `hasImage`, `lat`, `lng`, `sayfa`, `limit` |
| `GET /api/tesisler/[id]` | Tek tesisin tüm detayı (`id` veya `slug` ile) | — |
| `GET /api/kategoriler` | Kategoriler (sayılarıyla) ve ilçe listesi | — |
| `GET /api/health` | Bot son çalışma zamanı ve toplam istatistikler | — |

### 4. GitHub Actions Otomasyonu (`.github/workflows/`)
- `schedule` (`cron`) ile günde 1 kez + `workflow_dispatch` ile manuel tetiklenebilir workflow yaz.
- Bot çalıştıktan sonra `public/data/` klasöründe değişiklik varsa otomatik `git commit` ve `git push` yap.

### 5. CORS ve Next.js Ayarları (`next.config.ts`)
- `/api/*` ve `/data/*` yolları için `Access-Control-Allow-Origin: *` başlığı ekle ki mobil ve harici istemciler sorunsuz bağlansın.
- `images.remotePatterns` içine `dosyaism.saglik.gov.tr` ve `ankaraism.saglik.gov.tr` domainlerini ekle.
