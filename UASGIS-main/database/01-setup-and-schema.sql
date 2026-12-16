-- ============================================================================
-- SISTEM INFORMASI GEOGRAFIS - ANALISIS KESESUAIAN LOKASI KAFE/KULINER
-- Kecamatan Lowokwaru, Kota Malang
-- ============================================================================

-- ============================================================================
-- PART 1: DATABASE SETUP
-- ============================================================================

-- Create database (jalankan sebagai superuser)
-- CREATE DATABASE gis_lowokwaru;
-- \c gis_lowokwaru

-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;

-- Verify PostGIS installation
SELECT PostGIS_Version();

-- ============================================================================
-- PART 2: DATA GEOGRAFIS
-- ============================================================================

-- Table: kecamatan
CREATE TABLE kecamatan (
    id BIGSERIAL PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    geom GEOMETRY(MULTIPOLYGON, 32749) NOT NULL,
    luas_km2 FLOAT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE kecamatan IS 'Data batas administratif kecamatan';
COMMENT ON COLUMN kecamatan.geom IS 'Geometri batas kecamatan dalam SRID 32749 (UTM Zone 49S)';

-- Table: kelurahan
CREATE TABLE kelurahan (
    id BIGSERIAL PRIMARY KEY,
    kecamatan_id BIGINT NOT NULL,
    nama VARCHAR(100) NOT NULL,
    kode_wilayah VARCHAR(20),
    geom GEOMETRY(MULTIPOLYGON, 32749) NOT NULL,
    luas_km2 FLOAT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_kelurahan_kecamatan FOREIGN KEY (kecamatan_id) 
        REFERENCES kecamatan(id) ON DELETE CASCADE
);

COMMENT ON TABLE kelurahan IS 'Data 12 kelurahan di Kecamatan Lowokwaru';

-- Table: batas_administrasi
CREATE TABLE batas_administrasi (
    id BIGSERIAL PRIMARY KEY,
    kecamatan_id BIGINT,
    kelurahan_id BIGINT,
    tingkat VARCHAR(20) NOT NULL,
    nama VARCHAR(100) NOT NULL,
    kode_wilayah VARCHAR(20),
    geom GEOMETRY(MULTIPOLYGON, 32749) NOT NULL,
    sumber_data TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_batas_kecamatan FOREIGN KEY (kecamatan_id)
        REFERENCES kecamatan(id) ON DELETE CASCADE,
    CONSTRAINT fk_batas_kelurahan FOREIGN KEY (kelurahan_id)
        REFERENCES kelurahan(id) ON DELETE CASCADE,
    CONSTRAINT chk_batas_tingkat CHECK (tingkat IN ('kecamatan', 'kelurahan')),
    CONSTRAINT chk_batas_parent CHECK (
        (tingkat = 'kecamatan' AND kecamatan_id IS NOT NULL AND kelurahan_id IS NULL)
        OR
        (tingkat = 'kelurahan' AND kelurahan_id IS NOT NULL AND kecamatan_id IS NULL)
    )
);

COMMENT ON TABLE batas_administrasi IS 'Batas administrasi mentah/terstandar untuk kecamatan dan kelurahan';
COMMENT ON COLUMN batas_administrasi.geom IS 'Geometri batas dalam SRID 32749 (UTM Zone 49S)';

-- Table: jalan
CREATE TABLE jalan (
    id BIGSERIAL PRIMARY KEY,
    nama_jalan VARCHAR(200),
    kelas_jalan VARCHAR(50), -- arteri, kolektor, lokal
    kondisi VARCHAR(50), -- baik, sedang, rusak
    panjang_m FLOAT,
    geom GEOMETRY(LINESTRING, 32749) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE jalan IS 'Jaringan jalan di Kecamatan Lowokwaru';

-- Table: point_of_interest
CREATE TABLE point_of_interest (
    id BIGSERIAL PRIMARY KEY,
    kelurahan_id BIGINT NOT NULL,
    nama VARCHAR(200) NOT NULL,
    kategori VARCHAR(50) NOT NULL, -- kampus, warung, atm, minimarket, dll
    deskripsi TEXT,
    alamat VARCHAR(300),
    geom GEOMETRY(POINT, 32749) NOT NULL,
    latitude FLOAT, -- WGS84 untuk reference
    longitude FLOAT, -- WGS84 untuk reference
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_poi_kelurahan FOREIGN KEY (kelurahan_id) 
        REFERENCES kelurahan(id) ON DELETE CASCADE
);

COMMENT ON TABLE point_of_interest IS 'Point of Interest: kampus, warung, ATM, dll';
COMMENT ON COLUMN point_of_interest.geom IS 'Koordinat dalam UTM Zone 49S';
COMMENT ON COLUMN point_of_interest.latitude IS 'Latitude WGS84 untuk backup/reference';

-- Table: tutupan_lahan
CREATE TABLE tutupan_lahan (
    id BIGSERIAL PRIMARY KEY,
    kelurahan_id BIGINT NOT NULL,
    kelas_tutupan VARCHAR(100) NOT NULL, -- bangunan, vegetasi, tanah_terbuka, badan_air
    sumber_data TEXT,
    tanggal_akuisisi DATE,
    geom GEOMETRY(MULTIPOLYGON, 32749) NOT NULL,
    luas_m2 FLOAT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_tutupan_lahan_kelurahan FOREIGN KEY (kelurahan_id) 
        REFERENCES kelurahan(id) ON DELETE CASCADE
);

COMMENT ON TABLE tutupan_lahan IS 'Klasifikasi tutupan lahan hasil analisis citra';

-- Table: kepadatan_penduduk
CREATE TABLE kepadatan_penduduk (
    id BIGSERIAL PRIMARY KEY,
    kelurahan_id BIGINT NOT NULL,
    tahun INT NOT NULL,
    jumlah_penduduk INT NOT NULL,
    kepadatan_per_km2 FLOAT,
    sumber_data TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_kepadatan_kelurahan FOREIGN KEY (kelurahan_id) 
        REFERENCES kelurahan(id) ON DELETE CASCADE,
    CONSTRAINT uk_kepadatan UNIQUE (kelurahan_id, tahun)
);

COMMENT ON TABLE kepadatan_penduduk IS 'Data kepadatan penduduk per kelurahan per tahun';

-- ============================================================================
-- PART 3: DATA SURVEI LAPANGAN
-- ============================================================================

-- Table: surveyor
CREATE TABLE surveyor (
    id BIGSERIAL PRIMARY KEY,
    nim VARCHAR(20) NOT NULL UNIQUE,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    no_telepon VARCHAR(20),
    institusi VARCHAR(200),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE surveyor IS 'Data mahasiswa yang melakukan survei lapangan';

-- Table: titik_survei
CREATE TABLE titik_survei (
    id BIGSERIAL PRIMARY KEY,
    kode_titik VARCHAR(50) NOT NULL UNIQUE,
    surveyor_id BIGINT NOT NULL,
    kelurahan_id BIGINT NOT NULL,
    geom GEOMETRY(POINT, 32749) NOT NULL,
    latitude FLOAT NOT NULL, -- WGS84
    longitude FLOAT NOT NULL, -- WGS84
    elevasi_m FLOAT,
    tanggal_survei DATE NOT NULL,
    waktu_survei TIME,
    catatan TEXT,
    status VARCHAR(20) DEFAULT 'draft',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_titik_surveyor FOREIGN KEY (surveyor_id) 
        REFERENCES surveyor(id) ON DELETE CASCADE,
    CONSTRAINT fk_titik_kelurahan FOREIGN KEY (kelurahan_id) 
        REFERENCES kelurahan(id) ON DELETE CASCADE,
    CONSTRAINT chk_status CHECK (status IN ('draft', 'validated', 'rejected'))
);

COMMENT ON TABLE titik_survei IS 'Titik koordinat GPS hasil survei lapangan (minimal 100 titik)';
COMMENT ON COLUMN titik_survei.geom IS 'Koordinat dalam UTM Zone 49S';
COMMENT ON COLUMN titik_survei.latitude IS 'Latitude GPS asli (WGS84)';
COMMENT ON COLUMN titik_survei.longitude IS 'Longitude GPS asli (WGS84)';

-- Table: foto_survei
CREATE TABLE foto_survei (
    id BIGSERIAL PRIMARY KEY,
    titik_survei_id BIGINT NOT NULL,
    nama_file VARCHAR(200) NOT NULL,
    path_file VARCHAR(500) NOT NULL,
    deskripsi TEXT,
    urutan INT DEFAULT 1,
    waktu_pengambilan TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_foto_titik FOREIGN KEY (titik_survei_id) 
        REFERENCES titik_survei(id) ON DELETE CASCADE
);

COMMENT ON TABLE foto_survei IS 'Dokumentasi foto untuk setiap titik survei';

-- Table: kriteria
CREATE TABLE kriteria (
    id BIGSERIAL PRIMARY KEY,
    kode_kriteria VARCHAR(10) NOT NULL UNIQUE,
    nama_kriteria VARCHAR(200) NOT NULL,
    deskripsi TEXT,
    jenis_kriteria VARCHAR(10) NOT NULL, -- benefit atau cost
    satuan VARCHAR(50),
    min_value FLOAT,
    max_value FLOAT,
    urutan INT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT chk_jenis_kriteria CHECK (jenis_kriteria IN ('benefit', 'cost'))
);

COMMENT ON TABLE kriteria IS 'Master kriteria penilaian kesesuaian lokasi';
COMMENT ON COLUMN kriteria.jenis_kriteria IS 'benefit = semakin tinggi semakin baik, cost = semakin rendah semakin baik';

-- Table: penilaian_survei
CREATE TABLE penilaian_survei (
    id BIGSERIAL PRIMARY KEY,
    titik_survei_id BIGINT NOT NULL,
    kriteria_id BIGINT NOT NULL,
    nilai_mentah FLOAT NOT NULL,
    nilai_normalisasi FLOAT,
    metode_pengukuran TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_penilaian_titik FOREIGN KEY (titik_survei_id) 
        REFERENCES titik_survei(id) ON DELETE CASCADE,
    CONSTRAINT fk_penilaian_kriteria FOREIGN KEY (kriteria_id) 
        REFERENCES kriteria(id) ON DELETE CASCADE,
    CONSTRAINT uk_penilaian UNIQUE (titik_survei_id, kriteria_id)
);

COMMENT ON TABLE penilaian_survei IS 'Nilai setiap kriteria untuk setiap titik survei';

-- ============================================================================
-- PART 4: KRITERIA DAN PEMBOBOTAN
-- ============================================================================

-- Table: narasumber
CREATE TABLE narasumber (
    id BIGSERIAL PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    jabatan VARCHAR(100),
    institusi VARCHAR(200),
    keahlian TEXT,
    email VARCHAR(100),
    no_telepon VARCHAR(20),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE narasumber IS 'Data ahli/narasumber untuk AHP dan validasi';

-- Table: perbandingan_ahp
CREATE TABLE perbandingan_ahp (
    id BIGSERIAL PRIMARY KEY,
    narasumber_id BIGINT NOT NULL,
    kriteria_1_id BIGINT NOT NULL,
    kriteria_2_id BIGINT NOT NULL,
    nilai_perbandingan FLOAT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_ahp_narasumber FOREIGN KEY (narasumber_id) 
        REFERENCES narasumber(id) ON DELETE CASCADE,
    CONSTRAINT fk_ahp_kriteria1 FOREIGN KEY (kriteria_1_id) 
        REFERENCES kriteria(id) ON DELETE CASCADE,
    CONSTRAINT fk_ahp_kriteria2 FOREIGN KEY (kriteria_2_id) 
        REFERENCES kriteria(id) ON DELETE CASCADE,
    CONSTRAINT chk_nilai_perbandingan CHECK (nilai_perbandingan >= 0.111 AND nilai_perbandingan <= 9)
);

COMMENT ON TABLE perbandingan_ahp IS 'Matriks perbandingan berpasangan AHP (skala Saaty 1-9)';

-- Table: bobot_set
CREATE TABLE bobot_set (
    id BIGSERIAL PRIMARY KEY,
    nama_set VARCHAR(150) NOT NULL,
    jenis_bobot VARCHAR(20) NOT NULL,
    identifier VARCHAR(100), -- NIM untuk bobot personal
    narasumber_id BIGINT,
    consistency_ratio DOUBLE PRECISION,
    tanggal_perhitungan DATE DEFAULT CURRENT_DATE,
    keterangan TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_bobot_set_narasumber FOREIGN KEY (narasumber_id)
        REFERENCES narasumber(id) ON DELETE SET NULL,
    CONSTRAINT chk_set_jenis_bobot CHECK (jenis_bobot IN ('ahp', 'entropy', 'personal')),
    CONSTRAINT chk_set_cr CHECK (consistency_ratio IS NULL OR consistency_ratio <= 0.1),
    CONSTRAINT chk_set_personal_identifier CHECK (
        (jenis_bobot = 'personal' AND identifier IS NOT NULL) OR jenis_bobot <> 'personal'
    )
);

COMMENT ON TABLE bobot_set IS 'Satu versi/set bobot untuk satu proses analisis WP';

-- Table: bobot_kriteria
CREATE TABLE bobot_kriteria (
    id BIGSERIAL PRIMARY KEY,
    bobot_set_id BIGINT NOT NULL,
    kriteria_id BIGINT NOT NULL,
    bobot DOUBLE PRECISION NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_bobot_set FOREIGN KEY (bobot_set_id)
        REFERENCES bobot_set(id) ON DELETE CASCADE,
    CONSTRAINT fk_bobot_kriteria FOREIGN KEY (kriteria_id)
        REFERENCES kriteria(id) ON DELETE CASCADE,
    CONSTRAINT uk_bobot_set_kriteria UNIQUE (bobot_set_id, kriteria_id),
    CONSTRAINT chk_bobot_nonnegative CHECK (bobot >= 0)
);

COMMENT ON TABLE bobot_kriteria IS 'Nilai bobot tiap kriteria dalam bobot_set AHP, Entropy, atau Personal';
COMMENT ON COLUMN bobot_set.consistency_ratio IS 'Consistency Ratio AHP; NULL untuk metode lain';
COMMENT ON COLUMN bobot_set.identifier IS 'NIM untuk bobot personal';

-- ============================================================================
-- PART 5: ANALISIS WEIGHTED PRODUCT
-- ============================================================================

-- Table: raster_metadata
CREATE TABLE raster_metadata (
    id BIGSERIAL PRIMARY KEY,
    nama_raster VARCHAR(200) NOT NULL,
    deskripsi TEXT,
    path_file VARCHAR(500) NOT NULL,
    resolusi_m FLOAT NOT NULL,
    jumlah_baris INT NOT NULL,
    jumlah_kolom INT NOT NULL,
    extent GEOMETRY(POLYGON, 32749) NOT NULL,
    srid VARCHAR(20) DEFAULT '32749',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE raster_metadata IS 'Metadata file raster GeoTIFF untuk analisis';
COMMENT ON COLUMN raster_metadata.path_file IS 'Path relatif atau absolut ke file GeoTIFF';
COMMENT ON COLUMN raster_metadata.extent IS 'Bounding box area raster';

-- Table: sel_raster
CREATE TABLE sel_raster (
    id BIGSERIAL PRIMARY KEY,
    raster_metadata_id BIGINT NOT NULL,
    baris INT NOT NULL,
    kolom INT NOT NULL,
    geom GEOMETRY(POLYGON, 32749) NOT NULL,
    centroid_x FLOAT,
    centroid_y FLOAT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_sel_raster_metadata FOREIGN KEY (raster_metadata_id) 
        REFERENCES raster_metadata(id) ON DELETE CASCADE,
    CONSTRAINT uk_sel UNIQUE (raster_metadata_id, baris, kolom)
);

COMMENT ON TABLE sel_raster IS 'Sel/grid untuk analisis raster (optional, bisa hanya pakai metadata)';

-- Table: skor_kriteria_raster
CREATE TABLE skor_kriteria_raster (
    id BIGSERIAL PRIMARY KEY,
    sel_raster_id BIGINT NOT NULL,
    kriteria_id BIGINT NOT NULL,
    nilai_mentah FLOAT NOT NULL,
    nilai_normalisasi FLOAT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_skor_sel FOREIGN KEY (sel_raster_id) 
        REFERENCES sel_raster(id) ON DELETE CASCADE,
    CONSTRAINT fk_skor_kriteria FOREIGN KEY (kriteria_id) 
        REFERENCES kriteria(id) ON DELETE CASCADE,
    CONSTRAINT uk_skor UNIQUE (sel_raster_id, kriteria_id)
);

COMMENT ON TABLE skor_kriteria_raster IS 'Nilai setiap kriteria untuk setiap sel raster';
