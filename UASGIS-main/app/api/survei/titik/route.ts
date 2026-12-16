import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function GET() {
  try {
    const results = await sql`
      SELECT 
        ts.id,
        ts.kode_titik,
        ts.latitude,
        ts.longitude,
        ts.tanggal_survei,
        ts.status,
        s.nim,
        s.nama as surveyor_nama,
        json_agg(
          json_build_object(
            'nama_file', fs.nama_file,
            'path_file', fs.path_file
          ) ORDER BY fs.urutan
        ) FILTER (WHERE fs.id IS NOT NULL) as foto,
        (
          SELECT json_object_agg(k.kode_kriteria, ps.nilai_mentah)
          FROM penilaian_survei ps
          JOIN kriteria k ON k.id = ps.kriteria_id
          WHERE ps.titik_survei_id = ts.id
        ) as nilai_kriteria,
        hwp.kelas_kesesuaian,
        hwp.label_kesesuaian,
        hwp.vektor_v
      FROM titik_survei ts
      JOIN surveyor s ON s.id = ts.surveyor_id
      LEFT JOIN foto_survei fs ON fs.titik_survei_id = ts.id
      LEFT JOIN sel_raster sr ON sr.baris = ts.id
      LEFT JOIN hasil_weighted_product hwp ON hwp.sel_raster_id = sr.id
      WHERE ts.status = 'validated'
      GROUP BY ts.id, s.nim, s.nama, hwp.kelas_kesesuaian, hwp.label_kesesuaian, hwp.vektor_v
      ORDER BY ts.id
    `;

    const features = results.map((row) => ({
      type: 'Feature',
      properties: {
        id: row.id,
        kode_titik: row.kode_titik,
        surveyor: row.surveyor_nama,
        nim: row.nim,
        tanggal: row.tanggal_survei,
        status: row.status,
        foto: row.foto || [],
        kriteria: row.nilai_kriteria || {},
        kelas_kesesuaian: row.kelas_kesesuaian,
        label_kesesuaian: row.label_kesesuaian,
        skor_wp: row.vektor_v,
      },
      geometry: {
        type: 'Point',
        coordinates: [row.longitude, row.latitude],
      },
    }));

    return NextResponse.json({
      type: 'FeatureCollection',
      features,
    });
  } catch (error) {
    console.error('API survei error:', error);
    return NextResponse.json(
      { error: 'Gagal mengambil data survei dari database' },
      { status: 500 }
    );
  }
}
