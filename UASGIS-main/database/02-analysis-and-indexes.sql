-- ============================================================================
-- PART 5 (LANJUTAN): ANALISIS WEIGHTED PRODUCT
-- ============================================================================

-- Table: hasil_weighted_product
CREATE TABLE hasil_weighted_product (
    id BIGSERIAL PRIMARY KEY,
    sel_raster_id BIGINT NOT NULL,
    bobot_set_id BIGINT NOT NULL,
    jenis_bobot_digunakan VARCHAR(20) NOT NULL,
    identifier_bobot VARCHAR(100), -- NIM untuk personal (snapshot untuk audit)
    vektor_s FLOAT NOT NULL,
    vektor_v FLOAT NOT NULL,
    kelas_kesesuaian INT NOT NULL,
    label_kesesuaian VARCHAR(50) NOT NULL,
    tanggal_analisis DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_hasil_sel FOREIGN KEY (sel_raster_id)
        REFERENCES sel_raster(id) ON DELETE CASCADE,
    CONSTRAINT fk_hasil_bobot_set FOREIGN KEY (bobot_set_id)
        REFERENCES bobot_set(id) ON DELETE RESTRICT,
    CONSTRAINT chk_jenis_bobot_wp CHECK (jenis_bobot_digunakan IN ('ahp', 'entropy', 'personal')),
    CONSTRAINT chk_kelas CHECK (kelas_kesesuaian BETWEEN 1 AND 5),
    CONSTRAINT chk_label CHECK (label_kesesuaian IN 
        ('sangat_rendah', 'rendah', 'sedang', 'tinggi', 'sangat_tinggi'))
);

COMMENT ON TABLE hasil_weighted_product IS 'Hasil perhitungan Weighted Product per sel raster';
COMMENT ON COLUMN hasil_weighted_product.vektor_s IS 'Hasil perkalian nilai^bobot';
COMMENT ON COLUMN hasil_weighted_product.vektor_v IS 'Normalisasi vektor S';
COMMENT ON COLUMN hasil_weighted_product.kelas_kesesuaian IS '1=sangat rendah, 5=sangat tinggi';

-- Table: pengujian_sensitivitas
CREATE TABLE pengujian_sensitivitas (
    id BIGSERIAL PRIMARY KEY,
    hasil_wp_id BIGINT NOT NULL,
    kriteria_id BIGINT NOT NULL,
    perubahan_bobot_persen FLOAT NOT NULL,
    vektor_v_baru FLOAT NOT NULL,
    kelas_kesesuaian_baru INT NOT NULL,
    is_changed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_sensitivitas_hasil FOREIGN KEY (hasil_wp_id) 
        REFERENCES hasil_weighted_product(id) ON DELETE CASCADE,
    CONSTRAINT fk_sensitivitas_kriteria FOREIGN KEY (kriteria_id) 
        REFERENCES kriteria(id) ON DELETE CASCADE,
    CONSTRAINT chk_kelas_baru CHECK (kelas_kesesuaian_baru BETWEEN 1 AND 5)
);

COMMENT ON TABLE pengujian_sensitivitas IS 'Hasil uji sensitivitas perubahan bobot kriteria';
COMMENT ON COLUMN pengujian_sensitivitas.is_changed IS 'TRUE jika kelas kesesuaian berubah';

-- ============================================================================
-- PART 6: ANALISIS SPASIAL
-- ============================================================================

