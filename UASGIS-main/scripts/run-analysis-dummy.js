const postgres = require('postgres');
const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env.local');
fs.readFileSync(envPath, 'utf8').split('\n').forEach((line) => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) process.env[match[1]] = match[2];
});
const sql = postgres(process.env.DATABASE_URL);

const baseWeights = [0.25, 0.20, 0.18, 0.15, 0.12, 0.10];
const saaty = (value) => Math.max(0.111, Math.min(9, value));
const sum = (values) => values.reduce((a, b) => a + b, 0);
const normalize = (values) => {
  const total = sum(values);
  return values.map((value) => value / total);
};
const ri = { 1: 0, 2: 0, 3: 0.58, 4: 0.9, 5: 1.12, 6: 1.24 };

function ahpWeights(matrix) {
  const geometric = matrix.map((row) => Math.pow(row.reduce((a, b) => a * b, 1), 1 / row.length));
  const weights = normalize(geometric);
  const columnSums = matrix[0].map((_, column) => sum(matrix.map((row) => row[column])));
  const lambda = sum(columnSums.map((columnSum, i) => columnSum * weights[i]));
  const ci = (lambda - matrix.length) / (matrix.length - 1);
  return { weights, cr: ci / ri[matrix.length] };
}

function createMatrix(weights) {
  return weights.map((weight) => weights.map((other) => saaty(weight / other)));
}

async function insertWeightSet({ name, type, identifier, narasumberId, weights, cr, note }) {
  const [set] = await sql`
    INSERT INTO bobot_set (nama_set, jenis_bobot, identifier, narasumber_id, consistency_ratio, keterangan)
    VALUES (${name}, ${type}, ${identifier || null}, ${narasumberId || null}, ${cr || null}, ${note})
    RETURNING id
  `;
  const criteria = await sql`SELECT id, urutan FROM kriteria WHERE is_active = true ORDER BY urutan`;
  for (let i = 0; i < criteria.length; i++) {
    await sql`
      INSERT INTO bobot_kriteria (bobot_set_id, kriteria_id, bobot)
      VALUES (${set.id}, ${criteria[i].id}, ${weights[i]})
    `;
  }
  return set.id;
}

