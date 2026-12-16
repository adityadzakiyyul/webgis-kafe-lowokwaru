import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
export async function GET(){try{return NextResponse.json(await sql`SELECT rank,id_titik,kode_titik,kelurahan,c1,c2,c3,c4,c5,c6,s,v,kelas,nim_surveyor,sumber_data FROM ranking_titik WHERE sumber_data='SINTETIS' ORDER BY rank`)}catch{return NextResponse.json({error:'Ranking sintetis belum tersedia'},{status:500})}}
