# Etap 1 & 2 — Beyza'nın Görev Rehberi (GitHub, Logo ve Tasarım)

Bu dosya **Beyza**'nın sırasıyla yapacağı kurulum ve tasarım aşamalarını tanımlar. Tüm tasarım bileşenlerini kendin kodlayacaksın; aşağıdaki adımlar tam olarak neyi nereye koyacağını gösterir.

---

## Etap 1: GitHub Ayarları ve Proje Kurulumu

1. **Collaborator Ekleme:**
   - GitHub reposunda **Settings > Collaborators > Add people** bölümünden backend arkadaşını ekle.
2. **GitHub Actions İznini Açma (Botun veri güncelleyebilmesi için zorunlu):**
   - **Settings > Actions > General > Workflow permissions** kısmında **"Read and write permissions"** seçeneğini işaretle ve kaydet.
3. **Kendi Dalında (Branch) Çalışma:**
   - Repoyu klonla ve `feat/ui-tasarim` gibi ayrı bir branch açarak tasarım dosyalarını orada geliştir.
4. **Proje Başlatma:**
   - Next.js (App Router + TypeScript + Tailwind CSS) projesi başlatıldığında temel konfigürasyon dosyaları kök dizinde yer alır.

---

## Etap 2: Logo ve Renk Teması

### 1. Logo Yerleşimi (`public/assets/`)
- Tasarladığın logoyu `public/assets/logo.png` veya `public/assets/logo.svg` olarak kaydet.
- `Navbar` bileşeni içinden `/assets/logo.png` (veya `.svg`) yolunu kullanarak göster.

### 2. Renk Paleti Kuralları (`src/app/globals.css`)
Sitede **Midnight Navy (Koyu)** ve **Light Theme (Açık)** olmak üzere iki tema bulunacak. Tema seçimi `data-theme="dark"` / `data-theme="light"` niteliğiyle ve `localStorage` üzerinden kalıcı olacak.

**Midnight Navy Renkleri:**
- **Background:** `#00082D` (Ana sayfa zemini)
- **Surface:** `#07143C` (Üst menü, filtre barı, detay modal zemini)
- **Card:** `#0D1C4D` (Tesis kartları)
- **Elevated:** `#15275A` (Inputlar, butonlar, rozetler, hover alanları)
- **Silver:** `#B4B4B4` (İkincil yazılar, alt başlıklar, adres önizlemesi)
- **Text:** `#F2F4FF` (Ana başlıklar ve birincil metinler)

**Light Theme Renkleri:**
- **Background:** `#F2F4FF` (Ana sayfa zemini)
- **Surface:** `#FFFFFF` (Üst menü, filtre barı, detay modal zemini)
- **Card:** `#FFFFFF` (Tesis kartları)
- **Elevated:** `#E7EBF7` (Inputlar, butonlar, rozetler)
- **Secondary text:** `#475569` (İkincil yazılar, alt başlıklar)
- **Text:** `#00082D` (Ana başlıklar ve birincil metinler)

---

## Etap 2.1: Beyza'nın Kodlayacağı Bileşenler (`src/components/` ve `src/app/`)

| Dosya Yolu | Sorumluluğu |
| :--- | :--- |
| `src/app/layout.tsx` | HTML dili (`tr`), meta başlık/açıklama ve `ThemeProvider` sarmalayıcısı |
| `src/app/globals.css` | Yukarıdaki iki temanın CSS değişkenleri ve genel stiller |
| `src/components/ThemeProvider.tsx` | Dark (`Midnight Navy`) ↔ Light geçiş state'i ve `localStorage` kaydı |
| `src/components/Navbar.tsx` | Logo (`public/assets/`), başlık, toplam tesis sayısı, tema değiştirme butonu |
| `src/components/FacilityDirectory.tsx` | Arama kutusu, ilçe seçici, kategori filtre butonları, "Konumlu/Görselli" filtreleri, kart ızgarası |
| `src/components/FacilityCard.tsx` | Tesis fotoğrafı (yoksa placeholder ikon), kategori rozeti, yatak kapasitesi, ad, ilçe, adres, telefon, konum durumu |
| `src/components/FacilityModal.tsx` | Tıklanan tesisin tüm görselleri, tüm telefonları, adresi, web sitesi, özellikli hizmetler, alt hastaneler, gömülü harita (`iframe`) ve Google Haritalar yönlendirme linki |
| `src/app/page.tsx` | Ana sayfa; `src/lib/` üzerinden verileri okuyup `FacilityDirectory` bileşenine aktarır |

> **Önemli:** Backend ile çakışmamak için veriyi okurken `src/types/` içindeki ortak veri şemasını referans al.
