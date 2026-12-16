# Entity Relationship Diagram (ERD)

## Diagram ERD Lengkap

```mermaid
erDiagram
    %% === DATA GEOGRAFIS ===
    
    kecamatan ||--o{ kelurahan : contains
    kecamatan ||--o{ batas_administrasi : has_boundary
    kelurahan ||--o{ batas_administrasi : has_boundary
    batas_administrasi {
        bigserial id PK
        bigint kecamatan_id FK
        bigint kelurahan_id FK
        varchar tingkat
        varchar nama
        varchar kode_wilayah
        geometry geom "MULTIPOLYGON,32749"
        text sumber_data
    }
    kecamatan {
        bigserial id PK
        varchar nama
        geometry geom "MULTIPOLYGON,32749"
        float luas_km2
        timestamptz created_at
        timestamptz updated_at
    }
    
    kelurahan ||--o{ titik_survei : "located in"
    kelurahan ||--o{ point_of_interest : "located in"
    kelurahan ||--o{ tutupan_lahan : "located in"
    kelurahan ||--o{ kepadatan_penduduk : has
    kelurahan ||--o{ analisis_lisa : has
    kelurahan {
        bigserial id PK
        bigint kecamatan_id FK
        varchar nama
        varchar kode_wilayah
        geometry geom "MULTIPOLYGON,32749"
        float luas_km2
        timestamptz created_at
        timestamptz updated_at
    }
    
    jalan {
        bigserial id PK
        varchar nama_jalan
        varchar kelas_jalan
        varchar kondisi
        float panjang_m
        geometry geom "LINESTRING,32749"
        timestamptz created_at
        timestamptz updated_at
    }
    
    point_of_interest {
        bigserial id PK
        bigint kelurahan_id FK
        varchar nama
        varchar kategori "kampus,warung,atm,dll"
        text deskripsi
        varchar alamat
        geometry geom "POINT,32749"
        float latitude
        float longitude
        timestamptz created_at
        timestamptz updated_at
    }
    
    tutupan_lahan {
        bigserial id PK
        bigint kelurahan_id FK
        varchar kelas_tutupan "bangunan,vegetasi,tanah_terbuka"
        text sumber_data
        date tanggal_akuisisi
        geometry geom "MULTIPOLYGON,32749"
        float luas_m2
        timestamptz created_at
        timestamptz updated_at
    }
    
    kepadatan_penduduk {
        bigserial id PK
        bigint kelurahan_id FK
        int tahun
        int jumlah_penduduk
        float kepadatan_per_km2
        text sumber_data
        timestamptz created_at
        timestamptz updated_at
    }
    
    %% === DATA SURVEI LAPANGAN ===
    
    surveyor ||--o{ titik_survei : conducts
    surveyor {
        bigserial id PK
        varchar nim UK
        varchar nama
        varchar email
        varchar no_telepon
        varchar institusi
        timestamptz created_at
        timestamptz updated_at
    }
    
    titik_survei ||--o{ foto_survei : has
    titik_survei ||--o{ penilaian_survei : has
    titik_survei {
        bigserial id PK
        varchar kode_titik UK
        bigint surveyor_id FK
        bigint kelurahan_id FK
        geometry geom "POINT,32749"
        float latitude "WGS84"
        float longitude "WGS84"
        float elevasi_m
        date tanggal_survei
        time waktu_survei
        text catatan
        varchar status "draft,validated,rejected"
        timestamptz created_at
        timestamptz updated_at
    }
    
    foto_survei {
        bigserial id PK
        bigint titik_survei_id FK
        varchar nama_file
        varchar path_file
        text deskripsi
        int urutan
        timestamptz waktu_pengambilan
        timestamptz created_at
        timestamptz updated_at
    }
    
    kriteria ||--o{ penilaian_survei : evaluates
    penilaian_survei {
        bigserial id PK
        bigint titik_survei_id FK
        bigint kriteria_id FK
        float nilai_mentah
        float nilai_normalisasi
        text metode_pengukuran
        timestamptz created_at
        timestamptz updated_at
    }
    
    %% === KRITERIA DAN PEMBOBOTAN ===
    
    kriteria ||--o{ perbandingan_ahp : compared_in
    kriteria ||--o{ bobot_kriteria : weighted_by
    kriteria ||--o{ skor_kriteria_raster : scored_in
    kriteria {
        bigserial id PK
        varchar kode_kriteria UK "K1,K2,K3..."
        varchar nama_kriteria
        text deskripsi
        varchar jenis_kriteria "benefit,cost"
        varchar satuan
        float min_value
        float max_value
        int urutan
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }
    
    narasumber ||--o{ perbandingan_ahp : provides
    narasumber ||--o{ bobot_kriteria : calculates
    narasumber {
        bigserial id PK
        varchar nama
        varchar jabatan
        varchar institusi
        varchar keahlian
        varchar email
        varchar no_telepon
        timestamptz created_at
        timestamptz updated_at
    }
    
    perbandingan_ahp {
        bigserial id PK
        bigint narasumber_id FK
        bigint kriteria_1_id FK
        bigint kriteria_2_id FK
        float nilai_perbandingan "1-9 skala Saaty"
        timestamptz created_at
        timestamptz updated_at
    }
    
    bobot_kriteria {
        bigserial id PK
        bigint kriteria_id FK
        bigint narasumber_id FK "NULL untuk Entropy/Personal"
        varchar jenis_bobot "ahp,entropy,personal"
        varchar identifier "untuk personal: NIM surveyor"
        float bobot
        float consistency_ratio "untuk AHP"
        date tanggal_perhitungan
        text keterangan
        timestamptz created_at
        timestamptz updated_at
    }
    
    %% === ANALISIS WEIGHTED PRODUCT ===
    
    raster_metadata ||--o{ sel_raster : contains
    raster_metadata ||--o{ hasil_weighted_product : used_in
    raster_metadata {
        bigserial id PK
        varchar nama_raster
        varchar deskripsi
        varchar path_file "GeoTIFF path"
        float resolusi_m
        int jumlah_baris
        int jumlah_kolom
        geometry extent "POLYGON,32749"
        varchar srid
        timestamptz created_at
        timestamptz updated_at
    }
    
    sel_raster ||--o{ skor_kriteria_raster : has
    sel_raster ||--o{ hasil_weighted_product : analyzed_in
    sel_raster {
        bigserial id PK
        bigint raster_metadata_id FK
        int baris
        int kolom
        geometry geom "POLYGON,32749"
        float centroid_x
        float centroid_y
        timestamptz created_at
        timestamptz updated_at
    }
    
    skor_kriteria_raster {
        bigserial id PK
        bigint sel_raster_id FK
        bigint kriteria_id FK
        float nilai_mentah
        float nilai_normalisasi
        timestamptz created_at
        timestamptz updated_at
    }
    
    bobot_set ||--o{ bobot_kriteria : contains
    bobot_set ||--o{ hasil_weighted_product : used_in
    bobot_set {
        bigserial id PK
        varchar nama_set
        varchar jenis_bobot "ahp,entropy,personal"
        varchar identifier "NIM untuk personal"
        bigint narasumber_id FK
        float consistency_ratio
        date tanggal_perhitungan
    }
    hasil_weighted_product {
        bigserial id PK
        bigint sel_raster_id FK
        bigint bobot_set_id FK "reference ke set bobot tertentu"
        varchar jenis_bobot_digunakan "ahp,entropy,personal"
        varchar identifier_bobot "misal: NIM untuk personal"
        float vektor_s
        float vektor_v
        int kelas_kesesuaian "1-5"
        varchar label_kesesuaian "sangat_rendah,rendah,sedang,tinggi,sangat_tinggi"
        date tanggal_analisis
        timestamptz created_at
        timestamptz updated_at
    }
    
    hasil_weighted_product ||--o{ pengujian_sensitivitas : tested_in
    pengujian_sensitivitas {
        bigserial id PK
        bigint hasil_wp_id FK
        bigint kriteria_id FK
        float perubahan_bobot_persen
        float vektor_v_baru
        int kelas_kesesuaian_baru
        boolean is_changed "apakah kelas berubah"
        timestamptz created_at
        timestamptz updated_at
    }
    
    %% === ANALISIS SPASIAL ===
    
    analisis_morans_i {
        bigserial id PK
        varchar variabel_dianalisis "kepadatan,poi_count,dll"
        float morans_i
        float expected_i
        float variance
        float z_score
        float p_value
        text interpretasi
        date tanggal_analisis
        timestamptz created_at
        timestamptz updated_at
    }
    
    kelurahan ||--o{ analisis_lisa : analyzed
    analisis_lisa {
        bigserial id PK
        bigint kelurahan_id FK
        varchar variabel_dianalisis
        varchar cluster_type "HH,LL,HL,LH,not_significant"
        float local_morans_i
        float p_value
        boolean is_significant
        date tanggal_analisis
        timestamptz created_at
        timestamptz updated_at
    }
    
    analisis_pca {
        bigserial id PK
        bigint kelurahan_id FK
        varchar nama_komponen "PC1,PC2,PC3"
        float nilai_pc
        float variance_explained
        text variabel_input "JSON array"
        date tanggal_analisis
        timestamptz created_at
        timestamptz updated_at
    }
    
    klasifikasi_tutupan_lahan {
        bigserial id PK
        varchar nama_klasifikasi
        varchar metode "supervised_glcm"
        text kelas_tutupan "JSON array"
        varchar path_citra_input
        varchar path_hasil_klasifikasi
        float overall_accuracy
        float kappa_coefficient
        json confusion_matrix
        json producer_accuracy
        json user_accuracy
        float mcnemar_statistic
        float mcnemar_p_value
        date tanggal_klasifikasi
        text catatan
        timestamptz created_at
        timestamptz updated_at
    }
    
    %% === VALIDASI DAN FEEDBACK ===
    
    hasil_weighted_product ||--o{ validasi_lokasi : validates
    narasumber ||--o{ validasi_lokasi : validates
    validasi_lokasi {
        bigserial id PK
        bigint hasil_wp_id FK
        bigint narasumber_id FK "ahli yang melakukan validasi"
        int ranking_sistem "1-15"
        int skor_ahli "1-5"
        varchar kesesuaian_ahli "sangat_rendah-sangat_tinggi"
        boolean is_match "apakah sesuai dengan sistem"
        text komentar
        date tanggal_validasi
        timestamptz created_at
        timestamptz updated_at
    }
    
    kelurahan ||--o{ masukan_warga : receives
    masukan_warga {
        bigserial id PK
        bigint kelurahan_id FK
        varchar nama_pengirim
        varchar email
        varchar no_telepon
        text isi_masukan
        varchar kategori "saran,kritik,pertanyaan,laporan"
        geometry lokasi "POINT,32749"
        float latitude
        float longitude
        varchar status "baru,ditinjau,ditindaklanjuti,selesai"
        text respon_admin
        timestamptz waktu_kirim
        timestamptz waktu_respon
        timestamptz created_at
        timestamptz updated_at
    }
```

