import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function GET() {
  try {
    const [result] = await sql<{ database: string; postgis: string }[]>`
      SELECT current_database() AS database, PostGIS_Version() AS postgis
    `;
    return NextResponse.json({ ok: true, data: result });
  } catch (error) {
    console.error('Health check failed:', error);
    return NextResponse.json({ ok: false, error: 'Database unavailable' }, { status: 503 });
  }
}
