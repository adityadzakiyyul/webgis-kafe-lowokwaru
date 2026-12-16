import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import postgres from 'postgres';

// Database connection
const sql = postgres(process.env.DATABASE_URL!, {
  max: 10,
  idle_timeout: 20,
  connect_timeout: 10,
});

// Validation schema
const QuerySchema = z.object({
  kelurahan_id: z.string().optional(),
  kategori: z.string().optional(),
  radius: z.string().optional(),
  lat: z.string().optional(),
  lon: z.string().optional(),
  format: z.enum(['json', 'geojson']).optional().default('geojson'),
});

/**
 * GET /api/geografis/poi
 * Mengambil Point of Interest dengan berbagai filter
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    
    // Validate query parameters
    const params = QuerySchema.safeParse({
      kelurahan_id: searchParams.get('kelurahan_id'),
      kategori: searchParams.get('kategori'),
      radius: searchParams.get('radius'),
      lat: searchParams.get('lat'),
      lon: searchParams.get('lon'),
      format: searchParams.get('format'),
    });

    if (!params.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid query parameters',
          details: params.error.issues,
        },
        { status: 400 }
      );
    }

    const { kelurahan_id, kategori, radius, lat, lon, format } = params.data;

    // Build query based on filters
    let query = `
      SELECT jsonb_build_object(
        'type', 'FeatureCollection',
        'features', COALESCE(jsonb_agg(feature), '[]'::jsonb)
      ) AS geojson
      FROM (
        SELECT jsonb_build_object(
          'type', 'Feature',
          'id', poi.id,
          'geometry', ST_AsGeoJSON(ST_Transform(poi.geom, 4326))::jsonb,
          'properties', jsonb_build_object(
            'nama', poi.nama,
            'kategori', poi.kategori,
            'alamat', poi.alamat,
            'kelurahan', k.nama
          )
        ) AS feature
        FROM point_of_interest poi
        JOIN kelurahan k ON poi.kelurahan_id = k.id
        WHERE 1=1
    `;

    const queryParams: any[] = [];
    let paramIndex = 1;

    // Filter by kelurahan
    if (kelurahan_id) {
      query += ` AND poi.kelurahan_id = $${paramIndex}`;
      queryParams.push(parseInt(kelurahan_id));
      paramIndex++;
    }

    // Filter by kategori
    if (kategori) {
      query += ` AND poi.kategori = $${paramIndex}`;
      queryParams.push(kategori);
      paramIndex++;
    }

    // Radius search
    if (radius && lat && lon) {
      query += ` AND ST_DWithin(
        poi.geom,
        ST_Transform(ST_SetSRID(ST_MakePoint($${paramIndex}, $${paramIndex + 1}), 4326), 32749),
        $${paramIndex + 2}
      )`;
      queryParams.push(parseFloat(lon), parseFloat(lat), parseFloat(radius));
      paramIndex += 3;
    }

    query += `
        ORDER BY poi.nama
      ) features
    `;

    // Execute query
    const result = await sql.unsafe(query, queryParams);
    const data = result[0]?.geojson || {
      type: 'FeatureCollection',
      features: [],
    };

    return NextResponse.json(data, {
      status: 200,
      headers: {
        'Content-Type': 'application/geo+json',
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch (error) {
    console.error('Error fetching POI:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch POI data',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/geografis/poi
 * Tambah POI baru
 */
const CreatePOISchema = z.object({
  nama: z.string().min(1, 'Nama wajib diisi'),
  kategori: z.string().min(1, 'Kategori wajib diisi'),
  alamat: z.string().min(1, 'Alamat wajib diisi'),
  kelurahan_id: z.number().int().positive(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  deskripsi: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate input
    const validated = CreatePOISchema.safeParse(body);
    
    if (!validated.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Validation failed',
          details: validated.error.issues,
        },
        { status: 400 }
      );
    }

    const { nama, kategori, alamat, kelurahan_id, latitude, longitude, deskripsi } =
      validated.data;

    // Insert POI
    const result = await sql`
      INSERT INTO point_of_interest (
        kelurahan_id,
        nama,
        kategori,
        deskripsi,
        alamat,
        latitude,
        longitude,
        geom
      ) VALUES (
        ${kelurahan_id},
        ${nama},
        ${kategori},
        ${deskripsi || null},
        ${alamat},
        ${latitude},
        ${longitude},
        ST_Transform(ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326), 32749)
      )
      RETURNING 
        id,
        nama,
        kategori,
        ST_AsGeoJSON(ST_Transform(geom, 4326))::jsonb as geometry
    `;

    return NextResponse.json(
      {
        success: true,
        data: result[0],
        message: 'POI berhasil ditambahkan',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating POI:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to create POI',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
