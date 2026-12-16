const postgres = require('postgres');
const path = require('path');
const fs = require('fs');

// Load .env.local
const envPath = path.join(__dirname, '..', '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^([^=]+)=(.*)$/);
    if (match) process.env[match[1]] = match[2];
  });
}

const sql = postgres(process.env.DATABASE_URL);

// Random helpers
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randFloat = (min, max) => Math.random() * (max - min) + min;
const choice = (arr) => arr[randInt(0, arr.length - 1)];

async function seedKriteria() {
  try {
    console.log('Insert kriteria...');

    // Insert 6 kriteria
    await sql`
      INSERT INTO kriteria (kode_kriteria, nama_kriteria, deskripsi, jenis_kriteria, satuan, min_value, max_value, urutan, is_active) VALUES
      ('C1', 'Jarak ke Kampus', 'Jarak ke kampus terdekat (UB, UM, dll)', 'benefit', 'meter', 0, 5000, 1, true),
      ('C2', 'Kepadatan Penduduk', 'Kepadatan penduduk per hektar', 'benefit', 'jiwa/ha', 50, 300, 2, true),
      ('C3', 'Aksesibilitas Jalan', 'Kelas jalan terdekat (arteri=3, kolektor=2, lokal=1)', 'benefit', 'skor', 1, 3, 3, true),
      ('C4', 'Jarak ke Kompetitor', 'Jarak ke kafe/kuliner terdekat', 'cost', 'meter', 0, 3000, 4, true),
      ('C5', 'Harga Lahan', 'Estimasi harga lahan per m2', 'cost', 'Rp/m2', 500000, 5000000, 5, true),
      ('C6', 'Visibilitas Lokasi', 'Tingkat visibilitas dari jalan utama (1-5)', 'benefit', 'skor', 1, 5, 6, true)
      ON CONFLICT (kode_kriteria) DO NOTHING
    `;
    console.log('✓ 6 kriteria');

    // Get kriteria IDs
    const kriteria = await sql`SELECT id, kode_kriteria FROM kriteria ORDER BY urutan`;
    const kriteriaMap = Object.fromEntries(kriteria.map(k => [k.kode_kriteria, k.id]));

    // Get titik survei
    const titik = await sql`SELECT id FROM titik_survei ORDER BY id`;
    console.log(`Generate nilai dummy untuk ${titik.length} titik...`);

    let count = 0;
    for (const t of titik) {
      // Generate realistic dummy values
      const values = {
        C1: randInt(100, 3000),           // jarak kampus 100-3000m
        C2: randInt(80, 250),             // kepadatan 80-250 jiwa/ha
        C3: choice([1, 1, 2, 2, 3]),      // jalan: lebih banyak lokal/kolektor
        C4: randInt(50, 1500),            // jarak kompetitor 50-1500m
        C5: randInt(800000, 3500000),     // harga lahan 800k-3.5jt/m2
        C6: randInt(1, 5),                // visibilitas 1-5
      };

      for (const [kode, nilai] of Object.entries(values)) {
        try {
          await sql`
            INSERT INTO penilaian_survei (titik_survei_id, kriteria_id, nilai_mentah, created_at, updated_at)
            VALUES (${t.id}, ${kriteriaMap[kode]}, ${nilai}, NOW(), NOW())
            ON CONFLICT (titik_survei_id, kriteria_id) DO NOTHING
          `;
        } catch (err) {
          console.error(`Error titik ${t.id} kriteria ${kode}:`, err.message);
        }
      }
      count++;
      if (count % 10 === 0) console.log(`  ${count}/${titik.length}`);
    }

    console.log(`\n✓ ${count} titik × 6 kriteria = ${count * 6} nilai dummy`);
  } catch (err) {
    console.error('Seed gagal:', err);
  } finally {
    await sql.end();
  }
}

seedKriteria();