-- Table: analisis_morans_i
CREATE TABLE analisis_morans_i (
    id BIGSERIAL PRIMARY KEY,
    variabel_dianalisis VARCHAR(100) NOT NULL,
    morans_i FLOAT NOT NULL,
    expected_i FLOAT NOT NULL,
    variance FLOAT NOT NULL,
    z_score FLOAT NOT NULL,
    p_value FLOAT NOT NULL,
    interpretasi TEXT,
    tanggal_analisis DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE analisis_morans_i IS 'Hasil Global Moran I untuk autokorelasi spasial';
COMMENT ON COLUMN analisis_morans_i.morans_i IS 'Nilai Moran I (-1 hingga +1)';
COMMENT ON COLUMN analisis_morans_i.z_score IS 'Z-score untuk uji signifikansi';

-- Table: analisis_lisa
CREATE TABLE analisis_lisa (
    id BIGSERIAL PRIMARY KEY,
    kelurahan_id BIGINT NOT NULL,
    variabel_dianalisis VARCHAR(100) NOT NULL,
    cluster_type VARCHAR(20) NOT NULL,
    local_morans_i FLOAT NOT NULL,
    p_value FLOAT NOT NULL,
    is_significant BOOLEAN DEFAULT FALSE,
    tanggal_analisis DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_lisa_kelurahan FOREIGN KEY (kelurahan_id) 
        REFERENCES kelurahan(id) ON DELETE CASCADE,
    CONSTRAINT chk_cluster_type CHECK (cluster_type IN 
        ('HH', 'LL', 'HL', 'LH', 'not_significant'))
);

COMMENT ON TABLE analisis_lisa IS 'Local Indicators of Spatial Association per kelurahan';
COMMENT ON COLUMN analisis_lisa.cluster_type IS 'HH=High-High, LL=Low-Low, HL=High-Low, LH=Low-High';

-- Table: analisis_pca
CREATE TABLE analisis_pca (
    id BIGSERIAL PRIMARY KEY,
    kelurahan_id BIGINT NOT NULL,
    nama_komponen VARCHAR(10) NOT NULL,
    nilai_pc FLOAT NOT NULL,
    variance_explained FLOAT,
    variabel_input JSONB,
    tanggal_analisis DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_pca_kelurahan FOREIGN KEY (kelurahan_id) 
        REFERENCES kelurahan(id) ON DELETE CASCADE
);

COMMENT ON TABLE analisis_pca IS 'Principal Component Analysis per kelurahan';
COMMENT ON COLUMN analisis_pca.nama_komponen IS 'PC1, PC2, PC3, dst';
COMMENT ON COLUMN analisis_pca.variabel_input IS 'Array JSON variabel yang digunakan dalam PCA';

-- Table: klasifikasi_tutupan_lahan
CREATE TABLE klasifikasi_tutupan_lahan (
    id BIGSERIAL PRIMARY KEY,
    nama_klasifikasi VARCHAR(200) NOT NULL,
    metode VARCHAR(100) DEFAULT 'supervised_glcm',
    kelas_tutupan JSONB NOT NULL,
    path_citra_input VARCHAR(500),
    path_hasil_klasifikasi VARCHAR(500),
    overall_accuracy FLOAT,
    kappa_coefficient FLOAT,
    confusion_matrix JSONB,
    producer_accuracy JSONB,
    user_accuracy JSONB,
    mcnemar_statistic FLOAT,
    mcnemar_p_value FLOAT,
    tanggal_klasifikasi DATE DEFAULT CURRENT_DATE,
    catatan TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE klasifikasi_tutupan_lahan IS 'Hasil klasifikasi tutupan lahan dengan GLCM dan akurasi';
COMMENT ON COLUMN klasifikasi_tutupan_lahan.kelas_tutupan IS 'Array JSON kelas tutupan lahan';
COMMENT ON COLUMN klasifikasi_tutupan_lahan.confusion_matrix IS 'Matriks konfusi dalam format JSON';

-- ============================================================================
-- PART 7: VALIDASI DAN FEEDBACK
-- ============================================================================

-- Table: validasi_lokasi
CREATE TABLE validasi_lokasi (
    id BIGSERIAL PRIMARY KEY,
    hasil_wp_id BIGINT NOT NULL,
    narasumber_id BIGINT NOT NULL,
    ranking_sistem INT NOT NULL,
    skor_ahli INT NOT NULL,
    kesesuaian_ahli VARCHAR(50) NOT NULL,
    is_match BOOLEAN DEFAULT FALSE,
    komentar TEXT,
    tanggal_validasi DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_validasi_hasil FOREIGN KEY (hasil_wp_id) 
        REFERENCES hasil_weighted_product(id) ON DELETE CASCADE,
    CONSTRAINT fk_validasi_narasumber FOREIGN KEY (narasumber_id) 
        REFERENCES narasumber(id) ON DELETE CASCADE,
    CONSTRAINT chk_skor_ahli CHECK (skor_ahli BETWEEN 1 AND 5),
    CONSTRAINT chk_ranking CHECK (ranking_sistem BETWEEN 1 AND 15)
);

COMMENT ON TABLE validasi_lokasi IS 'Validasi 15 lokasi terbaik sistem oleh ahli';
COMMENT ON COLUMN validasi_lokasi.ranking_sistem IS 'Peringkat 1-15 dari sistem';
COMMENT ON COLUMN validasi_lokasi.is_match IS 'TRUE jika penilaian ahli sesuai dengan sistem';

-- Table: masukan_warga
CREATE TABLE masukan_warga (
    id BIGSERIAL PRIMARY KEY,
    kelurahan_id BIGINT,
    nama_pengirim VARCHAR(100),
    email VARCHAR(100),
    no_telepon VARCHAR(20),
    isi_masukan TEXT NOT NULL,
    kategori VARCHAR(50) DEFAULT 'saran',
    lokasi GEOMETRY(POINT, 32749),
    latitude FLOAT,
    longitude FLOAT,
    status VARCHAR(20) DEFAULT 'baru',
    respon_admin TEXT,
    waktu_kirim TIMESTAMPTZ DEFAULT NOW(),
    waktu_respon TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_masukan_kelurahan FOREIGN KEY (kelurahan_id) 
        REFERENCES kelurahan(id) ON DELETE SET NULL,
    CONSTRAINT chk_kategori CHECK (kategori IN 
        ('saran', 'kritik', 'pertanyaan', 'laporan')),
    CONSTRAINT chk_status_masukan CHECK (status IN 
        ('baru', 'ditinjau', 'ditindaklanjuti', 'selesai'))
);

COMMENT ON TABLE masukan_warga IS 'Feedback dan masukan dari masyarakat melalui WebGIS';

-- ============================================================================
-- PART 8: SPATIAL INDEXES
-- ============================================================================

-- Spatial indexes menggunakan GiST
CREATE INDEX idx_kecamatan_geom ON kecamatan USING GIST(geom);
CREATE INDEX idx_kelurahan_geom ON kelurahan USING GIST(geom);
CREATE INDEX idx_batas_administrasi_geom ON batas_administrasi USING GIST(geom);
CREATE INDEX idx_jalan_geom ON jalan USING GIST(geom);
CREATE INDEX idx_poi_geom ON point_of_interest USING GIST(geom);
CREATE INDEX idx_tutupan_lahan_geom ON tutupan_lahan USING GIST(geom);
CREATE INDEX idx_titik_survei_geom ON titik_survei USING GIST(geom);
CREATE INDEX idx_sel_raster_geom ON sel_raster USING GIST(geom);
CREATE INDEX idx_masukan_warga_lokasi ON masukan_warga USING GIST(lokasi);
CREATE INDEX idx_raster_extent ON raster_metadata USING GIST(extent);

-- ============================================================================
-- PART 9: REGULAR INDEXES (B-TREE)
-- ============================================================================

-- Foreign key indexes
CREATE INDEX idx_kelurahan_kecamatan ON kelurahan(kecamatan_id);
CREATE INDEX idx_batas_kecamatan ON batas_administrasi(kecamatan_id);
CREATE INDEX idx_batas_kelurahan ON batas_administrasi(kelurahan_id);
CREATE INDEX idx_poi_kelurahan ON point_of_interest(kelurahan_id);
CREATE INDEX idx_tutupan_lahan_kelurahan ON tutupan_lahan(kelurahan_id);
CREATE INDEX idx_kepadatan_kelurahan ON kepadatan_penduduk(kelurahan_id);
CREATE INDEX idx_titik_survei_surveyor ON titik_survei(surveyor_id);
CREATE INDEX idx_titik_survei_kelurahan ON titik_survei(kelurahan_id);
CREATE INDEX idx_foto_survei_titik ON foto_survei(titik_survei_id);
CREATE INDEX idx_penilaian_titik ON penilaian_survei(titik_survei_id);
CREATE INDEX idx_penilaian_kriteria ON penilaian_survei(kriteria_id);
CREATE INDEX idx_perbandingan_narasumber ON perbandingan_ahp(narasumber_id);
CREATE INDEX idx_bobot_set_narasumber ON bobot_set(narasumber_id);
CREATE INDEX idx_bobot_set_jenis ON bobot_set(jenis_bobot);
CREATE INDEX idx_bobot_kriteria_set ON bobot_kriteria(bobot_set_id);
CREATE INDEX idx_bobot_kriteria_id ON bobot_kriteria(kriteria_id);
CREATE INDEX idx_sel_raster_metadata ON sel_raster(raster_metadata_id);
CREATE INDEX idx_skor_sel ON skor_kriteria_raster(sel_raster_id);
CREATE INDEX idx_skor_kriteria ON skor_kriteria_raster(kriteria_id);
CREATE INDEX idx_hasil_wp_sel ON hasil_weighted_product(sel_raster_id);
CREATE INDEX idx_sensitivitas_hasil ON pengujian_sensitivitas(hasil_wp_id);
CREATE INDEX idx_lisa_kelurahan ON analisis_lisa(kelurahan_id);
CREATE INDEX idx_pca_kelurahan ON analisis_pca(kelurahan_id);
CREATE INDEX idx_validasi_hasil ON validasi_lokasi(hasil_wp_id);
CREATE INDEX idx_validasi_narasumber ON validasi_lokasi(narasumber_id);
CREATE INDEX idx_masukan_kelurahan ON masukan_warga(kelurahan_id);

-- Query optimization indexes
CREATE INDEX idx_titik_survei_tanggal ON titik_survei(tanggal_survei);
CREATE INDEX idx_titik_survei_status ON titik_survei(status);
CREATE INDEX idx_poi_kategori ON point_of_interest(kategori);
CREATE INDEX idx_tutupan_kelas ON tutupan_lahan(kelas_tutupan);
CREATE INDEX idx_bobot_set_identifier ON bobot_set(identifier);
CREATE INDEX idx_hasil_wp_kelas ON hasil_weighted_product(kelas_kesesuaian);
CREATE INDEX idx_hasil_wp_jenis_bobot ON hasil_weighted_product(jenis_bobot_digunakan);
CREATE INDEX idx_lisa_cluster ON analisis_lisa(cluster_type);
CREATE INDEX idx_masukan_status ON masukan_warga(status);
CREATE INDEX idx_masukan_kategori ON masukan_warga(kategori);
CREATE INDEX idx_masukan_waktu ON masukan_warga(waktu_kirim);

-- ============================================================================
-- PART 10: TRIGGERS UNTUK UPDATED_AT
-- ============================================================================

-- Function untuk auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger ke semua tabel
CREATE TRIGGER update_kecamatan_updated_at BEFORE UPDATE ON kecamatan 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_kelurahan_updated_at BEFORE UPDATE ON kelurahan
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_batas_administrasi_updated_at BEFORE UPDATE ON batas_administrasi
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_jalan_updated_at BEFORE UPDATE ON jalan 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_poi_updated_at BEFORE UPDATE ON point_of_interest 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tutupan_lahan_updated_at BEFORE UPDATE ON tutupan_lahan 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_kepadatan_updated_at BEFORE UPDATE ON kepadatan_penduduk 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_surveyor_updated_at BEFORE UPDATE ON surveyor 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_titik_survei_updated_at BEFORE UPDATE ON titik_survei 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_foto_survei_updated_at BEFORE UPDATE ON foto_survei 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_kriteria_updated_at BEFORE UPDATE ON kriteria 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_penilaian_updated_at BEFORE UPDATE ON penilaian_survei 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_narasumber_updated_at BEFORE UPDATE ON narasumber 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_perbandingan_updated_at BEFORE UPDATE ON perbandingan_ahp 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_bobot_set_updated_at BEFORE UPDATE ON bobot_set
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_bobot_updated_at BEFORE UPDATE ON bobot_kriteria
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_raster_meta_updated_at BEFORE UPDATE ON raster_metadata 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sel_raster_updated_at BEFORE UPDATE ON sel_raster 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_skor_kriteria_updated_at BEFORE UPDATE ON skor_kriteria_raster 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_hasil_wp_updated_at BEFORE UPDATE ON hasil_weighted_product 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sensitivitas_updated_at BEFORE UPDATE ON pengujian_sensitivitas 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_morans_updated_at BEFORE UPDATE ON analisis_morans_i 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_lisa_updated_at BEFORE UPDATE ON analisis_lisa 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pca_updated_at BEFORE UPDATE ON analisis_pca 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_klasifikasi_updated_at BEFORE UPDATE ON klasifikasi_tutupan_lahan 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_validasi_updated_at BEFORE UPDATE ON validasi_lokasi 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_masukan_updated_at BEFORE UPDATE ON masukan_warga 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Check all tables created
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- Check PostGIS version
SELECT PostGIS_Full_Version();

-- Check spatial columns
SELECT f_table_name, f_geometry_column, type, srid 
FROM geometry_columns 
ORDER BY f_table_name;

-- Check indexes
SELECT tablename, indexname 
FROM pg_indexes 
WHERE schemaname = 'public' 
ORDER BY tablename, indexname;
