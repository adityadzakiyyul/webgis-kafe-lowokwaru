-- ============================================================================
-- CONTOH QUERY SPASIAL POSTGRESQL + POSTGIS
-- Sistem Analisis Kesesuaian Lokasi Kafe/Kuliner - Kecamatan Lowokwaru
-- ============================================================================

-- ============================================================================
-- QUERY 1: Ambil Titik Survei Berdasarkan Kelurahan
-- ============================================================================

-- Query sederhana
SELECT 
    ts.id,
    ts.kode_titik,
    ts.latitude,
    ts.longitude,
    s.nama AS surveyor_nama,
    s.nim,
    k.nama AS kelurahan_nama,
    ts.tanggal_survei,
    ts.status,
    ST_AsText(ts.geom) AS geometri_wkt,
    ST_AsGeoJSON(ts.geom) AS geometri_geojson
FROM titik_survei ts
JOIN surveyor s ON ts.surveyor_id = s.id
JOIN kelurahan k ON ts.kelurahan_id = k.id
WHERE k.nama = 'Sumbersari'
ORDER BY ts.tanggal_survei DESC;

-- Query dengan agregasi per kelurahan
SELECT 
    k.nama AS kelurahan,
    COUNT(ts.id) AS jumlah_titik_survei,
    COUNT(DISTINCT ts.surveyor_id) AS jumlah_surveyor,
    MIN(ts.tanggal_survei) AS tanggal_survei_pertama,
    MAX(ts.tanggal_survei) AS tanggal_survei_terakhir
FROM kelurahan k
LEFT JOIN titik_survei ts ON k.id = ts.kelurahan_id
GROUP BY k.id, k.nama
ORDER BY jumlah_titik_survei DESC;

-- ============================================================================
-- QUERY 2: Hitung Jarak Titik Survei ke Jalan Terdekat
-- ============================================================================

-- Jarak ke jalan terdekat untuk setiap titik survei
SELECT 
    ts.kode_titik,
    ts.latitude,
    ts.longitude,
    j.nama_jalan,
    j.kelas_jalan,
    ROUND(ST_Distance(ts.geom, j.geom)::NUMERIC, 2) AS jarak_meter,
    ST_AsGeoJSON(ts.geom) AS titik_geojson,
    ST_AsGeoJSON(ST_ClosestPoint(j.geom, ts.geom)) AS titik_terdekat_jalan
FROM titik_survei ts
CROSS JOIN LATERAL (
    SELECT 
        id, 
        nama_jalan, 
        kelas_jalan, 
        geom
    FROM jalan
    ORDER BY ts.geom <-> geom  -- operator <-> untuk KNN (k-nearest neighbor)
    LIMIT 1
) j
ORDER BY jarak_meter;

-- Rata-rata jarak ke jalan per kelurahan
SELECT 
    k.nama AS kelurahan,
    COUNT(ts.id) AS jumlah_titik,
    ROUND(AVG(jarak_ke_jalan.jarak)::NUMERIC, 2) AS rata_rata_jarak_m,
    ROUND(MIN(jarak_ke_jalan.jarak)::NUMERIC, 2) AS jarak_min_m,
    ROUND(MAX(jarak_ke_jalan.jarak)::NUMERIC, 2) AS jarak_max_m
FROM kelurahan k
JOIN titik_survei ts ON k.id = ts.kelurahan_id
CROSS JOIN LATERAL (
    SELECT MIN(ST_Distance(ts.geom, j.geom)) AS jarak
    FROM jalan j
) jarak_ke_jalan
GROUP BY k.id, k.nama
ORDER BY rata_rata_jarak_m;

-- ============================================================================
-- QUERY 3: Ambil POI dalam Radius Tertentu dari Titik Survei
-- ============================================================================

-- POI dalam radius 500 meter dari titik survei tertentu
SELECT 
    ts.kode_titik,
    poi.nama AS poi_nama,
    poi.kategori,
    poi.alamat,
    ROUND(ST_Distance(ts.geom, poi.geom)::NUMERIC, 2) AS jarak_meter,
    ST_AsGeoJSON(poi.geom) AS poi_geojson
FROM titik_survei ts
JOIN point_of_interest poi ON ST_DWithin(ts.geom, poi.geom, 500)
WHERE ts.kode_titik = 'TS001'
ORDER BY ST_Distance(ts.geom, poi.geom);

-- Hitung jumlah POI per kategori dalam radius 300m dari setiap titik survei
SELECT 
    ts.kode_titik,
    ts.latitude,
    ts.longitude,
    poi.kategori,
    COUNT(poi.id) AS jumlah_poi,
    ROUND(AVG(ST_Distance(ts.geom, poi.geom))::NUMERIC, 2) AS rata_rata_jarak_m
