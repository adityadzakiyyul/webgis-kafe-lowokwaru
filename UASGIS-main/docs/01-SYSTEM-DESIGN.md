# Rancangan Sistem WebGIS Analisis Kesesuaian Lokasi Kafe/Kuliner
## Kecamatan Lowokwaru, Kota Malang

---

## 1. Gambaran Umum Sistem

Sistem ini dirancang untuk menganalisis kesesuaian lokasi usaha kafe/kuliner bagi mahasiswa di Kecamatan Lowokwaru menggunakan metode Weighted Product (WP) berbasis Sistem Informasi Geografis (GIS).

### Komponen Utama:
- **Database**: PostgreSQL + PostGIS untuk penyimpanan data geografis dan non-geografis
- **Backend**: Next.js Route Handlers (API Routes)
- **Frontend**: Next.js dengan App Router, TypeScript, Tailwind CSS, shadcn/ui
- **Map Engine**: React Leaflet
- **Visualization**: Recharts

### Fitur Utama:
1. Manajemen data geografis 12 kelurahan
2. Pencatatan survei lapangan dengan GPS dan foto
3. Perhitungan bobot kriteria (AHP, Entropy, Personal)
4. Analisis Weighted Product berbasis raster
5. Analisis spasial (Moran's I, LISA, PCA)
6. Klasifikasi tutupan lahan dengan GLCM
7. Validasi hasil dengan penilaian ahli
8. WebGIS interaktif
9. Feedback masyarakat

---

## 2. Rekomendasi Teknologi dan Arsitektur

### A. Database: PostgreSQL + PostGIS

**Alasan memilih:**
- PostGIS adalah standar industri untuk data spasial
- Dukungan penuh untuk operasi geometri kompleks
- Performa tinggi dengan spatial indexing (GiST)
- Kompatibilitas baik dengan ekosistem JavaScript/Node.js

**Konfigurasi:**
- PostgreSQL 15+
- PostGIS 3.3+
- SRID: 32749 (WGS 84 / UTM Zone 49S)

### B. Backend: Next.js Route Handlers (Rekomendasi)

**Perbandingan Pendekatan:**

| Aspek | Next.js Route Handlers | Express.js Terpisah |
|-------|------------------------|---------------------|
| Kompleksitas | Lebih sederhana, satu codebase | Dua codebase terpisah |
| Deployment | Deploy sekali | Deploy dua service |
| Development | Hot reload terintegrasi | Perlu run dua server |
| API Routes | Built-in di `/app/api` | Perlu routing manual |
| TypeScript | Type-safety penuh | Perlu setup tambahan |
| Performance | Edge-ready, dapat di-cache | Perlu setup caching |

**Rekomendasi: Next.js Route Handlers**

Alasan:
- Proyek ini tidak memerlukan backend yang sangat kompleks
- Lebih mudah untuk mahasiswa pemula
- Deployment lebih sederhana (satu aplikasi)
- Type-safety dari frontend hingga database
- Cocok untuk MVP dan pengembangan bertahap

**Kapan perlu Express terpisah:**
- Jika ada multiple frontend (mobile app, dashboard admin terpisah)
- Jika perlu background jobs berat
- Jika perlu WebSocket real-time kompleks

### C. Frontend Stack

```
Next.js 14+ (App Router)
├── TypeScript (type safety)
├── Tailwind CSS (styling)
├── shadcn/ui (UI components)
├── React Leaflet (maps)
└── Recharts (charts)
```

**Library tambahan:**
- `pg` atau `postgres` - PostgreSQL client
- `geojson` - GeoJSON TypeScript types
- `proj4` - Transformasi koordinat
- `turf` - Analisis geometri client-side (optional)

---

## 3. Daftar Entitas dan Fungsi Tabel

### A. Data Geografis

| Tabel | Fungsi |
|-------|--------|
| `kecamatan` | Menyimpan data Kecamatan Lowokwaru |
| `kelurahan` | Menyimpan 12 kelurahan di Kecamatan Lowokwaru |
| `jalan` | Menyimpan jaringan jalan (LineString) |
| `point_of_interest` | Menyimpan POI seperti kampus, warung, ATM, dll |
| `tutupan_lahan` | Menyimpan klasifikasi tutupan lahan (Polygon) |
| `kepadatan_penduduk` | Menyimpan data kepadatan per kelurahan |

### B. Data Survei Lapangan

| Tabel | Fungsi |
|-------|--------|
| `surveyor` | Menyimpan data surveyor (NIM, nama) |
| `titik_survei` | Menyimpan koordinat GPS hasil survei lapangan |
| `foto_survei` | Menyimpan dokumentasi foto setiap titik survei |
| `penilaian_survei` | Menyimpan nilai kriteria per titik survei |

### C. Kriteria dan Pembobotan

| Tabel | Fungsi |
|-------|--------|
| `kriteria` | Menyimpan daftar kriteria penilaian |
| `narasumber` | Menyimpan data ahli/narasumber untuk AHP |
| `perbandingan_ahp` | Menyimpan matriks perbandingan berpasangan |
| `bobot_kriteria` | Menyimpan hasil perhitungan bobot (AHP, Entropy, Personal) |

### D. Analisis Weighted Product

| Tabel | Fungsi |
|-------|--------|
| `raster_metadata` | Metadata raster (resolusi, extent, path file) |
| `sel_raster` | Sel grid untuk analisis (optional, bisa pakai file) |
| `skor_kriteria_raster` | Nilai kriteria per sel/grid |
| `hasil_weighted_product` | Hasil perhitungan WP (vektor S, V, kelas) |
| `pengujian_sensitivitas` | Hasil uji sensitivitas bobot |

### E. Analisis Spasial

| Tabel | Fungsi |
|-------|--------|
| `analisis_morans_i` | Hasil Global Moran's I |
| `analisis_lisa` | Hasil LISA per kelurahan |
| `analisis_pca` | Hasil PCA dan nilai PC1 |
| `klasifikasi_tutupan_lahan` | Hasil klasifikasi dan confusion matrix |

### F. Validasi dan Feedback

| Tabel | Fungsi |
|-------|--------|
| `validasi_lokasi` | Penilaian ahli terhadap lokasi rekomendasi |
| `masukan_warga` | Feedback dari masyarakat melalui WebGIS |

---

## 4. Prinsip Desain Database

### Normalisasi
- Minimal 3NF untuk menghindari redundansi
- Pisahkan data mentah, proses, dan hasil
- Gunakan lookup tables untuk data kategorikal

### Primary Key
- Gunakan `BIGSERIAL` untuk ID utama (konsisten, mudah dipahami)
- UUID hanya jika diperlukan distributed system

### Spatial Data
- Kolom geometri menggunakan `GEOMETRY(TYPE, 32749)`
- Selalu buat spatial index dengan `CREATE INDEX ... USING GIST`
- Simpan koordinat asli GPS (lat/lon EPSG:4326) di kolom terpisah untuk reference

### Raster Data
- **Rekomendasi**: Simpan raster sebagai file GeoTIFF eksternal
- Database hanya menyimpan metadata dan path file
- Alasan: Performa lebih baik, ukuran database lebih kecil
- Alternatif: PostGIS Raster jika perlu query SQL langsung ke pixel

### Timestamps
- Setiap tabel memiliki `created_at` dan `updated_at`
- Gunakan `TIMESTAMPTZ` untuk timezone-aware

---

## 5. Alur Data Sistem

```
User Input → Next.js Frontend → API Routes → PostgreSQL + PostGIS
                                    ↓
                              Proses Analisis
                              (AHP, WP, Spatial)
                                    ↓
                              Hasil tersimpan di DB
                                    ↓
                              API mengembalikan GeoJSON
                                    ↓
                              Leaflet render di peta
```

### Contoh Alur Survei:
1. Surveyor input titik survei via form atau upload GPS
2. Frontend kirim ke `POST /api/survei/titik`
3. API validasi dan simpan ke `titik_survei` + `foto_survei`
4. Frontend update peta dengan titik baru

### Contoh Alur Analisis WP:
1. Admin pilih bobot yang akan digunakan (AHP/Entropy/Personal)
2. Frontend request `POST /api/analisis/weighted-product`
3. API ambil data kriteria dari database
4. API hitung WP untuk setiap sel raster
5. API simpan hasil ke `hasil_weighted_product`
6. API return GeoJSON hasil klasifikasi
7. Frontend render sebagai layer peta dengan legenda

---

## 6. Keamanan dan Validasi

### API Level
- Validasi input sebelum query ke database
- Sanitasi parameter untuk mencegah SQL injection
- Rate limiting untuk endpoint publik (masukan warga)

### Database Level
- Constraint untuk foreign key
- CHECK constraint untuk nilai valid (misal: CR <= 0.1)
- NOT NULL untuk field wajib

### Spatial Data
- Validasi geometri valid dengan `ST_IsValid()`
- Transform SRID konsisten
- Bounding box validation untuk mencegah data di luar area studi

---

## 7. Skalabilitas dan Performa

### Database
- Index pada kolom yang sering di-query (kelurahan_id, surveyor_id)
- Spatial index GiST untuk semua kolom geometri
- Partisi tabel jika data survei > 10,000 records (future)

### API
- Cache hasil analisis yang jarang berubah
- Pagination untuk list endpoint
- Simplify geometry untuk zoom level rendah

### Frontend
- Lazy loading untuk peta dengan banyak layer
- Cluster markers jika titik survei > 100
- Load GeoJSON on-demand per layer

---

Lanjut ke dokumen ERD dan SQL DDL...
