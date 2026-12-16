# Rancangan Backend dan API

## Arsitektur Backend: Next.js Route Handlers (Rekomendasi)

Menggunakan Next.js App Router dengan API Routes di folder `/app/api`.

### Keuntungan Pendekatan Ini:
- **Single codebase**: Frontend dan backend dalam satu project
- **Type-safe**: Share TypeScript types antara client dan server
- **Deployment sederhana**: Deploy sekali ke Vercel/hosting lain
- **Hot reload**: Development lebih cepat
- **Built-in**: Tidak perlu setup server terpisah

---

## Struktur API Endpoints

### Base URL
```
Development: http://localhost:3000/api
Production: https://your-domain.com/api
```

### Endpoint Groups

```
/api
├── /geografis
│   ├── /kecamatan         GET
│   ├── /kelurahan         GET, GET/:id
│   ├── /jalan             GET
│   ├── /poi               GET, POST, GET/:id, PUT/:id, DELETE/:id
│   └── /tutupan-lahan     GET
│
├── /survei
│   ├── /titik             GET, POST, GET/:id, PUT/:id, DELETE/:id
│   ├── /foto              POST, DELETE/:id
│   ├── /penilaian         GET, POST, PUT/:id
│   └── /surveyor          GET, POST
│
├── /kriteria
│   ├── /                  GET, POST, PUT/:id
│   ├── /bobot             GET, POST
│   └── /ahp               GET, POST
│
├── /analisis
│   ├── /weighted-product  POST, GET
│   ├── /sensitivitas      GET
│   ├── /morans-i          GET, POST
│   ├── /lisa              GET, POST
│   └── /pca               GET, POST
│
├── /validasi
│   ├── /lokasi            GET, POST
│   └── /hasil             GET
│
├── /masukan
│   ├── /                  GET, POST
│   └── /:id               GET, PUT
│
└── /dashboard
    └── /stats             GET
```

---

## Detail Endpoints

### 1. Geografis

#### `GET /api/geografis/kelurahan`
Mengambil semua kelurahan dengan batas administrasi.

**Query Parameters:**
- `format=geojson` (default: json)
- `include_stats=true` (sertakan jumlah POI, titik survei)

**Response (GeoJSON):**
```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "id": 1,
      "geometry": {
        "type": "MultiPolygon",
        "coordinates": [...]
      },
      "properties": {
        "nama": "Sumbersari",
        "kode_wilayah": "3573010001",
        "luas_km2": 4.55,
        "jumlah_poi": 45,
        "jumlah_titik_survei": 12
      }
    }
  ]
}
```

#### `GET /api/geografis/kelurahan/:id`
Detail satu kelurahan.

**Response:**
```json
{
  "id": 1,
  "nama": "Sumbersari",
  "kode_wilayah": "3573010001",
  "luas_km2": 4.55,
  "geojson": {...},
  "statistik": {
    "jumlah_poi": 45,
    "jumlah_titik_survei": 12,
    "kepadatan_penduduk": 8500
  }
}
```

#### `GET /api/geografis/poi`
Mengambil Point of Interest.

**Query Parameters:**
- `kelurahan_id=1`
- `kategori=kampus`
- `radius=500` (meter, requires lat & lon)
- `lat=-7.9553`
- `lon=112.6145`
- `format=geojson`

**Response (GeoJSON):**
```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "id": 1,
      "geometry": {
        "type": "Point",
        "coordinates": [112.6145, -7.9553]
      },
      "properties": {
        "nama": "Universitas Brawijaya",
        "kategori": "kampus",
        "alamat": "Jl. Veteran, Malang",
        "kelurahan": "Ketawanggede"
      }
    }
  ]
}
```

#### `POST /api/geografis/poi`
Tambah POI baru.