---

## Penjelasan Relasi dan Kardinalitas

### 1. Data Geografis

#### kecamatan ↔ kelurahan (1:N)
- Satu kecamatan (Lowokwaru) memiliki banyak kelurahan (12 kelurahan)
- Setiap kelurahan hanya berada di satu kecamatan
- Foreign key: `kelurahan.kecamatan_id → kecamatan.id`

#### kelurahan ↔ titik_survei (1:N)
- Satu kelurahan dapat memiliki banyak titik survei
- Setiap titik survei berada di satu kelurahan
- Relasi ini penting untuk filter dan agregasi per kelurahan

#### kelurahan ↔ point_of_interest (1:N)
- Satu kelurahan memiliki banyak POI (kampus, warung, ATM, dll)
- Memudahkan analisis jumlah POI per kelurahan

#### kelurahan ↔ tutupan_lahan (1:N)
- Satu kelurahan memiliki beberapa polygon tutupan lahan
- Misal: kelurahan bisa punya area bangunan, vegetasi, tanah terbuka

#### kelurahan ↔ kepadatan_penduduk (1:N)
- Satu kelurahan bisa punya data kepadatan multi-tahun
- Memungkinkan analisis tren temporal

---

### 2. Data Survei Lapangan

#### surveyor ↔ titik_survei (1:N)
- Satu surveyor dapat melakukan banyak survei
- Setiap titik survei dilakukan oleh satu surveyor
- Memudahkan tracking siapa yang survei dimana

