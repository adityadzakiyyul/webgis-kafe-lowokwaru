# Rancangan UI/UX WebGIS dengan Next.js

## Tech Stack Frontend

```
Next.js 14+ (App Router)
├── TypeScript - Type safety
├── Tailwind CSS - Styling utility-first
├── shadcn/ui - Komponen UI modern
├── React Leaflet - Peta interaktif
├── Recharts - Visualisasi grafik
└── Lucide Icons - Icon set
```

## Prinsip Desain

### 1. Modern & Minimalis
- Clean interface tanpa clutter
- White space yang cukup
- Hierarchy visual yang jelas
- Konsisten dalam spacing dan typography

### 2. Responsif
- Mobile-first approach
- Breakpoints: mobile (< 768px), tablet (768px - 1024px), desktop (> 1024px)
- Adaptive layout untuk peta dan tabel

### 3. Accessibility
- Semantic HTML
- ARIA labels
- Keyboard navigation
- Color contrast ratio minimal 4.5:1

### 4. Performance
- Lazy loading untuk peta dan data besar
- Image optimization
- Code splitting
- Caching strategy

---

## Struktur Folder Next.js

```
ProjectTPS/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root layout
│   ├── page.tsx                  # Homepage/Dashboard
│   ├── globals.css               # Global styles
│   │
│   ├── dashboard/                # Dashboard utama
│   │   └── page.tsx
│   │
│   ├── webgis/                   # Peta interaktif
│   │   └── page.tsx
│   │
│   ├── survei/                   # Data survei
│   │   ├── page.tsx              # List survei
│   │   ├── [id]/                 # Detail survei
│   │   │   └── page.tsx
│   │   └── tambah/               # Form tambah survei
│   │       └── page.tsx
│   │
│   ├── analisis/                 # Hasil analisis
│   │   ├── weighted-product/
│   │   │   └── page.tsx
│   │   ├── spasial/              # Moran's I, LISA, PCA
│   │   │   └── page.tsx
│   │   └── tutupan-lahan/
│   │       └── page.tsx
│   │
│   ├── validasi/                 # Validasi lokasi
│   │   └── page.tsx
│   │
│   ├── masukan/                  # Feedback masyarakat
│   │   └── page.tsx
│   │
│   └── api/                      # API Routes (sudah dijelaskan)
│       └── ...
│
├── components/                   # Reusable components
│   ├── ui/                       # shadcn/ui components
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── dropdown-menu.tsx
│   │   ├── input.tsx
│   │   ├── select.tsx
│   │   ├── table.tsx
│   │   └── ...
│   │
│   ├── layout/                   # Layout components
│   │   ├── Navbar.tsx
│   │   ├── Sidebar.tsx
│   │   └── Footer.tsx
│   │
│   ├── maps/                     # Map components
│   │   ├── LeafletMap.tsx        # Base map component
│   │   ├── LayerControl.tsx      # Layer toggle
│   │   ├── Legend.tsx            # Map legend
│   │   ├── MarkerCluster.tsx     # Cluster markers
│   │   └── layers/               # Layer components
│   │       ├── KelurahanLayer.tsx
│   │       ├── TitikSurveiLayer.tsx
│   │       ├── POILayer.tsx
│   │       └── WPResultLayer.tsx
│   │
│   ├── charts/                   # Chart components
│   │   ├── BarChart.tsx
│   │   ├── PieChart.tsx
│   │   ├── LineChart.tsx
│   │   └── ScatterPlot.tsx
│   │
│   ├── survei/                   # Survei-specific
│   │   ├── SurveiForm.tsx
│   │   ├── SurveiTable.tsx
│   │   ├── FotoUpload.tsx
│   │   └── PenilaianForm.tsx
│   │
│   └── analisis/                 # Analysis components
│       ├── WPResultTable.tsx
│       ├── SensitivityChart.tsx
│       ├── LISAMap.tsx
│       └── ConfusionMatrix.tsx
│
├── lib/                          # Utilities
│   ├── database/
│   │   ├── queries.ts            # Database queries
│   │   └── connection.ts         # DB connection
│   │
│   ├── utils.ts                  # Utility functions
│   ├── constants.ts              # Constants
│   └── validators.ts             # Zod schemas
│
├── types/                        # TypeScript types
│   ├── geografis.ts
│   ├── survei.ts
│   ├── kriteria.ts
│   ├── analisis.ts
│   └── api.ts
│
├── hooks/                        # Custom React hooks
│   ├── useKelurahan.ts
│   ├── useTitikSurvei.ts
│   ├── useAnalisisWP.ts
│   └── useMap.ts
│
├── services/                     # API services
│   ├── geografis.service.ts
│   ├── survei.service.ts
│   ├── kriteria.service.ts
│   └── analisis.service.ts
│
├── public/                       # Static assets
│   ├── images/
│   ├── icons/
│   └── data/                     # Static GeoJSON (optional)
│
├── styles/                       # Additional styles
│   └── leaflet-custom.css
│
├── .env.local                    # Environment variables
├── next.config.js                # Next.js config
├── tailwind.config.ts            # Tailwind config
├── tsconfig.json                 # TypeScript config
└── package.json
```