**Request Body:**
```json
{
  "nama": "Warung Makan Pak Haji",
  "kategori": "warung",
  "alamat": "Jl. Sumbersari No. 10",
  "kelurahan_id": 1,
  "latitude": -7.9553,
  "longitude": 112.6145,
  "deskripsi": "Warung makan murah untuk mahasiswa"
}
```

---

### 2. Survei

#### `GET /api/survei/titik`
Mengambil titik survei.

**Query Parameters:**
- `kelurahan_id=1`
- `surveyor_id=1`
- `status=validated`
- `tanggal_dari=2024-01-01`
- `tanggal_sampai=2024-12-31`
- `format=geojson`
- `include_penilaian=true`

**Response (GeoJSON dengan penilaian):**
```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "id": 1,
      "geometry": {
        "type": "Point",
        "coordinates": [112.6145, -7.9553]
      },
      "properties": {
        "kode_titik": "TS001",
        "kelurahan": "Sumbersari",
        "surveyor": "Ahmad Zaki",
        "nim": "123456789",
        "tanggal_survei": "2024-10-15",
        "status": "validated",
        "penilaian": {
          "K1": 8.5,
          "K2": 7.2,
          "K3": 9.0,
          "K4": 6.5,
          "K5": 8.0
        },
        "jumlah_foto": 3
      }
    }
  ]
}
```

#### `POST /api/survei/titik`
Tambah titik survei baru.

**Request Body:**
```json
{
  "kode_titik": "TS101",
  "surveyor_id": 1,
  "kelurahan_id": 5,
  "latitude": -7.9553,
  "longitude": 112.6145,
  "elevasi_m": 450,
  "tanggal_survei": "2024-12-01",
  "waktu_survei": "10:30:00",
  "catatan": "Lokasi strategis dekat kampus",
  "penilaian": [
    {"kriteria_id": 1, "nilai_mentah": 8.5},
    {"kriteria_id": 2, "nilai_mentah": 7.2}
  ]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 101,
    "kode_titik": "TS101",
    "geojson": {...}
  },
  "message": "Titik survei berhasil ditambahkan"
}
```

#### `POST /api/survei/foto`
Upload foto survei.

**Request (multipart/form-data):**
```
foto: File
titik_survei_id: 101
deskripsi: "Foto depan lokasi"
urutan: 1
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "nama_file": "TS101_foto1_20241201.jpg",
    "path_file": "/uploads/survei/TS101_foto1_20241201.jpg",
    "url": "https://your-domain.com/uploads/survei/TS101_foto1_20241201.jpg"
  }
}
```

---

### 3. Kriteria dan Bobot

