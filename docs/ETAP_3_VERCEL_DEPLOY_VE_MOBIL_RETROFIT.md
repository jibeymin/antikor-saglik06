# Etap 5 & 6 — Vercel Deploy ve Mobil Uygulama (Retrofit / JSON) Rehberi

---

## Etap 5: Vercel Yayına Alma (Ortak)

1. Beyza'nın oluşturduğu `https://github.com/jibeymin/antikor-saglik06` reposunu Vercel hesabına bağla (**Add New > Project > Import**).
2. Framework olarak **Next.js** seçili olacak; ekstra veritabanı gerekmeden `public/data/*.json` ve `/api/*` rotaları doğrudan çalışır.
3. Deploy sonrası canlıda şu 4 ucu test et:
   - `/` (Beyza'nın Web Arayüzü)
   - `/api/health` (Bot istatistikleri)
   - `/api/kategoriler` (Kategoriler ve ilçeler)
   - `/api/tesisler?limit=10` (Tesis JSON çıktısı)
   - `/data/tesisler.json` (Statik CDN JSON dosyası)

---

## Etap 6: Mobil Uygulama Entegrasyon Planı (`mobile/`)

Mobil uygulamada veriyi **iki yöntemden biriyle** tüketebilirsiniz:

### Yöntem A: Retrofit ile Dinamik REST API (Önerilen)
Backend'in sunduğu Vercel API uçlarına bağlanır. Arama, ilçe/kategori filtreleme ve kullanıcının konumuna göre (`lat`, `lng`) en yakın sağlık tesislerini sunucu tarafında sıralama avantajı sağlar.

**Retrofit için oluşturulacak sınıflar:**
1. **DTO / Model Sınıfları:**
   - `FacilityApiResponse` (`meta`, `data`)
   - `SingleFacilityResponse` (`data`)
   - `HealthFacilityDto` (`id`, `name`, `category`, `district`, `address`, `phones`, `primaryPhone`, `website`, `bedCapacity`, `specializedServices`, `subHospitals`, `images`, `thumbnailUrl`, `location`, `distanceKm`)
   - `FacilityLocationDto` (`lat`, `lng`, `source`, `mapEmbedUrl`, `googleMapsUrl`)
   - `CategoriesResponse` (`categories`, `districts`, `scrapedAt`)
2. **API Servis Arayüzü (`SaglikApiService`):**
   - `@GET("api/tesisler")` — Query parametreleri: `q`, `kategori`, `ilce`, `hasLocation`, `lat`, `lng`, `sayfa`, `limit`
   - `@GET("api/tesisler/{id}")` — Path parametresi: `id`
   - `@GET("api/kategoriler")`
3. **Retrofit İstemcisi (`RetrofitClient`):**
   - `BASE_URL` olarak Vercel'den alınan canlı domain (`https://<proje>.vercel.app/`) verilir.

### Yöntem B: Doğrudan Statik JSON (Çevrimdışı / Tek Seferde İndirme)
- `@GET("data/tesisler.json")` ile tüm tesis listesi tek istekte çekilip cihazda yerel veritabanına (Room / SQLite / SharedPreferences) önbelleklenebilir.
- İnternet olmadığında bile tesis adresleri, telefonları ve koordinatları görüntülenebilir.

### Mobil Tema Renk Eşleştirmesi
Web sitesiyle mobil uygulama arasında görsel bütünlük için:
- **Dark (Midnight Navy):** `#00082D` (Zemin), `#07143C` (Surface), `#0D1C4D` (Card), `#15275A` (Elevated), `#B4B4B4` (Silver), `#F2F4FF` (Text)
- **Light:** `#F2F4FF` (Zemin), `#FFFFFF` (Surface/Card), `#E7EBF7` (Elevated), `#475569` (Secondary text), `#00082D` (Text)