---

## Halaman-Halaman Utama

### 1. Dashboard (`/dashboard`)

**Tujuan**: Ringkasan sistem dan statistik utama

**Komponen:**
- Header dengan judul dan periode data
- 4 stat cards: Total Kelurahan, Total Titik Survei, Total POI, Lokasi Kesesuaian Tinggi
- Bar chart distribusi kelas kesesuaian
- Pie chart kategori POI
- Peta ringkasan wilayah penelitian
- Tabel 10 lokasi terbaik

**Layout:**
```
┌────────────────────────────────────────────────┐
│ Dashboard - Analisis Kesesuaian Lokasi Kafe   │
├────────┬────────┬────────┬────────────────────┤
│ Total  │ Total  │ Total  │ Lokasi Kesesuaian  │
│ Kelur. │ Survei │ POI    │ Tinggi             │
│ 12     │ 108    │ 234    │ 45                 │
├────────────────┬───────────────────────────────┤
│ Bar Chart      │ Pie Chart                     │
│ Distribusi     │ Kategori POI                  │
│ Kesesuaian     │                               │
├────────────────┴───────────────────────────────┤
│ Peta Ringkasan Wilayah                         │
│                                                 │
├────────────────────────────────────────────────┤
│ Tabel 10 Lokasi Terbaik                        │
└────────────────────────────────────────────────┘
```

---

### 2. WebGIS (`/webgis`)

**Tujuan**: Peta interaktif dengan semua layer

**Fitur:**
- Fullscreen map
- Layer control (checkbox untuk setiap layer)
- Search bar untuk cari kelurahan/lokasi
- Filter dropdown
- Legend dinamis
- Popup info saat klik feature
- Radius query tool
- Transparency slider untuk layer
- Export map as PNG

**Layer:**
1. Batas Kelurahan (Polygon)
2. Jaringan Jalan (LineString)
3. Titik Survei (Point - clustered)
4. Point of Interest (Point - by kategori)
5. Tutupan Lahan (Polygon - colored)
6. Hasil Weighted Product (Raster/Grid - heatmap)

**UI Components:**
```
┌──────────────────────────────────────────────┐
│ [≡] WebGIS | [Search...] [Filter] [Export]  │
├──────────────────────────────────────────────┤
│ ┌──────┐                                     │
│ │Layer │                                     │
│ │Ctrl  │                                     │
│ │      │   ┌─────────────────────────────┐  │
│ │☑ Kel │   │                             │  │
│ │☑ Jln │   │        MAP AREA             │  │
│ │☑ POI │   │                             │  │
│ │☐ WP  │   │                             │  │
│ └──────┘   └─────────────────────────────┘  │
│            ┌─────────────────────────────┐   │
│            │ LEGEND                      │   │
│            │ ■ Sangat Tinggi            │   │
│            │ ■ Tinggi                   │   │
│            │ ■ Sedang                   │   │
│            └─────────────────────────────┘   │
└──────────────────────────────────────────────┘
```

**Interaksi:**
- Klik kelurahan → popup dengan statistik
- Klik titik survei → popup dengan foto dan nilai kriteria
- Klik POI → popup dengan nama, kategori, alamat
- Double click → zoom in
- Scroll → zoom
- Right click → context menu (measure, query radius)