#### `GET /api/kriteria`
Daftar kriteria aktif.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "kode_kriteria": "K1",
      "nama_kriteria": "Jarak ke Kampus",
      "jenis_kriteria": "cost",
      "satuan": "meter",
      "is_active": true
    },
    {
      "id": 2,
      "kode_kriteria": "K2",
      "nama_kriteria": "Kepadatan POI",
      "jenis_kriteria": "benefit",
      "satuan": "jumlah",
      "is_active": true
    }
  ]
}
```

#### `GET /api/kriteria/bobot`
Ambil bobot kriteria.

**Query Parameters:**
- `jenis=ahp|entropy|personal`
- `identifier=123456` (NIM untuk personal)
- `narasumber_id=1` (untuk AHP spesifik)

**Response:**
```json
{
  "success": true,
  "data": {
    "jenis_bobot": "ahp",
    "narasumber": "Dr. Bambang, S.T., M.T.",
    "consistency_ratio": 0.08,
    "bobot": [
      {"kriteria_id": 1, "kode": "K1", "nama": "Jarak ke Kampus", "bobot": 0.35},
      {"kriteria_id": 2, "kode": "K2", "nama": "Kepadatan POI", "bobot": 0.25},
      {"kriteria_id": 3, "kode": "K3", "nama": "Jarak ke Jalan", "bobot": 0.20},
      {"kriteria_id": 4, "kode": "K4", "nama": "Tutupan Lahan", "bobot": 0.12},
      {"kriteria_id": 5, "kode": "K5", "nama": "Kepadatan Penduduk", "bobot": 0.08}
    ]
  }
}
```

#### `POST /api/kriteria/ahp`
Hitung bobot AHP dari matriks perbandingan.

**Request Body:**
```json
{
  "narasumber_id": 1,
  "perbandingan": [
    {"kriteria_1_id": 1, "kriteria_2_id": 2, "nilai": 3},
    {"kriteria_1_id": 1, "kriteria_2_id": 3, "nilai": 5},
    {"kriteria_1_id": 2, "kriteria_2_id": 3, "nilai": 2}
  ]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "bobot": [...],
    "consistency_ratio": 0.08,
    "is_consistent": true
  }
}
```

---

### 4. Analisis

#### `POST /api/analisis/weighted-product`
Jalankan analisis Weighted Product.

**Request Body:**
```json
{
  "jenis_bobot": "ahp",
  "bobot_set_id": 1,
  "identifier": null,
  "raster_metadata_id": 1
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "jumlah_sel_dianalisis": 5000,
    "distribusi_kelas": {
      "sangat_rendah": 450,
      "rendah": 1200,
      "sedang": 2100,
      "tinggi": 1000,
      "sangat_tinggi": 250
    },
    "geojson_url": "/api/analisis/weighted-product/hasil/1/geojson",
    "tanggal_analisis": "2024-12-01"
  },
  "message": "Analisis Weighted Product selesai"
}
```

#### `GET /api/analisis/weighted-product`
Ambil hasil analisis WP.

**Query Parameters:**
- `jenis_bobot=ahp`
- `identifier=123456`
- `kelas_min=4` (filter kelas kesesuaian >= 4)
- `format=geojson`
- `limit=100`

**Response (top locations):**
```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "geometry": {
        "type": "Polygon",
        "coordinates": [...]
      },
      "properties": {
        "vektor_v": 0.0234,
        "kelas_kesesuaian": 5,
        "label_kesesuaian": "sangat_tinggi",
        "kriteria": {
          "K1": 8.5,
          "K2": 9.0,
          "K3": 7.8
        }
      }
    }
  ]
}
```

#### `GET /api/analisis/sensitivitas`
Hasil uji sensitivitas.

**Query Parameters:**
- `hasil_wp_id=1`

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "kriteria": "K1 - Jarak ke Kampus",
      "perubahan_bobot": 10,
      "kelas_awal": 4,
      "kelas_baru": 5,
      "is_changed": true
    }
  ]
}
```

---

### 5. Dashboard

#### `GET /api/dashboard/stats`
Statistik untuk dashboard.

**Response:**
```json
{
  "success": true,
  "data": {
    "total_kelurahan": 12,
    "total_titik_survei": 108,
    "total_poi": 234,
    "total_surveyor": 5,
    "distribusi_kesesuaian": {
      "sangat_tinggi": 45,
      "tinggi": 120,
      "sedang": 350,
      "rendah": 200,
      "sangat_rendah": 85
    },
    "kelurahan_terbaik": [
      {"nama": "Sumbersari", "rata_rata_kesesuaian": 4.2},
      {"nama": "Lowokwaru", "rata_rata_kesesuaian": 4.0}
    ],
    "last_updated": "2024-12-01T10:30:00Z"
  }
}
```

---

### 6. Masukan Masyarakat

#### `POST /api/masukan`
Kirim masukan baru.

**Request Body:**
```json
{
  "nama_pengirim": "Andi Wijaya",
  "email": "andi@example.com",
  "no_telepon": "081234567890",
  "isi_masukan": "Mohon pertimbangkan area dekat pasar untuk lokasi kafe",
  "kategori": "saran",
  "kelurahan_id": 5,
  "latitude": -7.9553,
  "longitude": 112.6145
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 10,
    "status": "baru",
    "waktu_kirim": "2024-12-01T10:30:00Z"
  },
  "message": "Masukan berhasil dikirim. Terima kasih!"
}
```

