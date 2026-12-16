const fs = require('fs');
const postgres = require('postgres');

for (const envFile of ['.env.local', '.env']) {
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^DATABASE_URL\s*=\s*["']?(.+?)["']?$/);
      if (m && !process.env.DATABASE_URL) process.env.DATABASE_URL = m[1].trim();
    }
  }
}

async function main() {
  const sql = postgres(process.env.DATABASE_URL, { ssl: 'require' });
  const rows = await sql`
    SELECT t.kode_titik, s.nim AS surveyor_nim, s.nama AS surveyor_nama,
           k.nama AS kelurahan, t.latitude, t.longitude, t.elevasi_m,
           t.tanggal_survei, t.waktu_survei, t.status, t.catatan
    FROM titik_survei t
    LEFT JOIN surveyor s ON s.id = t.surveyor_id
    LEFT JOIN kelurahan k ON k.id = t.kelurahan_id
    ORDER BY t.kode_titik
  `;
  const fc = {
    type: 'FeatureCollection',
    features: rows.map(r => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [Number(r.longitude), Number(r.latitude)] },
      properties: r
    }))
  };
  fs.writeFileSync('database/titik_survei_bersih.geojson', JSON.stringify(fc, null, 2));
  console.log('Berhasil ekspor database/titik_survei_bersih.geojson:', rows.length, 'titik.');
  await sql.end();
}

main().catch(err => { console.error(err); process.exit(1); });