---

### 3. Data Survei (`/survei`)

**Tujuan**: Lihat, tambah, edit data survei

**List View:**
- Tabel dengan kolom: Kode, Kelurahan, Surveyor, Tanggal, Status, Aksi
- Filter: Kelurahan, Surveyor, Status, Tanggal
- Search bar
- Button "Tambah Survei"
- Pagination

**Detail View (`/survei/[id]`):**
- Informasi titik survei
- Koordinat GPS
- Gallery foto (lightbox)
- Peta lokasi (small map)
- Tabel penilaian per kriteria
- Timeline (kapan dibuat, divalidasi)
- Button Edit/Delete (dengan konfirmasi)

**Form Tambah/Edit:**
- Input kode titik
- Select surveyor
- Select kelurahan atau ambil dari peta
- Input koordinat atau click on map
- Date picker tanggal survei
- Time picker
- Textarea catatan
- Upload multiple foto
- Input nilai per kriteria (dynamic form)
- Button Simpan/Batal

---

### 4. Analisis Weighted Product (`/analisis/weighted-product`)

**Tujuan**: Lihat hasil analisis WP dan sensitivitas

**Sections:**

#### A. Kriteria dan Bobot
Tabel dengan kolom:
- Kode Kriteria
- Nama Kriteria
- Jenis (Benefit/Cost)
- Bobot AHP
- Bobot Entropy
- Bobot Personal (pilih NIM)

Toggle buttons untuk switch antara jenis bobot.

#### B. Hasil Perhitungan
- Summary cards: Total Sel, Rata-rata V, Range V
- Distribusi kelas (bar chart)
- Tabel top 20 lokasi
  - Kolom: Ranking, Koordinat, Vektor S, Vektor V, Kelas, Label
  - Button "Lihat di Peta"

#### C. Peta Hasil
- Heatmap/choropleth hasil WP
- Legend dengan 5 kelas
- Click untuk detail sel

#### D. Uji Sensitivitas
- Dropdown pilih kriteria
- Slider perubahan bobot (±50%)
- Chart: dampak terhadap kelas
- Tabel: sel yang berubah kelas

**Layout:**
```
┌────────────────────────────────────────────┐
│ Analisis Weighted Product                  │
├────────────────────────────────────────────┤
│ [AHP] [Entropy] [Personal: NIM]           │
├────────────────────────────────────────────┤
│ Tabel Kriteria dan Bobot                   │
│ K1  Jarak ke Kampus   Cost   0.35  0.30    │
│ K2  Kepadatan POI     Benefit 0.25 0.28    │
├─────────────┬──────────────────────────────┤
│ Distribusi  │ Top 20 Lokasi                │
│ Bar Chart   │ Table                        │
├─────────────┴──────────────────────────────┤
│ Peta Hasil WP (Heatmap)                    │
│                                             │
├────────────────────────────────────────────┤
│ Uji Sensitivitas                           │
│ Kriteria: [K1 ▼] Perubahan: [±10%]       │
│ Chart dampak                                │
└────────────────────────────────────────────┘
```

---

### 5. Analisis Spasial (`/analisis/spasial`)

**Tujuan**: Tampilkan hasil Moran's I, LISA, PCA

**Sections:**

#### A. Global Moran's I
- Card dengan hasil:
  - Moran's I value
  - Z-score
  - P-value
  - Interpretasi (teks)
- Scatter plot Moran's I

#### B. LISA Cluster Map
- Peta kelurahan dengan warna cluster:
  - Merah: HH (High-High)
  - Biru: LL (Low-Low)
  - Pink: HL (High-Low)
  - Light Blue: LH (Low-High)
  - Abu-abu: Not Significant
- Legend
- Tabel per kelurahan dengan cluster type

#### C. PCA
- Scree plot (variance explained)
- Biplot PC1 vs PC2
- Tabel nilai PC per kelurahan
- Heatmap korelasi variabel

#### D. Perbandingan
- Side-by-side: LISA map vs PCA grouping
- Tabel perbandingan hasil

---