#### titik_survei ↔ foto_survei (1:N)
- Satu titik survei dapat memiliki banyak foto dokumentasi
- Misal: foto depan, samping, kondisi jalan, kondisi lingkungan
- Kolom `urutan` untuk mengatur sequence foto

#### titik_survei ↔ penilaian_survei (1:N)
- Satu titik survei dinilai dengan banyak kriteria
- Setiap penilaian merujuk ke satu titik dan satu kriteria
- Relasi M:N yang di-breakdown menjadi tabel junction

#### kriteria ↔ penilaian_survei (1:N)
- Satu kriteria digunakan untuk menilai banyak titik survei
- Memisahkan master kriteria dengan data penilaian aktual

---

### 3. Kriteria dan Pembobotan

#### kriteria ↔ perbandingan_ahp (1:N)
- Satu kriteria dapat dibandingkan dengan kriteria lain berkali-kali
- Tabel `perbandingan_ahp` menyimpan matriks perbandingan berpasangan
- Dua foreign key: `kriteria_1_id` dan `kriteria_2_id`

**Contoh data:**
```
K1 vs K2 = 3 (K1 lebih penting 3x dari K2)
K1 vs K3 = 5 (K1 lebih penting 5x dari K3)
K2 vs K3 = 2 (K2 lebih penting 2x dari K3)
```

