const postgres = require('postgres');
const fs = require('fs');
const path = require('path');
for (const line of fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8').split(/\r?\n/)) { const m=line.match(/^([^=]+)=(.*)$/); if(m) process.env[m[1]]=m[2]; }
const sql=postgres(process.env.DATABASE_URL);
const rows=[
 ['LO1',3,4,2,3],['LO2',4,2,3,3],['LO3',3,2,2,2.33],['LO4',3,2,3,2.67],['LO5',4,3,5,4],
 ['LO6',3,2,3,2.67],['LO7',4,3,4,3.67],['LO8',4,2,4,3.33],['LO9',3,3,3,3],['LO10',3,4,4,3.67],
 ['LO11',5,4,4,4.33],['LO12',4,1,4,3],['LO13',4,3,3,3.33],['LO14',3,4,4,3.67],['LO15',3,3,5,3.67]
];
const cls=(n)=>n>=4?'tinggi':n>=3?'sedang':'rendah';
async function main(){try{
 await sql`CREATE TABLE IF NOT EXISTS validasi_ringkasan_sintetis (id bigserial primary key, metrik varchar(80), nilai double precision, satuan varchar(30), status_data varchar(20) default 'SINTETIS', created_at timestamptz default now())`;
 await sql`DELETE FROM validasi_lokasi WHERE komentar LIKE 'SINTETIS%'`;
 await sql`DELETE FROM validasi_ringkasan_sintetis`;
 const people=await sql`SELECT id FROM narasumber WHERE nama LIKE 'Dummy %' ORDER BY id LIMIT 3`;
 if(people.length<3) throw Error('Tiga narasumber dummy tidak ditemukan');
 for(let i=0;i<rows.length;i++){
  const [lokasi,n1,n2,n3,avg]=rows[i];
  const [wp]=await sql`SELECT h.id, r.rank FROM hasil_weighted_product h JOIN sel_raster s ON s.id=h.sel_raster_id JOIN ranking_titik r ON r.id_titik=s.baris WHERE r.rank=${i+1} ORDER BY h.id DESC LIMIT 1`;
  if(!wp) continue;
  for(const [person,score] of [[people[0],n1],[people[1],n2],[people[2],n3]]) await sql`INSERT INTO validasi_lokasi (hasil_wp_id,narasumber_id,ranking_sistem,skor_ahli,kesesuaian_ahli,is_match,komentar) VALUES (${wp.id},${person.id},${i+1},${Math.round(score)},${cls(score)},${cls(score)==='tinggi'},${'SINTETIS - hasil validasi dari input pengguna'})`;
 }
 const metrics={akurasi_N1:47,akurasi_N2:27,akurasi_N3:53,akurasi_rata2:13,akurasi_mayoritas:47,spearman_rho:0.611,spearman_p:0.0156,kendall_w:0.372,ambang_tinggi:4,n_lokasi:15};
 for(const [metrik,nilai] of Object.entries(metrics)) await sql`INSERT INTO validasi_ringkasan_sintetis (metrik,nilai,satuan) VALUES (${metrik},${nilai},${metrik.includes('akurasi')?'persen':''})`;
 console.log('Validasi 15 lokasi, 45 penilaian, ringkasan tersimpan.');
}finally{await sql.end()}}main().catch(e=>{console.error(e);process.exitCode=1});