### 6. Klasifikasi Tutupan Lahan (`/analisis/tutupan-lahan`)

**Tujuan**: Hasil klasifikasi citra dan akurasi

**Sections:**

#### A. Hasil Klasifikasi
- Display citra hasil klasifikasi
- Legend kelas tutupan lahan
- Stats per kelas:
  - Luas (ha)
  - Persentase
  - Jumlah pixel

#### B. Akurasi
- Overall Accuracy (gauge chart)
- Kappa Coefficient (gauge chart)
- Confusion Matrix (heatmap table)
- Producer's Accuracy per kelas (bar chart)
- User's Accuracy per kelas (bar chart)

#### C. Uji McNemar
- Statistic value
- P-value
- Interpretasi

---

### 7. Validasi Lokasi (`/validasi`)

**Tujuan**: Bandingkan hasil sistem dengan penilaian ahli

**Sections:**

#### A. 15 Lokasi Terbaik
Tabel dengan kolom:
- Rank Sistem
- Koordinat
- Kelas Sistem
- Skor Ahli 1
- Skor Ahli 2
- Skor Ahli 3
- Rata-rata Ahli
- Match?

#### B. Visualisasi
- Scatter plot: Rank Sistem vs Rata-rata Ahli
- Bar chart perbandingan per lokasi

#### C. Statistik Validasi
- Percentage Agreement
- Spearman Correlation
- RMSE

#### D. Komentar Ahli
Expandable rows untuk baca komentar detail per lokasi.

---

### 8. Masukan Masyarakat (`/masukan`)

**Tujuan**: Terima dan kelola feedback

**Public View:**
- Form input:
  - Nama (optional)
  - Email (optional)
  - No. Telepon (optional)
  - Kategori (dropdown: Saran/Kritik/Pertanyaan/Laporan)
  - Isi Masukan (textarea)
  - Pilih Lokasi di Peta (click to mark)
  - Preview koordinat
- Button Kirim

**Admin View (optional untuk future):**
- Tabel semua masukan
- Filter by kategori, status, tanggal
- Detail masukan dengan peta
- Form respon admin
- Update status

---

## Color Scheme

### Kelas Kesesuaian (WP Result)
```
Sangat Tinggi: #16a34a (green-600)
Tinggi:        #84cc16 (lime-500)
Sedang:        #eab308 (yellow-500)
Rendah:        #f97316 (orange-500)
Sangat Rendah: #dc2626 (red-600)
```

### LISA Cluster
```
HH: #dc2626 (red-600)
LL: #2563eb (blue-600)
HL: #ec4899 (pink-500)
LH: #06b6d4 (cyan-500)
Not Significant: #9ca3af (gray-400)
```

### POI Kategori
```
Kampus:     #8b5cf6 (violet-500)
Warung:     #f59e0b (amber-500)
ATM:        #10b981 (emerald-500)
Minimarket: #3b82f6 (blue-500)
```

### UI Colors (Tailwind)
```
Primary:    slate (gray neutral)
Accent:     blue-600
Success:    green-600
Warning:    yellow-500
Error:      red-600
```

---

## Typography

### Font Stack
```css
font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
```

### Sizes
```
Heading 1: text-4xl (36px) font-bold
Heading 2: text-3xl (30px) font-bold
Heading 3: text-2xl (24px) font-semibold
Heading 4: text-xl (20px) font-semibold
Body:      text-base (16px)
Small:     text-sm (14px)
Tiny:      text-xs (12px)
```

---

## Komponen Reusable

### StatCard
```tsx
<StatCard
  title="Total Titik Survei"
  value={108}
  icon={<MapPin />}
  trend="+12%"
  trendDirection="up"
/>
```

### DataTable
```tsx
<DataTable
  columns={columns}
  data={data}
  searchable
  filterable
  pagination
  onRowClick={(row) => navigate(`/survei/${row.id}`)}
/>
```

### LeafletMap
```tsx
<LeafletMap
  center={[-7.9553, 112.6145]}
  zoom={13}
  layers={[kelurahanLayer, poiLayer]}
  onFeatureClick={handleClick}
/>
```

---

shortcut: belum ada loading states dan error boundaries di semua components, tambahkan saat implementasi