#### narasumber ↔ perbandingan_ahp (1:N)
- Satu narasumber memberikan banyak perbandingan
- Memungkinkan ada 3+ narasumber dengan penilaian berbeda
- Bobot akhir adalah rata-rata geometric dari semua narasumber

#### narasumber ↔ bobot_kriteria (1:N)
- Satu narasumber menghasilkan satu set bobot AHP
- Untuk Entropy dan Personal, `narasumber_id` bisa NULL
- Kolom `jenis_bobot` membedakan: 'ahp', 'entropy', 'personal'
- Kolom `identifier` menyimpan NIM untuk bobot personal

**Contoh:**
```
| kriteria_id | narasumber_id | jenis_bobot | identifier | bobot |
|-------------|---------------|-------------|------------|-------|
| 1           | 1             | ahp         | NULL       | 0.25  |
| 1           | 2             | ahp         | NULL       | 0.30  |
| 1           | NULL          | entropy     | NULL       | 0.22  |
| 1           | NULL          | personal    | 123456     | 0.28  |
```

---

### 4. Analisis Weighted Product

#### raster_metadata ↔ sel_raster (1:N)
- Satu file raster memiliki banyak sel/grid
- Metadata menyimpan info raster: resolusi, extent, path file
- **Catatan**: Untuk proyek skala kecil, bisa simpan hanya metadata tanpa break down per sel

#### sel_raster ↔ skor_kriteria_raster (1:N)
- Satu sel raster memiliki nilai untuk setiap kriteria
- Misal: sel A punya jarak ke kampus, jarak ke jalan, kepadatan POI, dll

#### sel_raster ↔ hasil_weighted_product (1:N)
- Satu sel bisa punya banyak hasil WP (dari bobot berbeda)
- Misal: hasil dengan bobot AHP, hasil dengan bobot Entropy, hasil dengan bobot personal NIM X

#### bobot_kriteria ↔ hasil_weighted_product (conceptual)
- Hasil WP merujuk ke set bobot yang digunakan
- `bobot_set_id` mereferensikan tabel `bobot_set`, sehingga hasil WP selalu dapat dilacak ke satu versi bobot.

**Catatan implementasi:** `bobot_set` sudah menjadi tabel resmi pada DDL:
```sql
CREATE TABLE bobot_set (
    id BIGSERIAL PRIMARY KEY,
    nama VARCHAR(100),
    jenis VARCHAR(50), -- 'ahp', 'entropy', 'personal'
    identifier VARCHAR(100), -- NIM untuk personal
    tanggal_dibuat DATE
);
```

#### hasil_weighted_product ↔ pengujian_sensitivitas (1:N)
- Satu hasil WP diuji sensitivitasnya terhadap perubahan bobot
- Misal: bobot kriteria K1 dinaikkan 10%, apakah kelas berubah?

---

### 5. Analisis Spasial

#### kelurahan ↔ analisis_lisa (1:N)
- Satu kelurahan bisa punya beberapa hasil LISA untuk variabel berbeda
- Misal: LISA untuk kepadatan penduduk, LISA untuk jumlah POI

#### kelurahan ↔ analisis_pca (1:N)
- Satu kelurahan punya nilai PC1, PC2, PC3
- Memungkinkan pengelompokan kelurahan berdasarkan karakteristik

#### Tabel standalone:
- `analisis_morans_i`: Global statistic, tidak per kelurahan
- `klasifikasi_tutupan_lahan`: Hasil klasifikasi citra, independen

---

### 6. Validasi dan Feedback

