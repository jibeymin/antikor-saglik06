# En Detaylı Dosya Oluşturma Haritası (Nereye, Hangi Sırayla, Kim Oluşturacak?)

Bu rehber, hem **senin** hem de **Beyza'nın** her bir dosyayı tam olarak **hangi klasörün içine**, **hangi isimle** ve **hangi sırayla** oluşturacağını gösterir.

> **Önemli Bilgi (`.gitkeep` Hakkında):**
> GitHub boş klasörleri göstermediği için şu an her klasörün içinde boş `.gitkeep` dosyaları var. İlgili klasöre kendi kod dosyanı oluşturduğunda `.gitkeep` dosyasını **silebilirsin** (kalmasının da bir zararı yoktur, ama silmek daha temiz görünür).

---

## 1. Tam Proje Ağacı (Hedef Görünüm)

Tüm dosyalar oluşturulduğunda proje klasörünüz (`antikor-saglik06/`) tam olarak şöyle görünecektir:

```text
antikor-saglik06/                              <-- PROJE KÖK DİZİNİ
│
├── .github/
│   └── workflows/
│       └── scrape-and-deploy.yml              [SEN] GitHub Actions günlük bot dosyası
│
├── docs/                                      (Mevcut rehberlerin durduğu klasör)
│   ├── BEYZA_KODLAMA_REHBERI.md
│   ├── BENIM_BACKEND_KODLAMA_REHBERI.md
│   └── DOSYA_OLUSTURMA_HARITASI.md
│
├── public/
│   ├── assets/
│   │   └── logo.svg  (veya logo.png)          [BEYZA] Kendi logosunu buraya koyacak
│   └── data/                                  (BU KLASÖRE ELLE DOSYA KOYMA!)
│       ├── tesisler.json                      [BOT ÜRETİR] npm run scrape çalıştırınca oluşur
│       ├── kategoriler.json                   [BOT ÜRETİR] npm run scrape çalıştırınca oluşur
│       └── meta.json                          [BOT ÜRETİR] npm run scrape çalıştırınca oluşur
│
├── scripts/
│   └── scrape-ankara-ism.mjs                  [SEN] Ankara İSM veri çekme botu
│
├── src/
│   ├── types/
│   │   └── facility.ts                        [SEN] Ortak TypeScript veri tipleri
│   │
│   ├── lib/
│   │   └── facilities.ts                      [SEN] JSON okuma, TR arama, mesafe hesaplama
│   │
│   ├── components/
│   │   ├── ThemeProvider.tsx                  [BEYZA] Midnight Navy <-> Light tema kontrolü
│   │   ├── Navbar.tsx                         [BEYZA] Logo, başlık ve tema değiştirme butonu
│   │   ├── FacilityCard.tsx                   [BEYZA] Ana ekrandaki tekil tesis kartı
│   │   ├── FacilityModal.tsx                  [BEYZA] Karta tıklayınca açılan detay penceresi
│   │   └── FacilityDirectory.tsx              [BEYZA] Arama kutusu, filtreler ve kart listesi
│   │
│   └── app/
│       ├── globals.css                        [BEYZA] Midnight Navy & Light Theme renk kodları
│       ├── layout.tsx                         [BEYZA] Ana HTML kabuğu ve ThemeProvider
│       ├── page.tsx                           [BEYZA] Ana sayfa (veriyi çekip ekrana basar)
│       │
│       └── api/
│           ├── health/
│           │   └── route.ts                   [SEN] GET /api/health
│           ├── kategoriler/
│           │   └── route.ts                   [SEN] GET /api/kategoriler
│           └── tesisler/
│               ├── route.ts                   [SEN] GET /api/tesisler (DİKKAT: [id] dışındaki klasör!)
│               └── [id]/
│                   └── route.ts               [SEN] GET /api/tesisler/219382
│
├── .gitignore                                 (Zaten mevcut)
├── package.json                               [SEN] Kök dizinde (kütüphaneler & scriptler)
├── tsconfig.json                              [SEN] Kök dizinde (TypeScript & @/* ayarı)
├── postcss.config.mjs                         [SEN] Kök dizinde (Tailwind v4 ayarı)
├── next.config.ts                             [SEN] Kök dizinde (CORS & görsel domain izinleri)
└── vercel.json                                [SEN] Kök dizinde (Vercel bölge & framework ayarı)
```