---

## Implementasi Backend di Next.js

### File Structure
```
app/
├── api/
│   ├── geografis/
│   │   ├── kelurahan/
│   │   │   ├── route.ts            # GET all
│   │   │   └── [id]/
│   │   │       └── route.ts        # GET by id
│   │   ├── poi/
│   │   │   ├── route.ts            # GET, POST
│   │   │   └── [id]/
│   │   │       └── route.ts        # GET, PUT, DELETE
│   │   └── jalan/
│   │       └── route.ts
│   │
│   ├── survei/
│   │   ├── titik/
│   │   │   ├── route.ts
│   │   │   └── [id]/route.ts
│   │   └── foto/
│   │       └── route.ts
│   │
│   └── dashboard/
│       └── stats/
│           └── route.ts
```

### Contoh Implementasi: `app/api/geografis/kelurahan/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getKelurahanGeoJSON } from '@/lib/database/queries';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const format = searchParams.get('format') || 'geojson';
    const includeStats = searchParams.get('include_stats') === 'true';

    const data = await getKelurahanGeoJSON(includeStats);

    return NextResponse.json(data, {
      status: 200,
      headers: {
        'Content-Type': 'application/geo+json',
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch (error) {
    console.error('Error fetching kelurahan:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch kelurahan data' },
      { status: 500 }
    );
  }
}
```

### Database Query Helper: `lib/database/queries.ts`

```typescript
import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_URL!);

export async function getKelurahanGeoJSON(includeStats: boolean = false) {
  const query = `
    SELECT jsonb_build_object(
      'type', 'FeatureCollection',
      'features', jsonb_agg(feature)
    ) AS geojson
    FROM (
      SELECT jsonb_build_object(
        'type', 'Feature',
        'id', k.id,
        'geometry', ST_AsGeoJSON(k.geom)::jsonb,
        'properties', jsonb_build_object(
          'nama', k.nama,
          'kode_wilayah', k.kode_wilayah,
          'luas_km2', k.luas_km2
          ${includeStats ? `, 'jumlah_poi', (SELECT COUNT(*) FROM point_of_interest WHERE kelurahan_id = k.id)` : ''}
          ${includeStats ? `, 'jumlah_titik_survei', (SELECT COUNT(*) FROM titik_survei WHERE kelurahan_id = k.id)` : ''}
        )
      ) AS feature
      FROM kelurahan k
    ) features
  `;

  const result = await sql.unsafe(query);
  return result[0]?.geojson || { type: 'FeatureCollection', features: [] };
}
```

---

## Error Handling

### Standard Error Response
```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": {}
}
```

### Error Codes
- `VALIDATION_ERROR` - Input tidak valid
- `NOT_FOUND` - Resource tidak ditemukan
- `DATABASE_ERROR` - Error dari database
- `UNAUTHORIZED` - Tidak ada akses
- `SERVER_ERROR` - Internal server error

---

## Rate Limiting

Untuk endpoint publik (masukan warga):
- 10 requests per menit per IP
- Gunakan `@vercel/rate-limit` atau implementasi sederhana

---

## Security

- **CORS**: Whitelist domain tertentu
- **Input Validation**: Gunakan Zod untuk validasi
- **SQL Injection**: Gunakan parameterized queries
- **File Upload**: Validasi tipe file, ukuran max 5MB
- **Environment Variables**: Jangan expose credentials

---

## Performance Optimization

- **Caching**: Cache hasil analisis yang jarang berubah
- **Pagination**: Limit 100 records per request
- **Geometry Simplification**: Simplify polygon untuk zoom rendah
- **Connection Pooling**: Reuse database connections

---

shortcut: belum ada authentication/authorization, tambahkan jika sistem perlu role-based access
