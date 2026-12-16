import { NextResponse } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export async function GET() {
  try {
    const file = await readFile(path.join(process.cwd(), 'public', 'data', 'survei-clean.json'), 'utf8');
    return new NextResponse(file, { headers: { 'Content-Type': 'application/geo+json' } });
  } catch {
    return NextResponse.json({ error: 'Data survei belum tersedia' }, { status: 404 });
  }
}
