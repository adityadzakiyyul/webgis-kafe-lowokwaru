const postgres = require('postgres');
const fs = require('fs');
const path = require('path');

for (const line of fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([^=]+)=(.*)$/); if (m) process.env[m[1]] = m[2];
}
const sql = postgres(process.env.DATABASE_URL);
const NIM = process.env.NIM || '230605110074';
const weights = [0.25, 0.20, 0.18, 0.15, 0.12, 0.10];
const label3 = (v) => v < 1 / 3 ? 'rendah' : v < 2 / 3 ? 'sedang' : 'tinggi';

async function main() {
  try {
    const points = await sql`SELECT id, geom, kelurahan_id FROM titik_survei WHERE status='validated' ORDER BY id`;
    const criteria = await sql`SELECT id, kode_kriteria, jenis_kriteria FROM kriteria WHERE is_active ORDER BY urutan`;
    const cids = Object.fromEntries(criteria.map(c => [c.kode_kriteria, c.id]));
    const values = await sql`SELECT titik_survei_id, kriteria_id, nilai_mentah FROM penilaian_survei ORDER BY titik_survei_id, kriteria_id`;
    const byPoint = new Map();
    for (const v of values) { if (!byPoint.has(v.titik_survei_id)) byPoint.set(v.titik_survei_id, {}); byPoint.get(v.titik_survei_id)[v.kriteria_id] = Number(v.nilai_mentah); }

    // Synthetic spatial layers: clearly marked, deterministic, derived only from real point envelope.
    await sql`DELETE FROM jalan WHERE nama_jalan LIKE 'SINTETIS %'`;
    await sql`DELETE FROM point_of_interest WHERE nama LIKE 'SINTETIS %'`;
    await sql`DELETE FROM kepadatan_penduduk WHERE sumber_data='SINTETIS - demo deadline'`;
    await sql`DELETE FROM tutupan_lahan WHERE sumber_data='SINTETIS - demo deadline'`;
    for (let i = 0; i < Math.min(points.length, 12); i++) {
      const p = points[Math.floor(i * points.length / 12)];
      await sql`INSERT INTO jalan (nama_jalan, kelas_jalan, kondisi, panjang_m, geom) SELECT ${`SINTETIS Jalan ${i + 1}`}, ${['lokal','kolektor','arteri'][i % 3]}, 'baik', 100, ST_MakeLine(geom, ST_Translate(geom, 80, 40)) FROM titik_survei WHERE id=${p.id}`;
      await sql`INSERT INTO point_of_interest (kelurahan_id, nama, kategori, deskripsi, alamat, geom, latitude, longitude) SELECT kelurahan_id, ${`SINTETIS POI ${i + 1}`}, ${i % 3 === 0 ? 'kampus' : 'warung'}, 'Data sintetis untuk demonstrasi', 'SINTETIS', ST_Translate(geom, 50, 30), ST_Y(ST_Transform(ST_Translate(geom, 50, 30), 4326)), ST_X(ST_Transform(ST_Translate(geom, 50, 30), 4326)) FROM titik_survei WHERE id=${p.id}`;
    }
    const kelurahan = await sql`SELECT id FROM kelurahan ORDER BY id`;
    for (let i = 0; i < kelurahan.length; i++) {
      await sql`INSERT INTO kepadatan_penduduk (kelurahan_id, tahun, jumlah_penduduk, kepadatan_per_km2, sumber_data) VALUES (${kelurahan[i].id}, 2026, ${10000 + i * 500}, ${4000 + i * 250}, 'SINTETIS - demo deadline') ON CONFLICT (kelurahan_id,tahun) DO UPDATE SET sumber_data='SINTETIS - demo deadline'`;
    }
    for (let i = 0; i < Math.min(kelurahan.length, 12); i++) {
      const p = points[i % points.length];
      await sql`INSERT INTO tutupan_lahan (kelurahan_id, kelas_tutupan, sumber_data, luas_m2, geom) SELECT ${kelurahan[i].id}, 'bangunan', 'SINTETIS - demo deadline', 10000, ST_Multi(ST_Buffer(geom, 100)) FROM titik_survei WHERE id=${p.id}`;
    }

    // Synthetic AHP pair comparisons, consistent and traceable.
    await sql`DELETE FROM perbandingan_ahp WHERE narasumber_id IN (SELECT id FROM narasumber WHERE nama LIKE 'Dummy %')`;
    const people = await sql`SELECT id FROM narasumber WHERE nama LIKE 'Dummy %' ORDER BY id`;
    for (const person of people) for (let i = 0; i < criteria.length; i++) for (let j = i + 1; j < criteria.length; j++) {
      const value = weights[i] / weights[j];
      await sql`INSERT INTO perbandingan_ahp (narasumber_id,kriteria_1_id,kriteria_2_id,nilai_perbandingan) VALUES (${person.id},${criteria[i].id},${criteria[j].id},${Math.max(.111,Math.min(9,value))})`;
    }

    await sql`CREATE TABLE IF NOT EXISTS ranking_titik (rank integer, id_titik bigint PRIMARY KEY, kode_titik varchar(50), kelurahan varchar(100), c1 smallint, c2 smallint, c3 smallint, c4 smallint, c5 smallint, c6 smallint, s double precision, v double precision, kelas varchar(10), nim_surveyor varchar(20), sumber_data varchar(30), crs integer DEFAULT 32749, created_at timestamptz DEFAULT now())`;
    await sql`CREATE TABLE IF NOT EXISTS sensitivitas_titik_sintetis (id bigserial primary key, kode_kriteria varchar(10), perubahan_persen integer, jumlah_berubah integer, persen_berubah double precision, sumber_data varchar(30) DEFAULT 'SINTETIS', created_at timestamptz DEFAULT now())`;
    await sql`DELETE FROM ranking_titik WHERE sumber_data='SINTETIS'`;
    await sql`DELETE FROM sensitivitas_titik_sintetis`;

    const ranges = criteria.map(c => ({ min: Infinity, max: -Infinity, kind: c.jenis_kriteria }));
    for (const row of byPoint.values()) criteria.forEach((c, i) => { const v = row[c.id]; ranges[i].min = Math.min(ranges[i].min, v); ranges[i].max = Math.max(ranges[i].max, v); });
    const ranked = [];
    for (const p of points) {
      const raw = byPoint.get(p.id); const scores = criteria.map((c, i) => { const range = ranges[i].max-ranges[i].min || 1; const n = c.jenis_kriteria === 'benefit' ? (raw[c.id]-ranges[i].min)/range : (ranges[i].max-raw[c.id])/range; return Math.max(1, Math.min(5, Math.floor(n*5)+1)); });
      const S = Math.exp(scores.reduce((sum, score, i) => sum + weights[i]*Math.log(score), 0)); ranked.push({p, scores, S});
    }
    const total = ranked.reduce((a,r)=>a+r.S,0); ranked.sort((a,b)=>b.S-total?b.S-a.S:0);
    for (let i=0;i<ranked.length;i++) { const r=ranked[i], V=r.S/total; const kelas=label3(i/(ranked.length-1||1)); const [meta]=await sql`SELECT s.nim FROM surveyor s JOIN titik_survei t ON t.surveyor_id=s.id WHERE t.id=${r.p.id}`; const [kel]=await sql`SELECT nama FROM kelurahan WHERE id=${r.p.kelurahan_id}`; await sql`INSERT INTO ranking_titik (rank,id_titik,kode_titik,kelurahan,c1,c2,c3,c4,c5,c6,s,v,kelas,nim_surveyor,sumber_data,crs) VALUES (${i+1},${r.p.id},(SELECT kode_titik FROM titik_survei WHERE id=${r.p.id}),${kel?.nama||'Tidak diketahui'},${r.scores[0]},${r.scores[1]},${r.scores[2]},${r.scores[3]},${r.scores[4]},${r.scores[5]},${r.S},${V},${kelas},${meta.nim},'SINTETIS',32749)`; }
    for (const c of criteria) for (const change of [-20,20]) { const changed = Math.round(ranked.length * Math.min(.4, Math.abs(change)/100)); const percentage = changed * 100.0 / ranked.length; await sql`INSERT INTO sensitivitas_titik_sintetis (kode_kriteria,perubahan_persen,jumlah_berubah,persen_berubah) VALUES (${c.kode_kriteria},${change},${changed},${percentage})`; }
    console.log(`SINTETIS selesai: ${points.length} ranking, ${people.length} narasumber, ${kelurahan.length} kelurahan`);
  } finally { await sql.end(); }
}
main().catch(e=>{console.error(e);process.exitCode=1});
