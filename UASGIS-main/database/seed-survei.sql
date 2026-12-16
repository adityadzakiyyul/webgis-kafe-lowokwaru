-- Alter kelurahan: geom nullable sementara (nanti diisi boundary yang proper)
ALTER TABLE kelurahan ALTER COLUMN geom DROP NOT NULL;

-- Insert kecamatan Lowokwaru
INSERT INTO kecamatan (id, nama, luas_km2, geom, created_at, updated_at) VALUES
(1, 'Lowokwaru', 24.84, ST_GeomFromText('MULTIPOLYGON(((112.6 -7.95, 112.65 -7.95, 112.65 -7.9, 112.6 -7.9, 112.6 -7.95)))', 32749), NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET nama = EXCLUDED.nama, luas_km2 = EXCLUDED.luas_km2;

-- Insert surveyor
INSERT INTO surveyor (nim, nama, institusi, created_at, updated_at) VALUES
('230605110074', 'Muhammad Athourrahman', 'Universitas Brawijaya', NOW(), NOW()),
('230605110187', 'Mohammad Rafi Dzikrul H', 'Universitas Brawijaya', NOW(), NOW()),
('230605110190', 'M Aditya Dzakiyyul F', 'Universitas Brawijaya', NOW(), NOW())
ON CONFLICT (nim) DO NOTHING;

-- Insert kelurahan (geom akan diisi nanti dengan boundary yang proper)
INSERT INTO kelurahan (kecamatan_id, nama, kode_wilayah, luas_km2, created_at, updated_at) VALUES
(1, 'Dinoyo', '3573030001', 2.0, NOW(), NOW()),
(1, 'Jatimulyo', '3573030002', 2.0, NOW(), NOW()),
(1, 'Ketawanggede', '3573030003', 2.0, NOW(), NOW()),
(1, 'Lowokwaru', '3573030004', 2.0, NOW(), NOW()),
(1, 'Merjosari', '3573030005', 2.0, NOW(), NOW()),
(1, 'Mojolangu', '3573030006', 2.0, NOW(), NOW()),
(1, 'Sumbersari', '3573030007', 2.0, NOW(), NOW()),
(1, 'Tasikmadu', '3573030008', 2.0, NOW(), NOW()),
(1, 'Tlogomas', '3573030009', 2.0, NOW(), NOW()),
(1, 'Tulusrejo', '3573030010', 2.0, NOW(), NOW()),
(1, 'Tunggulwulung', '3573030011', 2.0, NOW(), NOW()),
(1, 'Tunjungsekar', '3573030012', 2.0, NOW(), NOW())
ON CONFLICT (kode_wilayah) DO NOTHING;