FROM titik_survei ts
LEFT JOIN point_of_interest poi ON ST_DWithin(ts.geom, poi.geom, 300)
GROUP BY ts.id, ts.kode_titik, ts.latitude, ts.longitude, poi.kategori
ORDER BY ts.kode_titik, poi.kategori;

-- Pivot: POI dalam radius per titik survei
SELECT 
    ts.kode_titik,
    k.nama AS kelurahan,
    COUNT(DISTINCT CASE WHEN poi.kategori = 'kampus' THEN poi.id END) AS kampus,
    COUNT(DISTINCT CASE WHEN poi.kategori = 'warung' THEN poi.id END) AS warung,
    COUNT(DISTINCT CASE WHEN poi.kategori = 'atm' THEN poi.id END) AS atm,
    COUNT(DISTINCT CASE WHEN poi.kategori = 'minimarket' THEN poi.id END) AS minimarket,
    COUNT(DISTINCT poi.id) AS total_poi
FROM titik_survei ts
JOIN kelurahan k ON ts.kelurahan_id = k.id
LEFT JOIN point_of_interest poi ON ST_DWithin(ts.geom, poi.geom, 500)
GROUP BY ts.id, ts.kode_titik, k.nama
ORDER BY total_poi DESC;

-- ============================================================================
-- QUERY 4: Hitung Jumlah POI dalam Setiap Kelurahan
-- ============================================================================

-- Jumlah POI per kelurahan per kategori
SELECT 
    k.nama AS kelurahan,
    poi.kategori,
    COUNT(poi.id) AS jumlah_poi,
    ROUND((k.luas_km2)::NUMERIC, 2) AS luas_km2,
    ROUND((COUNT(poi.id) / k.luas_km2)::NUMERIC, 2) AS kepadatan_poi_per_km2
FROM kelurahan k
LEFT JOIN point_of_interest poi ON k.id = poi.kelurahan_id
GROUP BY k.id, k.nama, k.luas_km2, poi.kategori
ORDER BY k.nama, poi.kategori;

-- Summary total POI per kelurahan
SELECT 
    k.nama AS kelurahan,
    COUNT(poi.id) AS total_poi,
    ROUND(k.luas_km2::NUMERIC, 2) AS luas_km2,
    ROUND((COUNT(poi.id) / NULLIF(k.luas_km2, 0))::NUMERIC, 2) AS kepadatan_poi_per_km2,
    ST_AsGeoJSON(k.geom) AS kelurahan_geojson
FROM kelurahan k
LEFT JOIN point_of_interest poi ON k.id = poi.kelurahan_id
GROUP BY k.id, k.nama, k.luas_km2, k.geom
ORDER BY total_poi DESC;

-- ============================================================================
-- QUERY 5: Identifikasi Titik Survei dalam Batas Administrasi
-- ============================================================================

-- Validasi apakah titik survei benar-benar di dalam kelurahan yang tercatat
SELECT 
    ts.kode_titik,
    ts.latitude,
    ts.longitude,
    k_assigned.nama AS kelurahan_tercatat,
    k_actual.nama AS kelurahan_actual,
    CASE 
        WHEN k_assigned.id = k_actual.id THEN 'Valid'
        ELSE 'Invalid - Perlu Koreksi'
    END AS status_validasi
FROM titik_survei ts
JOIN kelurahan k_assigned ON ts.kelurahan_id = k_assigned.id
LEFT JOIN kelurahan k_actual ON ST_Within(ts.geom, k_actual.geom)
WHERE k_assigned.id != k_actual.id OR k_actual.id IS NULL;

-- Titik survei yang berada di dalam polygon kelurahan tertentu (spatial join)
SELECT 
    k.nama AS kelurahan,
    ts.kode_titik,
    ts.latitude,
    ts.longitude,
    s.nama AS surveyor,
    ts.tanggal_survei
FROM kelurahan k
JOIN titik_survei ts ON ST_Within(ts.geom, k.geom)
JOIN surveyor s ON ts.surveyor_id = s.id
WHERE k.nama = 'Lowokwaru'
ORDER BY ts.tanggal_survei;

-- ============================================================================
-- QUERY 6: Analisis Buffer Zone
-- ============================================================================

-- Buat buffer 200m di sekitar kampus dan hitung titik survei di dalamnya
SELECT 
    poi.nama AS kampus,
    COUNT(ts.id) AS jumlah_titik_survei_200m,
    ST_AsGeoJSON(ST_Buffer(poi.geom, 200)) AS buffer_geojson
FROM point_of_interest poi
LEFT JOIN titik_survei ts ON ST_Within(ts.geom, ST_Buffer(poi.geom, 200))
WHERE poi.kategori = 'kampus'
GROUP BY poi.id, poi.nama, poi.geom
ORDER BY jumlah_titik_survei_200m DESC;