---

## 2. Adım Adım Oluşturma Sırası (Kim, Nereye, Ne Zaman?)

Çakışma ve hata almamak için dosyaları aşağıdaki sırayla oluşturun:

### Aşama A — Senin Oluşturacağın Dosyalar (Önce Sen Yap + `main`'e Pushla)

| Sıra | Tam Dosya Yolu (Kök Dizinden) | Nereden Kopyalayacaksın? | Açıklama |
| :---: | :--- | :--- | :--- |
| **1** | `package.json` | `BENIM_BACKEND_KODLAMA_REHBERI.md` → Etap 1.1 | Proje kök dizininde (`antikor-saglik06/package.json`) |
| **2** | `tsconfig.json` | `BENIM_BACKEND_KODLAMA_REHBERI.md` → Etap 1.2 | Proje kök dizininde |
| **3** | `postcss.config.mjs` | `BENIM_BACKEND_KODLAMA_REHBERI.md` → Etap 1.3 | Proje kök dizininde |
| **4** | `next.config.ts` | `BENIM_BACKEND_KODLAMA_REHBERI.md` → Etap 1.4 | Proje kök dizininde |
| **5** | `vercel.json` | `BENIM_BACKEND_KODLAMA_REHBERI.md` → Etap 1.5 | Proje kök dizininde |
| **6** | `src/types/facility.ts` | `BENIM_BACKEND_KODLAMA_REHBERI.md` → Etap 1.6 | `src` → `types` klasörü içine |
| **7** | `scripts/scrape-ankara-ism.mjs` | `BENIM_BACKEND_KODLAMA_REHBERI.md` → Etap 2.1 | `scripts` klasörü içine |
| **8** | `.github/workflows/scrape-and-deploy.yml` | `BENIM_BACKEND_KODLAMA_REHBERI.md` → Etap 2.2 | `.github` → `workflows` klasörü içine |
| **9** | `src/lib/facilities.ts` | `BENIM_BACKEND_KODLAMA_REHBERI.md` → Etap 3.1 | `src` → `lib` klasörü içine |
| **10** | `src/app/api/tesisler/route.ts` | `BENIM_BACKEND_KODLAMA_REHBERI.md` → Etap 3.2 | **Dikkat:** `src/app/api/tesisler/` içine (`[id]` içine değil!) |
| **11** | `src/app/api/tesisler/[id]/route.ts` | `BENIM_BACKEND_KODLAMA_REHBERI.md` → Etap 3.3 | `src/app/api/tesisler/[id]/` içine |
| **12** | `src/app/api/kategoriler/route.ts` | `BENIM_BACKEND_KODLAMA_REHBERI.md` → Etap 3.4 | `src/app/api/kategoriler/` içine |
| **13** | `src/app/api/health/route.ts` | `BENIM_BACKEND_KODLAMA_REHBERI.md` → Etap 3.5 | `src/app/api/health/` içine |

> **Senin Test Komutların (1-13 bittikten sonra):**
> ```bash
> npm install
> npm run scrape
> ```
> Bu komut `public/data/` içine `tesisler.json`, `kategoriler.json` ve `meta.json` dosyalarını **otomatik oluşturur**. Ardından `git add .`, `git commit`, `git push origin main` yaparsın.

---

### Aşama B — Beyza'nın Oluşturacağı Dosyalar (`git pull origin main` Sonrası)

Beyza önce `git pull origin main` yapıp `npm install` çalıştırır, sonra kendi dosyalarını oluşturur:

| Sıra | Tam Dosya Yolu (Kök Dizinden) | Nereden Kopyalayacaksın? | Açıklama |
| :---: | :--- | :--- | :--- |
| **14** | `public/assets/logo.svg` *(veya `logo.png`)* | `BEYZA_KODLAMA_REHBERI.md` → Adım 1 | `public` → `assets` klasörünün içine |
| **15** | `src/app/globals.css` | `BEYZA_KODLAMA_REHBERI.md` → Adım 2 | `src` → `app` klasörünün içine |
| **16** | `src/components/ThemeProvider.tsx` | `BEYZA_KODLAMA_REHBERI.md` → Adım 3 | `src` → `components` klasörünün içine |
| **17** | `src/app/layout.tsx` | `BEYZA_KODLAMA_REHBERI.md` → Adım 4 | `src` → `app` klasörünün içine |
| **18** | `src/components/Navbar.tsx` | `BEYZA_KODLAMA_REHBERI.md` → Adım 5 | `src` → `components` klasörünün içine |
| **19** | `src/components/FacilityCard.tsx` | `BEYZA_KODLAMA_REHBERI.md` → Adım 6 | `src` → `components` klasörünün içine |
| **20** | `src/components/FacilityModal.tsx` | `BEYZA_KODLAMA_REHBERI.md` → Adım 7 | `src` → `components` klasörünün içine |
| **21** | `src/components/FacilityDirectory.tsx` | `BEYZA_KODLAMA_REHBERI.md` → Adım 8 | `src` → `components` klasörünün içine |
| **22** | `src/app/page.tsx` | `BEYZA_KODLAMA_REHBERI.md` → Adım 9 | `src` → `app` klasörünün içine |

> **Beyza'nın Test Komutu:**
> ```bash
> npm run dev
> ```
> Tarayıcıda `http://localhost:3000` adresinde tasarımı ve logoyu canlı görür.

---

## 3. Kritik Dikkat Edilecek Noktalar (Hata Önleme)

1. **`src/app/api/tesisler/` vs `src/app/api/tesisler/[id]/` Farkı:**
   - Tüm listeyi dönen `route.ts` dosyası `tesisler/` içinde olmalı.
   - Tek bir tesisi dönen `route.ts` dosyası `tesisler/[id]/` içinde olmalı.
   - Windows PowerShell'de `[id]` klasörünü terminalden açmaya çalışırsan PowerShell `[` ve `]` karakterlerini joker (wildcard) sanıp hata verebilir. Dosyaları **VS Code dosya ağacından sağ tık → New File** ile oluşturmak en güvenli yoldur.
2. **Büyük/Küçük Harf Duyarlılığı (Linux / Vercel):**
   - Vercel Linux sunucusunda çalışır; büyük/küçük harf duyarlıdır!
   - Dosya isimlerini birebir aynı yazın: `ThemeProvider.tsx`, `Navbar.tsx`, `FacilityCard.tsx`, `FacilityModal.tsx`, `FacilityDirectory.tsx`, `facility.ts`, `facilities.ts`, `route.ts`, `page.tsx`, `layout.tsx`, `globals.css`.
3. **`public/assets/logo.png` Kullanılacaksa:**
   - Beyza logosunu `public/assets/logo.png` olarak koyarsa `Navbar.tsx` içinde `src="/assets/logo.svg"` satırını `src="/assets/logo.png"` yapmayı unutmamalı (Next.js'te `public/` klasörü URL'de yazılmaz, doğrudan `/assets/...` olarak çağrılır).

---

## 4. Android Studio Mobil Uygulama Dosyaları Nereye Oluşturulur?

Etap 4'teki Kotlin dosyaları (`TesisModels.kt`, `SaglikApiService.kt`, `RetrofitClient.kt`, `Color.kt`) **bu Next.js/Vercel reposunun içinde çalışmaz**; bunlar Android Studio'da açtığınız **kendi Android mobil uygulama projenizin** içine yazılır:

```text
<Android_Mobil_Projen>/
├── app/
│   ├── build.gradle.kts                       <-- Retrofit, Gson, OkHttp, Coil bağımlılıkları
│   └── src/main/
│       ├── AndroidManifest.xml                <-- INTERNET ve LOCATION izinleri
│       └── java/com/antikor/saglik06/
│           ├── data/
│           │   ├── model/
│           │   │   └── TesisModels.kt         <-- Etap 4.3
│           │   └── remote/
│           │       ├── SaglikApiService.kt    <-- Etap 4.4
│           │       └── RetrofitClient.kt      <-- Etap 4.5 (Vercel URL buraya yazılır)
│           └── ui/theme/
│               └── Color.kt                   <-- Etap 4.6
```

*(İsterseniz bu dosyaların yedeğini/kopyasını `antikor-saglik06/mobile/` klasörünün içinde de tutabilirsiniz; Vercel deploy'unu etkilemez.)*
