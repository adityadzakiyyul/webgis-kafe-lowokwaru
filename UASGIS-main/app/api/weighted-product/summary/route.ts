import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function GET() {
  try {
    const results = await sql`
      SELECT 
        hwp.kelas_kesesuaian,
        hwp.label_kesesuaian,
        COUNT(*) as jumlah,
        MIN(hwp.vektor_v) as skor_min,
        MAX(hwp.vektor_v) as skor_max,
        AVG(hwp.vektor_v) as skor_avg
      FROM hasil_weighted_product hwp
      WHERE hwp.jenis_bobot_digunakan = 'ahp'
      GROUP BY hwp.kelas_kesesuaian, hwp.label_kesesuaian
      ORDER BY hwp.kelas_kesesuaian DESC
    `;

    return NextResponse.json({
      success: true,
      data: results,
    });
  } catch (error) {
    console.error('API WP summary error:', error);
    return NextResponse.json(
      { error: 'Gagal mengambil hasil Weighted Product' },
      { status: 500 }
    );
  }
}