async function main() {
  try {
    // Idempotent rerun: remove outputs produced by this script.
    await sql`DELETE FROM bobot_set WHERE nama_set LIKE 'Dummy %'`;
    await sql`DELETE FROM narasumber WHERE nama LIKE 'Dummy %'`;

    const narasumber = [];
    for (const [i, name] of ['Dummy Narasumber 1', 'Dummy Narasumber 2', 'Dummy Narasumber 3'].entries()) {
      const [person] = await sql`
        INSERT INTO narasumber (nama, jabatan, institusi, keahlian)
        VALUES (${name}, 'Narasumber simulasi', 'Data dummy untuk pengujian', 'Analisis spasial')
        RETURNING id
      `;
      const weights = normalize(baseWeights.map((weight, index) => weight * [1, 1.04, 0.96][i] * (index === i ? 1.08 : 1)));
      const matrix = createMatrix(weights);
      const result = ahpWeights(matrix);
      const setId = await insertWeightSet({
        name: `Dummy AHP Narasumber ${i + 1}`,
        type: 'ahp',
        narasumberId: person.id,
        weights: result.weights,
        cr: result.cr,
        note: 'Bobot simulasi/dummy untuk demonstrasi metode AHP; bukan hasil wawancara nyata.',
      });
      narasumber.push({ id: person.id, setId, weights: result.weights, cr: result.cr });
    }

    const averageAHP = normalize(baseWeights);
    const ahpSetId = await insertWeightSet({
      name: 'Dummy AHP Gabungan', type: 'ahp', weights: averageAHP, cr: 0,
      note: 'Rata-rata bobot simulasi tiga narasumber dummy.',
    });

    const criteria = await sql`SELECT id, kode_kriteria, jenis_kriteria FROM kriteria WHERE is_active = true ORDER BY urutan`;
    const points = await sql`
      SELECT t.id, t.kode_titik, p.kriteria_id, p.nilai_mentah
      FROM titik_survei t JOIN penilaian_survei p ON p.titik_survei_id = t.id
      ORDER BY t.id, p.kriteria_id
    `;
    const byPoint = new Map();
    for (const row of points) {
      if (!byPoint.has(row.id)) byPoint.set(row.id, {});
      byPoint.get(row.id)[row.kriteria_id] = Number(row.nilai_mentah);
    }

    // Entropy weights from the dummy attribute table.
    const entropyWeights = criteria.map((criterion) => {
      const values = [...byPoint.values()].map((point) => point[criterion.id]);
      const total = sum(values);
      const entropy = -values.reduce((acc, value) => {
        const p = value / total;
        return acc + (p ? p * Math.log(p) : 0);
      }, 0) / Math.log(values.length);
      return 1 - entropy;
    });
    const entropySetId = await insertWeightSet({
      name: 'Dummy Entropy', type: 'entropy', weights: normalize(entropyWeights),
      note: 'Bobot entropy dihitung dari nilai atribut dummy.',
    });

    const personalSets = [];
    for (const nim of ['230605110074', '230605110125', '230605110187', '230605110190']) {
      personalSets.push(await insertWeightSet({
        name: `Dummy Personal ${nim}`, type: 'personal', identifier: nim,
        weights: normalize(baseWeights.map((weight, index) => weight * (index === 0 ? 1.1 : 1))),
        note: 'Bobot personal simulasi berdasarkan NIM; bukan preferensi nyata.',
      }));
    }

    // Use survey points as analysis cells. This keeps WP usable before raster is available.
    const [extent] = await sql`SELECT ST_Envelope(ST_Extent(geom)) AS geom FROM titik_survei`;
    const [raster] = await sql`
      INSERT INTO raster_metadata (nama_raster, deskripsi, path_file, resolusi_m, jumlah_baris, jumlah_kolom, extent, srid)
      VALUES ('Dummy Grid Titik Survei', 'Sel analisis sementara berbasis titik survei', 'dummy://titik-survei', 10, ${byPoint.size}, 1,
        ${extent.geom}, '32749')
      RETURNING id
    `;

    const cells = [];
    for (const point of await sql`SELECT id, geom, latitude, longitude FROM titik_survei ORDER BY id`) {
      const [cell] = await sql`
        INSERT INTO sel_raster (raster_metadata_id, baris, kolom, geom, centroid_x, centroid_y)
        SELECT ${raster.id}, ${point.id}, 1, ST_Buffer(geom, 5), ST_X(ST_Centroid(geom)), ST_Y(ST_Centroid(geom))
        FROM titik_survei WHERE id = ${point.id}
        RETURNING id
      `;
      cells.push({ ...point, cellId: cell.id });
    }

    const valuesByPoint = new Map([...byPoint.entries()]);
    const weights = averageAHP;
    const rawScores = cells.map((cell) => {
      const values = criteria.map((criterion) => valuesByPoint.get(cell.id)[criterion.id]);
      const mins = criteria.map((criterion, i) => Math.min(...[...byPoint.values()].map((p) => p[criterion.id])));
      const maxs = criteria.map((criterion, i) => Math.max(...[...byPoint.values()].map((p) => p[criterion.id])));
      const normalized = values.map((value, i) => {
        const range = maxs[i] - mins[i] || 1;
        return criteria[i].jenis_kriteria === 'benefit' ? (value - mins[i]) / range + 0.01 : (maxs[i] - value) / range + 0.01;
      });
      const S = Math.exp(sum(normalized.map((value, i) => weights[i] * Math.log(value))));
      return { cell, S };
    });
    const totalS = sum(rawScores.map((row) => row.S));
    const ordered = rawScores.map((row) => ({ ...row, V: row.S / totalS })).sort((a, b) => a.V - b.V);

    for (let i = 0; i < ordered.length; i++) {
      const row = ordered[i];
      const kelas = Math.min(5, Math.floor((i / ordered.length) * 5) + 1);
      const label = ['sangat_rendah', 'rendah', 'sedang', 'tinggi', 'sangat_tinggi'][kelas - 1];
      await sql`
        INSERT INTO hasil_weighted_product (sel_raster_id, bobot_set_id, jenis_bobot_digunakan, vektor_s, vektor_v, kelas_kesesuaian, label_kesesuaian)
        VALUES (${row.cell.cellId}, ${ahpSetId}, 'ahp', ${row.S}, ${row.V}, ${kelas}, ${label})
      `;
    }

    console.log(`✓ 3 AHP, 1 entropy, 4 personal sets`);
    console.log(`✓ ${ordered.length} hasil Weighted Product`);
    console.log(`✓ CR AHP: ${narasumber.map((item) => item.cr.toFixed(4)).join(', ')}`);
    console.log('Catatan: seluruh bobot dan atribut bertanda dummy untuk laporan sementara.');
  } finally {
    await sql.end();
  }
}

main().catch((error) => { console.error('Analisis gagal:', error); process.exitCode = 1; });