-- ============================================================================
-- QUERY 7: Hitung Luas Tutupan Lahan per Kelurahan
-- ============================================================================

-- Luas tutupan lahan per kelas per kelurahan
SELECT 
    k.nama AS kelurahan,
    tl.kelas_tutupan,
    COUNT(tl.id) AS jumlah_polygon,
    ROUND(SUM(tl.luas_m2)::NUMERIC, 2) AS total_luas_m2,
    ROUND((SUM(tl.luas_m2) / 1000000)::NUMERIC, 4) AS total_luas_km2,
    ROUND((SUM(tl.luas_m2) / (k.luas_km2 * 1000000) * 100)::NUMERIC, 2) AS persentase
FROM kelurahan k
JOIN tutupan_lahan tl ON k.id = tl.kelurahan_id
GROUP BY k.id, k.nama, k.luas_km2, tl.kelas_tutupan
ORDER BY k.nama, persentase DESC;

-- ============================================================================
-- QUERY 8: Join Titik Survei dengan Penilaian Kriteria
-- ============================================================================

-- Nilai kriteria untuk setiap titik survei (pivot)
SELECT 
    ts.kode_titik,
    k.nama AS kelurahan,
    MAX(CASE WHEN kr.kode_kriteria = 'K1' THEN ps.nilai_mentah END) AS kriteria_1,
    MAX(CASE WHEN kr.kode_kriteria = 'K2' THEN ps.nilai_mentah END) AS kriteria_2,
    MAX(CASE WHEN kr.kode_kriteria = 'K3' THEN ps.nilai_mentah END) AS kriteria_3,
    MAX(CASE WHEN kr.kode_kriteria = 'K4' THEN ps.nilai_mentah END) AS kriteria_4,
    MAX(CASE WHEN kr.kode_kriteria = 'K5' THEN ps.nilai_mentah END) AS kriteria_5,
    ST_AsGeoJSON(ts.geom) AS geojson
FROM titik_survei ts
JOIN kelurahan k ON ts.kelurahan_id = k.id
LEFT JOIN penilaian_survei ps ON ts.id = ps.titik_survei_id
LEFT JOIN kriteria kr ON ps.kriteria_id = kr.id
GROUP BY ts.id, ts.kode_titik, k.nama, ts.geom
ORDER BY ts.kode_titik;

-- ============================================================================
-- QUERY 9: Analisis Spasial Lanjutan - Nearest Neighbor
-- ============================================================================

-- 5 titik survei terdekat dari lokasi tertentu (misal: kampus UB)
WITH lokasi_referensi AS (
    SELECT geom 
    FROM point_of_interest 
    WHERE nama ILIKE '%Universitas Brawijaya%' 
    LIMIT 1
)
SELECT 
    ts.kode_titik,
    ts.latitude,
    ts.longitude,
    s.nama AS surveyor,
    ROUND(ST_Distance(lr.geom, ts.geom)::NUMERIC, 2) AS jarak_meter,
    ST_AsGeoJSON(ts.geom) AS geojson
FROM titik_survei ts, lokasi_referensi lr
JOIN surveyor s ON ts.surveyor_id = s.id
ORDER BY lr.geom <-> ts.geom
LIMIT 5;

-- ============================================================================
-- QUERY 10: Export GeoJSON untuk WebGIS
-- ============================================================================

-- Export kelurahan sebagai FeatureCollection GeoJSON
SELECT jsonb_build_object(
    'type', 'FeatureCollection',
    'features', jsonb_agg(feature)
) AS geojson
FROM (
    SELECT jsonb_build_object(
        'type', 'Feature',
        'id', id,
        'geometry', ST_AsGeoJSON(geom)::jsonb,
        'properties', jsonb_build_object(
            'nama', nama,
            'kode_wilayah', kode_wilayah,
            'luas_km2', luas_km2,
            'jumlah_poi', (
                SELECT COUNT(*) 
                FROM point_of_interest poi 
                WHERE poi.kelurahan_id = kelurahan.id
            ),
            'jumlah_titik_survei', (
                SELECT COUNT(*) 
                FROM titik_survei ts 
                WHERE ts.kelurahan_id = kelurahan.id
            )
        )
    ) AS feature
    FROM kelurahan
) features;

