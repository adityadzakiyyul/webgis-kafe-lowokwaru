import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function GET() {
  try {
    const [result] = await sql`
      SELECT jsonb_build_object(
        'type', 'FeatureCollection',
        'features', COALESCE(jsonb_agg(feature ORDER BY nama), '[]'::jsonb)
      ) AS geojson
      FROM (
        SELECT k.nama,
          jsonb_build_object(
            'type', 'Feature', 'id', k.id,
            'geometry', ST_AsGeoJSON(ST_Transform(k.geom, 4326))::jsonb,
            'properties', jsonb_build_object(
              'id', k.id, 'nama', k.nama, 'kode_wilayah', k.kode_wilayah,
              'luas_km2', k.luas_km2
            )
          ) AS feature
        FROM kelurahan k
      ) features
    `;
    return new NextResponse(result.geojson, { headers: { 'Content-Type': 'application/geo+json' } });
  } catch (error) {
    console.error('Kelurahan query failed:', error);
    return NextResponse.json({ error: 'Gagal mengambil data kelurahan' }, { status: 500 });
  }
}
