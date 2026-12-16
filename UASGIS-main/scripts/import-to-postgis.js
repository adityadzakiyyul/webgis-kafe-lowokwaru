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

// Map layer ke surveyor NIM
const layerToNim = {
  'titik_074': '230605110074',
  'titik_125': '230605110125',
  'titik_187': '230605110187',
  'titik_190': '230605110190',
};

async function importData() {
  try {
    // Load clean data
    const data = JSON.parse(fs.readFileSync(path.join('public', 'data', 'survei-clean.json'), 'utf8'));
    console.log(`Total titik: ${data.features.length}`);

    // Get surveyor IDs
    const surveyors = await sql`SELECT id, nim FROM surveyor WHERE nim = ANY(${Object.values(layerToNim)})`;
    const nimToId = Object.fromEntries(surveyors.map(s => [s.nim, s.id]));
    console.log(`Surveyor loaded: ${surveyors.length}`);

    // Get default kelurahan (Lowokwaru)
    const [kelurahan] = await sql`SELECT id FROM kelurahan WHERE nama = 'Lowokwaru' LIMIT 1`;
    if (!kelurahan) throw new Error('Kelurahan Lowokwaru belum ada di database');
    const kelurahanId = kelurahan.id;

    let imported = 0;
    let skipped = 0;

    for (const feature of data.features) {
      const { id, layer, timestamp, foto } = feature.properties;
      const [lng, lat] = feature.geometry.coordinates;

      // Map layer to surveyor
      const nim = layerToNim[layer];
      if (!nim) {
        console.log(`Skip fid ${id}: layer ${layer} tidak dikenali`);
        skipped++;
        continue;
      }

      const surveyorId = nimToId[nim];
      if (!surveyorId) {
        console.log(`Skip fid ${id}: surveyor ${nim} tidak ditemukan`);
        skipped++;
        continue;
      }

      // Generate kode titik unik per surveyor
      const kodeTitik = `TPS-${nim.slice(-3)}-${String(id).padStart(3, '0')}`;
      const tanggalSurvei = new Date(timestamp).toISOString().split('T')[0];

      // Deteksi koordinat titik_190 yang mengalami double-reprojection (sekitar 99.24° BT)
      const isDoubleProjected = layer === 'titik_190' && lng < 105;

      try {
        // Check if already exists
        const existing = await sql`SELECT id FROM titik_survei WHERE kode_titik = ${kodeTitik}`;
        if (existing.length > 0) {
          console.log(`Skip ${kodeTitik}: sudah ada`);
          skipped++;
          continue;
        }

        // Insert titik_survei & pulihkan koordinat asli bila double-projected
        const [titik] = await sql`
          INSERT INTO titik_survei (
            kode_titik, surveyor_id, kelurahan_id, 
            geom, latitude, longitude, 
            tanggal_survei, waktu_survei, status, created_at, updated_at
          )
          SELECT
            ${kodeTitik}, ${surveyorId}, ${kelurahanId},
            ST_Transform(ST_SetSRID(ST_MakePoint(orig.lon, orig.lat), 4326), 32749),
            orig.lat,
            orig.lon,
            ${tanggalSurvei},
            ${new Date(timestamp).toISOString().split('T')[1].split('.')[0]},
            'validated', NOW(), NOW()
          FROM (
            SELECT
              CASE WHEN ${isDoubleProjected}
                THEN ST_X(ST_Transform(ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326), 32749))
                ELSE ${lng}
              END AS lon,
              CASE WHEN ${isDoubleProjected}
                THEN ST_Y(ST_Transform(ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326), 32749))
                ELSE ${lat}
              END AS lat
          ) AS orig
          RETURNING id
        `;

        // Insert foto if exists
        if (foto) {
          const namaFile = path.basename(foto);
          await sql`
            INSERT INTO foto_survei (
              titik_survei_id, nama_file, path_file, 
              urutan, waktu_pengambilan, created_at, updated_at
            ) VALUES (
              ${titik.id}, ${namaFile}, ${foto},
              1, ${timestamp}, NOW(), NOW()
            )
          `;
        }

        imported++;
        console.log(`✓ ${kodeTitik} (surveyor: ${nim})`);
      } catch (err) {
        console.error(`Error ${kodeTitik}:`, err.message);
        skipped++;
      }
    }

    console.log(`\n=== Selesai ===`);
    console.log(`Berhasil diimpor: ${imported}`);
    console.log(`Dilewati: ${skipped}`);
  } catch (err) {
    console.error('Import gagal:', err);
  } finally {
    await sql.end();
  }
}

importData();