-- Export titik survei dengan penilaian sebagai GeoJSON
SELECT jsonb_build_object(
    'type', 'FeatureCollection',
    'features', jsonb_agg(feature)
) AS geojson
FROM (
    SELECT jsonb_build_object(
        'type', 'Feature',
        'id', ts.id,
        'geometry', ST_AsGeoJSON(ts.geom)::jsonb,
        'properties', jsonb_build_object(
            'kode_titik', ts.kode_titik,
            'kelurahan', k.nama,
            'surveyor', s.nama,
            'nim', s.nim,
            'tanggal_survei', ts.tanggal_survei,
            'status', ts.status,
            'latitude', ts.latitude,
            'longitude', ts.longitude,
            'jumlah_foto', (
                SELECT COUNT(*) 
                FROM foto_survei fs 
                WHERE fs.titik_survei_id = ts.id
            )
        )
    ) AS feature
    FROM titik_survei ts
    JOIN kelurahan k ON ts.kelurahan_id = k.id
    JOIN surveyor s ON ts.surveyor_id = s.id
    WHERE ts.status = 'validated'
) features;

-- ============================================================================
-- QUERY 11: Statistik untuk Dashboard
-- ============================================================================

-- Summary lengkap untuk dashboard
WITH stats AS (
    SELECT 
        (SELECT COUNT(*) FROM kelurahan) AS total_kelurahan,
        (SELECT COUNT(*) FROM titik_survei WHERE status = 'validated') AS total_titik_survei,
        (SELECT COUNT(*) FROM point_of_interest) AS total_poi,
        (SELECT COUNT(DISTINCT surveyor_id) FROM titik_survei) AS total_surveyor,
        (SELECT COUNT(*) FROM hasil_weighted_product WHERE kelas_kesesuaian >= 4) AS lokasi_kesesuaian_tinggi,
        (SELECT COUNT(*) FROM hasil_weighted_product WHERE kelas_kesesuaian = 3) AS lokasi_kesesuaian_sedang,
        (SELECT COUNT(*) FROM hasil_weighted_product WHERE kelas_kesesuaian <= 2) AS lokasi_kesesuaian_rendah
)
SELECT * FROM stats;

-- Distribusi kelas kesesuaian
SELECT 
    kelas_kesesuaian,
    label_kesesuaian,
    COUNT(*) AS jumlah_sel,
    ROUND((COUNT(*) * 100.0 / SUM(COUNT(*)) OVER())::NUMERIC, 2) AS persentase,
    jenis_bobot_digunakan
FROM hasil_weighted_product
GROUP BY kelas_kesesuaian, label_kesesuaian, jenis_bobot_digunakan
ORDER BY jenis_bobot_digunakan, kelas_kesesuaian DESC;

-- ============================================================================
-- QUERY 12: Transform Koordinat
-- ============================================================================

-- Convert dari WGS84 (lat/lon) ke UTM Zone 49S
SELECT 
    'Point Sample' AS nama,
    -7.9553 AS latitude_wgs84,
    112.6145 AS longitude_wgs84,
    ST_AsText(ST_Transform(
        ST_SetSRID(ST_MakePoint(112.6145, -7.9553), 4326), 
        32749
    )) AS point_utm_49s;

-- Batch transform untuk titik survei
UPDATE titik_survei
SET geom = ST_Transform(
    ST_SetSRID(ST_MakePoint(longitude, latitude), 4326),
    32749
)
WHERE geom IS NULL;

-- ============================================================================
-- QUERY 13: Validasi Geometri
-- ============================================================================

-- Check geometri valid
SELECT 
    'kelurahan' AS tabel,
    COUNT(*) AS total,
    COUNT(*) FILTER (WHERE ST_IsValid(geom)) AS valid,
    COUNT(*) FILTER (WHERE NOT ST_IsValid(geom)) AS invalid
FROM kelurahan
UNION ALL
SELECT 
    'titik_survei',
    COUNT(*),
    COUNT(*) FILTER (WHERE ST_IsValid(geom)),
    COUNT(*) FILTER (WHERE NOT ST_IsValid(geom))
FROM titik_survei
UNION ALL
SELECT 
    'point_of_interest',
    COUNT(*),
    COUNT(*) FILTER (WHERE ST_IsValid(geom)),
    COUNT(*) FILTER (WHERE NOT ST_IsValid(geom))
FROM point_of_interest;

-- Fix invalid geometries
UPDATE kelurahan 
SET geom = ST_MakeValid(geom) 
WHERE NOT ST_IsValid(geom);

-- ============================================================================
-- CATATAN PENGGUNAAN
-- ============================================================================

/*
1. Semua query menggunakan SRID 32749 (UTM Zone 49S) untuk data di Malang
2. Jarak dihitung dalam meter
3. Gunakan ST_Transform untuk konversi antar SRID
4. Operator <-> untuk KNN (k-nearest neighbor) sangat cepat dengan spatial index
5. ST_DWithin lebih cepat dari ST_Distance untuk query radius
6. Export GeoJSON langsung dari query untuk WebGIS
7. Selalu validasi geometri sebelum operasi spasial kompleks
*/