#### hasil_weighted_product ↔ validasi_lokasi (1:N)
- Satu lokasi hasil WP dapat divalidasi oleh beberapa ahli
- Kolom `ranking_sistem` untuk 15 lokasi terbaik sistem
- Kolom `skor_ahli` untuk penilaian independen ahli

#### narasumber ↔ validasi_lokasi (1:N)
- Satu ahli dapat memvalidasi banyak lokasi
- Reuse tabel `narasumber` untuk konsistensi

#### kelurahan ↔ masukan_warga (1:N)
- Satu kelurahan dapat menerima banyak masukan dari warga
- Kolom `lokasi` (POINT) untuk pinpoint spesifik
- Kolom `status` untuk tracking follow-up

---

## Indeks yang Harus Dibuat

### Spatial Index (GiST)
```sql
CREATE INDEX idx_kelurahan_geom ON kelurahan USING GIST(geom);
CREATE INDEX idx_jalan_geom ON jalan USING GIST(geom);
CREATE INDEX idx_poi_geom ON point_of_interest USING GIST(geom);
CREATE INDEX idx_titik_survei_geom ON titik_survei USING GIST(geom);
CREATE INDEX idx_tutupan_lahan_geom ON tutupan_lahan USING GIST(geom);
CREATE INDEX idx_sel_raster_geom ON sel_raster USING GIST(geom);
CREATE INDEX idx_masukan_warga_lokasi ON masukan_warga USING GIST(lokasi);
```

### Regular Index (B-tree)
```sql
-- Foreign keys
CREATE INDEX idx_kelurahan_kecamatan ON kelurahan(kecamatan_id);
CREATE INDEX idx_titik_survei_kelurahan ON titik_survei(kelurahan_id);
CREATE INDEX idx_titik_survei_surveyor ON titik_survei(surveyor_id);
CREATE INDEX idx_penilaian_survei_titik ON penilaian_survei(titik_survei_id);
CREATE INDEX idx_penilaian_survei_kriteria ON penilaian_survei(kriteria_id);

-- Query optimization
CREATE INDEX idx_titik_survei_tanggal ON titik_survei(tanggal_survei);
CREATE INDEX idx_bobot_kriteria_jenis ON bobot_kriteria(jenis_bobot);
CREATE INDEX idx_hasil_wp_kelas ON hasil_weighted_product(kelas_kesesuaian);
CREATE INDEX idx_masukan_warga_status ON masukan_warga(status);
```

---

## Constraint Tambahan

### Check Constraints
```sql
-- Consistency Ratio AHP harus <= 0.1
ALTER TABLE bobot_kriteria 
ADD CONSTRAINT chk_cr CHECK (consistency_ratio IS NULL OR consistency_ratio <= 0.1);

-- Nilai perbandingan AHP antara 1/9 sampai 9
ALTER TABLE perbandingan_ahp 
ADD CONSTRAINT chk_nilai_perbandingan CHECK (nilai_perbandingan >= 0.111 AND nilai_perbandingan <= 9);

-- Kelas kesesuaian 1-5
ALTER TABLE hasil_weighted_product 
ADD CONSTRAINT chk_kelas CHECK (kelas_kesesuaian BETWEEN 1 AND 5);

-- Skor ahli validasi 1-5
ALTER TABLE validasi_lokasi 
ADD CONSTRAINT chk_skor_ahli CHECK (skor_ahli BETWEEN 1 AND 5);

-- Status titik survei
ALTER TABLE titik_survei 
ADD CONSTRAINT chk_status CHECK (status IN ('draft', 'validated', 'rejected'));
```

### Unique Constraints
```sql
-- Surveyor NIM unik
ALTER TABLE surveyor ADD CONSTRAINT uk_nim UNIQUE (nim);

-- Kode titik survei unik
ALTER TABLE titik_survei ADD CONSTRAINT uk_kode_titik UNIQUE (kode_titik);

-- Kode kriteria unik
ALTER TABLE kriteria ADD CONSTRAINT uk_kode_kriteria UNIQUE (kode_kriteria);

-- Kombinasi titik_survei + kriteria unik dalam penilaian
ALTER TABLE penilaian_survei 
ADD CONSTRAINT uk_penilaian UNIQUE (titik_survei_id, kriteria_id);

-- Kombinasi sel_raster + kriteria unik dalam skor
ALTER TABLE skor_kriteria_raster 
ADD CONSTRAINT uk_skor UNIQUE (sel_raster_id, kriteria_id);
```

---

Lanjut ke SQL DDL lengkap...
