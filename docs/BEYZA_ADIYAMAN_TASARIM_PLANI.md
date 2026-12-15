# Beyza İçin Adıyaman (02) Tasarım ve Frontend Entegrasyon Planı

Bu doküman, projeye **Adıyaman İl Sağlık Müdürlüğü** (`https://adiyamanism.saglik.gov.tr/TR-55740/saglik-tesislerimiz.html`) tesislerinin eklenmesiyle birlikte **Beyza'nın** web arayüzünde (Tasarım & Frontend) yapacağı güncellemeler için hazırlanmıştır.

> **Önemli Güvence:** Backend tarafında Ankara verileri (`public/data/*.json` ve parametresiz `/api/*` uçları) **hiç bozulmadan** korunmuştur. Mevcut uygulama ve mobil istemci Ankara verisini çekmeye kesintisiz devam eder. Adıyaman verileri `?il=adiyaman` parametresi ve `/data/adiyaman/*.json` üzerinden sunulur.

---

## 1. Backend'den Hazır Gelen Yeni API Uçları ve Sözleşme

Beyza'nın arayüzde kullanacağı tüm API uçları hazırdır:

| Endpoint | Ne Döner? | Not |
| :--- | :--- | :--- |
| `GET /api/iller` | Desteklenen illerin listesi (`ankara`, `adiyaman`), plaka kodları (`06`, `02`), toplam tesis/kategori sayıları ve ilçeleri | İl seçici butonları ve rozet sayıları için |
| `GET /api/health?il=adiyaman` | Adıyaman'ın `meta.json` istatistikleri (`totalFacilities`, `totalCategories`, `withLocationCount`, `districts`, `scrapedAt`) | `?il=` verilmezse Ankara döner |
| `GET /api/kategoriler?il=adiyaman` | Adıyaman kategorileri (`Hastaneler`, `Aile Sağlığı Merkezleri`, vb.) ve Adıyaman'ın 9 ilçesi | `?il=` verilmezse Ankara döner |
| `GET /api/tesisler?il=adiyaman&q=...&ilce=...&kategori=...` | Adıyaman tesis listesi (sayfalı + koordinat varsa mesafe sıralamalı) | `?il=tumu` verilirse Ankara + Adıyaman birlikte döner |
| `GET /api/tesisler/[id]` | Tekil tesis detayı (Adıyaman ID'leri `02-...` ile başlar) | Ankara ve Adıyaman içinde otomatik bulur |

### Adıyaman Verisindeki Önemli Farklar (Tasarım İçin Notlar)
1. **Görsel Alanı (`images` / `thumbnailUrl`):** Adıyaman İSM kaynak sitesinde tesis fotoğrafı bulunmadığı için `withImagesCount` şu an `0` döner. `FacilityCard` ve `FacilityModal` içindeki görsel yok placeholder tasarımı Adıyaman kartlarında sık görünecektir; bu placeholder'ın sade ve şık görünmesi önemlidir.
2. **Aile Sağlığı Merkezleri (ASM):** Adıyaman'da 92 adet ASM vardır ve her ASM'nin bağlı **Aile Hekimleri** `specializedServices` dizisinde `"Aile Hekimi: DR. ADI SOYADI"` formatında gelir. Kart veya modalda bu alanlar otomatik listelenir; istenirse ASM kategorisi için bölüm başlığı `"Bağlı Aile Hekimleri"` olarak özelleştirilebilir.
3. **İlçe Bilgisi:** Adıyaman'ın 9 ilçesi (`Merkez`, `Besni`, `Çelikhan`, `Gerger`, `Gölbaşı`, `Kahta`, `Samsat`, `Sincik`, `Tut`) `districts` içinde gelir. Dikkat: **Gölbaşı** hem Ankara'da hem Adıyaman'da vardır; kartlarda sabit `, Ankara` yazısı yerine dinamik `facility.province` kullanılmalıdır.

---

## 2. Tasarım Hedefi ve Tema Uyumu

Mevcut **Midnight Navy (Dark)** ve **Light Theme** paletine birebir sadık kalınmalıdır:

- **Dark Mode:** Zemin `#00082D`, Surface `#07143C`, Card `#0D1C4D`, Elevated `#15275A`, Accent `#38BDF8`, Text `#F2F4FF`
- **Light Mode:** Zemin `#F2F4FF`, Surface/Card `#FFFFFF`, Elevated `#E7EBF7`, Secondary `#475569`, Text `#00082D`

### Önerilen İl Seçici (Province Switcher) Tasarımı
Hero bölümünün üstünde veya `Navbar` içinde segmentli bir **İl Seçici Pill / Tab** grubu önerilir:
- `[ 06 Ankara ]` (Varsayılan aktif)
- `[ 02 Adıyaman ]`
- *(İsteğe bağlı)* `[ Tümü ]`

Görsel stil önerisi:
- Kapsayıcı: `background: var(--surface); border: 1px solid var(--border); border-radius: 999px; padding: 4px;`
- Pasif sekme: `color: var(--text-secondary);`
- Aktif sekme: Midnight Navy'de `background: var(--accent-soft); color: var(--accent); border: 1px solid var(--accent);`, Light Theme'de `#0D1C4D` zemin + `#FFFFFF` yazı.
- Yanında küçük plaka rozeti (`06`, `02`) ve `/api/iller` endpoint'inden gelen canlı tesis sayısı (`171`, `122` vb.) gösterilebilir.

---

## 3. Adım Adım Yapılacak Frontend Değişiklikleri

### Adım 1: İl Durumu ve URL Senkronizasyonu (`src/app/page.tsx` veya yeni `ProvinceContext` / Client Wrapper)
**Dosyalar:** `src/app/page.tsx` (veya yeni `src/components/ProvinceShell.tsx`)
- Aktif il state'i (`"ankara" | "adiyaman"`) tutulur (varsayılan `"ankara"`).
- URL query string ile senkronize edilebilir: örneğin `/?il=adiyaman` açıldığında doğrudan Adıyaman sekmesi seçili gelir; parametre yoksa Ankara açılır.
- Hero alanındaki şu metinler seçili ile göre dinamikleştirilir:
  - **Ankara seçiliyken:**
    - Başlık: `Ankara Sağlık Tesisleri`
    - Açıklama: `Ankara genelindeki sağlık tesislerini keşfedin...`
    - Kaynak linki: `https://ankaraism.saglik.gov.tr/TR-80707/saglik-tesislerimiz.html` (`Kaynak: Ankara İl Sağlık Müdürlüğü`)
  - **Adıyaman seçiliyken:**
    - Başlık: `Adıyaman Sağlık Tesisleri`
    - Açıklama: `Adıyaman genelindeki sağlık tesislerini keşfedin...`
    - Kaynak linki: `https://adiyamanism.saglik.gov.tr/TR-55740/saglik-tesislerimiz.html` (`Kaynak: Adıyaman İl Sağlık Müdürlüğü`)

### Adım 2: Üst Menü (`src/components/Navbar.tsx`)
- Sağ taraftaki sabit `Ankara, Türkiye` konum rozetini seçili ile göre dinamik hale getir (`Ankara, Türkiye` / `Adıyaman, Türkiye`).
- İstenirse `Navbar` içinde veya Hero hemen altında il seçici pill/dropdown konumlandırılır (mobilde yatay kaydırmasız sığacak şekilde).

### Adım 3: İstatistik İstemcisi ve Genel Bakış (`src/lib/healthClient.ts` & `src/components/StatsOverview.tsx`)
- `src/lib/healthClient.ts` içindeki `getHealthMeta(province = "ankara")` fonksiyonuna opsiyonel `province` parametresi ekle:
  - `/api/health?il=${province}` isteği atsın.
  - `pendingRequest` önbelleğini il bazlı tut (`Map<string, Promise<ScrapeMeta>>`) ki hızlı il geçişlerinde Ankara ve Adıyaman birbirinin isteğini ezmesin.
- `StatsOverview.tsx`:
  - `province` prop'u alsın (`"ankara" | "adiyaman"`).
  - Alt başlığı `"Ankara sağlık tesisleri veri özeti"` yerine `${provinceLabel} sağlık tesisleri veri özeti` yapsın.
  - `useEffect` bağımlılığına `province` eklesin.

### Adım 4: Tesis Rehberi (`src/components/FacilityDirectory.tsx`)
- `FacilityDirectory` bileşeni `province` prop'u alsın (`"ankara" | "adiyaman"`).
- İl değiştiğinde:
  1. `setQuery("")`, `setDistrict("")`, `setCategory("")`, `setPage(1)` ile eski ilin filtrelerini sıfırla.
  2. `/api/kategoriler?il=${province}` çağrısıyla yeni ilin kategori ve ilçe listesini çek.
  3. `/api/tesisler?il=${province}&...` çağrısıyla yeni ilin tesislerini çek.
- Arama kutusu placeholder'ını il bazlı yapabilirsin (örn. `"Adıyaman içinde tesis, ilçe veya doktor ara..."`).

### Adım 5: Sabit "Ankara" Metinlerini Temizleme (`FacilityCard.tsx` & `FacilityModal.tsx`)
Şu an kart ve modalda iki yerde sabit `"Ankara"` metni bulunuyor; bunları dinamik yapmak gerekiyor:
1. `src/components/FacilityCard.tsx` (satır 161-165):
   - Mevcut: `` `${facility.district}, Ankara` ``
   - Yeni: `` `${facility.district}, ${facility.province || "Ankara"}` ``
2. `src/components/FacilityModal.tsx`:
   - Satır 175: `` ` · ${facility.district}, Ankara` `` → `` ` · ${facility.district}, ${facility.province || "Ankara"}` ``
   - Satır 498: `Kaynak: Ankara İl Sağlık Müdürlüğü` → `` `Kaynak: ${facility.province || "Ankara"} İl Sağlık Müdürlüğü` ``
   - Satır 365 (`Özellikli Hizmetler` başlığı): Eğer `facility.specializedServices.some((s) => s.startsWith("Aile Hekimi:"))` ise başlığı `"Aile Hekimleri"` olarak göstermek ASM kartlarında çok daha anlaşılır olacaktır.
   - *(Opsiyonel)* `facility.rawNotes` alanı varsa (ör. Adıyaman hastanelerinde `KEP Adresi: ...` bilgisi geliyor), Genel Bilgiler gridinde gösterilebilir.

### Adım 6: Stil Güncellemeleri (`src/app/globals.css`)
- İl seçici (`.province-switcher`, `.province-pill`, `.province-pill.active`, `.province-badge`) sınıflarını mevcut CSS değişkenlerini (`--surface`, `--card`, `--elevated`, `--border`, `--accent`, `--accent-soft`, `--text`, `--text-secondary`) kullanarak ekle.
- Mobil kırılım noktalarında (`<= 640px`) il seçicinin tam genişlikte yan yana eşit (`grid-template-columns: 1fr 1fr`) veya esnek görünmesini sağla.

---

## 4. Beyza İçin Doğrulama Kontrol Listesi

Tasarımlar tamamlandığında şu senaryoları test edebilirsin:
1. Ana sayfa `/` açıldığında varsayılan olarak **Ankara** seçili gelir, **171** tesis ve **25** ilçe sorunsuz listelenir.
2. **Adıyaman (02)** seçildiğinde:
   - İstatistik kartları Adıyaman verilerine güncellenir (`10` kategori, `9` ilçe).
   - İlçe seçicide sadece Adıyaman'ın 9 ilçesi (`Besni`, `Çelikhan`, `Gerger`, `Gölbaşı`, `Kahta`, `Merkez`, `Samsat`, `Sincik`, `Tut`) görünür.
   - Kartlarda ilçe adı `Gölbaşı, Adıyaman` olarak görünür (Ankara ile karışmaz).
   - `Aile Sağlığı Merkezleri` kategorisinde doktor adına göre arama (ör. arama kutusuna doktor adı yazma) çalışır.
   - Modal alt bilgisinde `Kaynak: Adıyaman İl Sağlık Müdürlüğü` yazar.
3. Dark (`Midnight Navy`) ve Light mod geçişlerinde il seçici butonları kontrast kurallarına uygundur.
4. `npm run build` hatasız tamamlanır.
