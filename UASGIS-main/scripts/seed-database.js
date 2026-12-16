const postgres = require('postgres');
const fs = require('fs');
const path = require('path');

// Load .env.local
const envPath = path.join(__dirname, '..', '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^([^=]+)=(.*)$/);
    if (match) process.env[match[1]] = match[2];
  });
}

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL tidak ditemukan di .env.local');
  process.exit(1);
}

const sql = postgres(process.env.DATABASE_URL);

async function seed() {
  try {
    console.log('Setup database...');

    // Alter kelurahan geom nullable
    await sql`ALTER TABLE kelurahan ALTER COLUMN geom DROP NOT NULL`;
    console.log('✓ Kelurahan geom nullable');

    // Insert kecamatan
    await sql`
      INSERT INTO kecamatan (id, nama, luas_km2, geom, created_at, updated_at) VALUES
      (1, 'Lowokwaru', 24.84, ST_GeomFromText('MULTIPOLYGON(((112.6 -7.95, 112.65 -7.95, 112.65 -7.9, 112.6 -7.9, 112.6 -7.95)))', 32749), NOW(), NOW())
      ON CONFLICT (id) DO UPDATE SET nama = EXCLUDED.nama, luas_km2 = EXCLUDED.luas_km2
    `;
    console.log('✓ Kecamatan Lowokwaru');

    // Correct existing surveyor ID if it was seeded with previous value.
    await sql`UPDATE surveyor SET nim = '230605110125' WHERE nim = '230605110127'`;

    // Insert surveyor
    await sql`
      INSERT INTO surveyor (nim, nama, institusi, created_at, updated_at) VALUES
      ('230605110074', 'Muhammad Athourrahman', 'Universitas Brawijaya', NOW(), NOW()),
      ('230605110125', 'Muhammad Ghifarin Azzam', 'Universitas Brawijaya', NOW(), NOW()),
      ('230605110187', 'Mohammad Rafi Dzikrul H', 'Universitas Brawijaya', NOW(), NOW()),
      ('230605110190', 'M Aditya Dzakiyyul F', 'Universitas Brawijaya', NOW(), NOW())
      ON CONFLICT (nim) DO NOTHING
    `;
    console.log('✓ 3 surveyor');

    // Insert kelurahan
    const kelurahan = [
      { kode: '3573030001', nama: 'Dinoyo' },
      { kode: '3573030002', nama: 'Jatimulyo' },
      { kode: '3573030003', nama: 'Ketawanggede' },
      { kode: '3573030004', nama: 'Lowokwaru' },
      { kode: '3573030005', nama: 'Merjosari' },
      { kode: '3573030006', nama: 'Mojolangu' },
      { kode: '3573030007', nama: 'Sumbersari' },
      { kode: '3573030008', nama: 'Tasikmadu' },
      { kode: '3573030009', nama: 'Tlogomas' },
      { kode: '3573030010', nama: 'Tulusrejo' },
      { kode: '3573030011', nama: 'Tunggulwulung' },
      { kode: '3573030012', nama: 'Tunjungsekar' },
    ];

    for (const kel of kelurahan) {
      await sql`
        INSERT INTO kelurahan (kecamatan_id, nama, kode_wilayah, luas_km2, created_at, updated_at) VALUES
        (1, ${kel.nama}, ${kel.kode}, 2.0, NOW(), NOW())
        ON CONFLICT DO NOTHING
      `;
    }
    console.log('✓ 12 kelurahan');

    console.log('\n✓ Seed selesai');
  } catch (err) {
    console.error('Seed gagal:', err);
  } finally {
    await sql.end();
  }
}

seed();
