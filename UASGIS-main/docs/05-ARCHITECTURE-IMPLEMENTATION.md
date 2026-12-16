# Diagram Arsitektur Sistem dan Tahapan Implementasi

## 1. Diagram Arsitektur Sistem

```mermaid
flowchart TB
    subgraph Client["👤 Client Layer"]
        Browser["Web Browser"]
        Mobile["Mobile Browser"]
    end
    
    subgraph Frontend["⚛️ Frontend Layer - Next.js"]
        Pages["Pages/Routes"]
        Components["React Components"]
        LeafletMap["React Leaflet"]
        Charts["Recharts"]
        Services["API Services"]
    end
    
    subgraph Backend["🔧 Backend Layer - Next.js API Routes"]
        APIRoutes["API Route Handlers"]
        Validation["Input Validation<br/>(Zod)"]
        BusinessLogic["Business Logic"]
        QueryBuilder["Query Builder"]
    end
    
    subgraph Database["🗄️ Database Layer"]
        PostgreSQL["PostgreSQL 15+"]
        PostGIS["PostGIS 3.3+<br/>Spatial Extension"]
        Tables["Tables:<br/>- Geografis<br/>- Survei<br/>- Kriteria<br/>- Analisis<br/>- Validasi"]
    end
    
    subgraph External["📁 External Storage"]
        FileSystem["File System"]
        Raster["GeoTIFF Files"]
        Photos["Survey Photos"]
    end
    
    subgraph Analysis["📊 Analysis Engine"]
        AHP["AHP Calculator"]
        Entropy["Entropy Calculator"]
        WP["Weighted Product"]
        Spatial["Spatial Analysis<br/>(Moran's I, LISA, PCA)"]
    end
    
    Browser --> Pages
    Mobile --> Pages
    Pages --> Components
    Components --> LeafletMap
    Components --> Charts
    Components --> Services
    
    Services --> APIRoutes
    APIRoutes --> Validation
    Validation --> BusinessLogic
    BusinessLogic --> QueryBuilder
    BusinessLogic --> Analysis
    
    QueryBuilder --> PostgreSQL
    PostgreSQL --> PostGIS
    PostGIS --> Tables
    
    Analysis --> AHP
    Analysis --> Entropy
    Analysis --> WP
    Analysis --> Spatial
    
    WP --> PostgreSQL
    Spatial --> PostgreSQL
    
    BusinessLogic --> FileSystem
    FileSystem --> Raster
    FileSystem --> Photos
    
    PostgreSQL -.->|GeoJSON| APIRoutes
    APIRoutes -.->|JSON/GeoJSON| Services
    Services -.->|Data| Components
    
    style Client fill:#e3f2fd
    style Frontend fill:#f3e5f5
    style Backend fill:#fff3e0
    style Database fill:#e8f5e9
    style External fill:#fce4ec
    style Analysis fill:#fff9c4
```

---

## 2. Alur Data Sistem

### A. Alur Input Data Survei

```mermaid
sequenceDiagram
    actor Surveyor
    participant UI as Frontend UI
    participant API as API Routes
    participant DB as PostgreSQL
    participant FS as File System
    
    Surveyor->>UI: Buka Form Survei
    Surveyor->>UI: Input Data + Upload Foto
    UI->>UI: Validasi Client-side
    UI->>API: POST /api/survei/titik
    
    API->>API: Validasi Input (Zod)
    API->>DB: Transform Koordinat WGS84 → UTM
    API->>DB: INSERT titik_survei
    DB-->>API: Return ID
    
    loop Untuk setiap foto
        API->>FS: Save foto
        FS-->>API: Return path
        API->>DB: INSERT foto_survei
    end
    
    loop Untuk setiap kriteria
        API->>DB: INSERT penilaian_survei
    end
    
    API-->>UI: Success Response
    UI->>UI: Show Success Message
    UI->>UI: Redirect ke Detail
```

---

### B. Alur Analisis Weighted Product

```mermaid
sequenceDiagram
    actor Admin
    participant UI as Frontend UI
    participant API as API Routes
    participant WP as WP Engine
    participant DB as PostgreSQL
    
    Admin->>UI: Pilih Jenis Bobot (AHP/Entropy/Personal)
    Admin->>UI: Klik "Jalankan Analisis"
    UI->>API: POST /api/analisis/weighted-product
    
    API->>DB: Ambil Bobot Kriteria
    DB-->>API: Return Bobot Array
    
    API->>DB: Ambil Data Raster & Skor Kriteria
    DB-->>API: Return Data Sel Raster
    
    API->>WP: Hitung WP(data, bobot)
    
    loop Untuk setiap sel raster
        WP->>WP: Hitung Vektor S = ∏(Xi^Wi)
    end
    
    WP->>WP: Hitung Total S
    
    loop Untuk setiap sel raster
        WP->>WP: Hitung Vektor V = Si / ΣS
        WP->>WP: Klasifikasi ke kelas 1-5
    end
    
    WP-->>API: Return Hasil Array
    
    API->>DB: Batch INSERT hasil_weighted_product
    DB-->>API: Success
    
    API-->>UI: Return Summary + GeoJSON URL
    UI->>UI: Tampilkan Hasil di Peta
    UI->>UI: Tampilkan Chart Distribusi
```

---

### C. Alur Query Spasial (Radius Search)

```mermaid
sequenceDiagram
    actor User
    participant UI as WebGIS UI
    participant API as API Routes
    participant DB as PostGIS
    
    User->>UI: Click pada Peta
    UI->>UI: Ambil Koordinat Click
    User->>UI: Input Radius (500m)
    UI->>API: GET /api/geografis/poi?lat=-7.95&lon=112.61&radius=500
    
    API->>API: Validasi Input
    API->>DB: SELECT dengan ST_DWithin()
    
    Note over DB: ST_DWithin(poi.geom,<br/>ST_Transform(<br/>ST_MakePoint(lon, lat),<br/>32749),<br/>500)
    
    DB-->>API: Return POI dalam radius
    API->>API: Transform ke GeoJSON
    API-->>UI: Return GeoJSON FeatureCollection
    
    UI->>UI: Render POI di Peta
    UI->>UI: Show Popup dengan Info
    UI->>UI: Draw Circle Radius
```

---

## 3. Tahapan Implementasi Bertahap

### **Fase 1: Foundation (Minggu 1-2)**

#### 1.1 Setup Project
- [ ] Init Next.js project dengan TypeScript
- [ ] Install dependencies (Tailwind, shadcn/ui, Leaflet, dll)
- [ ] Setup folder structure
- [ ] Configure environment variables
- [ ] Setup Git repository

#### 1.2 Database Setup
- [ ] Install PostgreSQL + PostGIS
- [ ] Run DDL schema (create tables)
- [ ] Create indexes
- [ ] Test koneksi dari Next.js

#### 1.3 Basic UI
- [ ] Setup layout (Navbar, Sidebar, Footer)
- [ ] Create basic routing structure
- [ ] Setup Tailwind config & theme
- [ ] Install shadcn/ui components

**Deliverable:** Project skeleton dengan database kosong dan UI layout dasar.

---

### **Fase 2: Data Geografis (Minggu 3-4)**

#### 2.1 Import Data Geografis
- [ ] Siapkan file SHP/GeoJSON batas kecamatan
- [ ] Siapkan file SHP/GeoJSON 12 kelurahan
- [ ] Import menggunakan `shp2pgsql` atau QGIS
- [ ] Verify data di QGIS

#### 2.2 API Geografis
- [ ] Implement GET /api/geografis/kelurahan
- [ ] Implement GET /api/geografis/jalan
- [ ] Implement GET /api/geografis/poi
- [ ] Test dengan Postman/Thunder Client

#### 2.3 WebGIS Dasar
- [ ] Setup React Leaflet
- [ ] Render base map (OpenStreetMap)
- [ ] Load dan render kelurahan GeoJSON
- [ ] Add layer control
- [ ] Add legend

**Deliverable:** Peta interaktif menampilkan 12 kelurahan.

---

### **Fase 3: Data Survei (Minggu 5-6)**

#### 3.1 Surveyor Management
- [ ] Implement CRUD surveyor
- [ ] Form tambah surveyor
- [ ] List surveyor

#### 3.2 Titik Survei
- [ ] Form input titik survei
- [ ] Click on map untuk ambil koordinat
- [ ] Upload foto (multiple)
- [ ] Input nilai per kriteria (dynamic form)
- [ ] Simpan ke database
- [ ] Display titik survei di peta dengan marker cluster

#### 3.3 Detail Survei
- [ ] Halaman detail titik survei
- [ ] Gallery foto (lightbox)
- [ ] Tabel penilaian
- [ ] Edit/delete functionality

**Deliverable:** Sistem input dan manajemen data survei lengkap.

---

### **Fase 4: Kriteria dan Pembobotan (Minggu 7-8)**

#### 4.1 Master Kriteria
- [ ] CRUD kriteria
- [ ] Form input kriteria (kode, nama, jenis, satuan)
- [ ] List kriteria aktif

#### 4.2 AHP Calculator
- [ ] Form input matriks perbandingan berpasangan
- [ ] Implementasi algoritma AHP
- [ ] Hitung eigenvalue & eigenvector
- [ ] Hitung Consistency Ratio
- [ ] Validasi CR <= 0.1
- [ ] Simpan bobot hasil AHP

#### 4.3 Entropy Calculator
- [ ] Ambil data nilai kriteria dari survei
- [ ] Implementasi algoritma Entropy
- [ ] Hitung bobot Entropy
- [ ] Simpan hasil

#### 4.4 Bobot Personal
- [ ] Input bobot per NIM surveyor
- [ ] Validasi total bobot = 1
- [ ] Simpan bobot personal

**Deliverable:** Sistem perhitungan bobot dengan 3 metode (AHP, Entropy, Personal).

---

### **Fase 5: Analisis Weighted Product (Minggu 9-10)**

#### 5.1 Persiapan Data Raster
- [ ] Buat grid raster area penelitian
- [ ] Hitung nilai setiap kriteria per sel
  - Jarak ke kampus (ST_Distance)
  - Jarak ke jalan (ST_Distance)
  - Kepadatan POI dalam radius (ST_DWithin + COUNT)
  - Tutupan lahan (overlay)
  - Kepadatan penduduk
- [ ] Simpan skor kriteria per sel

#### 5.2 Implementasi WP
- [ ] Ambil bobot dari database (pilih jenis)
- [ ] Normalisasi nilai kriteria
- [ ] Hitung Vektor S (perkalian nilai^bobot)
- [ ] Hitung Vektor V (normalisasi S)
- [ ] Klasifikasi ke 5 kelas
- [ ] Simpan hasil ke database

#### 5.3 Visualisasi Hasil WP
- [ ] Render hasil WP sebagai heatmap/choropleth
- [ ] Legend 5 kelas dengan warna
- [ ] Popup info saat click sel
- [ ] Tabel top 20 lokasi
- [ ] Bar chart distribusi kelas

#### 5.4 Uji Sensitivitas
- [ ] Form pilih kriteria & % perubahan bobot
- [ ] Re-calculate WP dengan bobot baru
- [ ] Bandingkan hasil
- [ ] Tampilkan sel yang berubah kelas
- [ ] Chart dampak sensitivitas

**Deliverable:** Sistem analisis WP lengkap dengan visualisasi dan uji sensitivitas.

---

### **Fase 6: Analisis Spasial (Minggu 11-12)**

#### 6.1 Global Moran's I
- [ ] Implementasi atau gunakan library (GeoDa, PySAL via API)
- [ ] Calculate Moran's I untuk variabel tertentu
- [ ] Simpan hasil (I, Z-score, P-value)
- [ ] Visualisasi scatter plot

#### 6.2 LISA
- [ ] Calculate Local Moran's I per kelurahan
- [ ] Klasifikasi cluster (HH, LL, HL, LH, NS)
- [ ] Simpan hasil
- [ ] Render LISA map dengan warna cluster

#### 6.3 PCA
- [ ] Implementasi PCA atau gunakan library
- [ ] Calculate PC1, PC2, PC3 per kelurahan
- [ ] Simpan hasil
- [ ] Visualisasi biplot dan scree plot

#### 6.4 Klasifikasi Tutupan Lahan
- [ ] Upload hasil klasifikasi citra (dari QGIS/ArcGIS)
- [ ] Input confusion matrix
- [ ] Calculate accuracy metrics
- [ ] Simpan hasil
- [ ] Tampilkan citra dan metrics

**Deliverable:** Halaman analisis spasial lengkap dengan Moran's I, LISA, PCA, dan klasifikasi tutupan lahan.

---

### **Fase 7: Validasi & Feedback (Minggu 13)**

#### 7.1 Validasi Lokasi
- [ ] Ambil 15 lokasi terbaik dari hasil WP
- [ ] Form input penilaian ahli
- [ ] Bandingkan dengan hasil sistem
- [ ] Calculate agreement percentage
- [ ] Visualisasi perbandingan

#### 7.2 Masukan Masyarakat
- [ ] Form publik untuk kirim masukan
- [ ] Click map untuk pilih lokasi
- [ ] Simpan masukan
- [ ] Admin view: list masukan
- [ ] Update status dan respon

**Deliverable:** Sistem validasi dan feedback lengkap.

---

### **Fase 8: Dashboard & Polish (Minggu 14)**

#### 8.1 Dashboard
- [ ] Stat cards (total kelurahan, survei, POI, dll)
- [ ] Bar chart distribusi kesesuaian
- [ ] Pie chart kategori POI
- [ ] Peta ringkasan
- [ ] Tabel lokasi terbaik

#### 8.2 UI/UX Polish
- [ ] Responsive design semua halaman
- [ ] Loading states
- [ ] Error handling
- [ ] Toast notifications
- [ ] Skeleton loaders
- [ ] Empty states

#### 8.3 Performance Optimization
- [ ] Lazy load peta
- [ ] Paginate tabel
- [ ] Cache API responses
- [ ] Optimize images
- [ ] Code splitting

**Deliverable:** Dashboard lengkap dan UI polish.

---

### **Fase 9: Testing & Documentation (Minggu 15)**

#### 9.1 Testing
- [ ] Manual testing semua fitur
- [ ] Test di berbagai device dan browser
- [ ] Test koneksi database
- [ ] Test query spasial performance
- [ ] Fix bugs

#### 9.2 Documentation
- [ ] User guide (cara pakai sistem)
- [ ] Technical documentation (arsitektur, API)
- [ ] Database schema documentation
- [ ] Deployment guide
- [ ] Video demo (optional)

**Deliverable:** Sistem teruji dan terdokumentasi.

---

### **Fase 10: Deployment (Minggu 16)**

#### 10.1 Prepare Deployment
- [ ] Setup production database (Railway, Supabase, atau VPS)
- [ ] Setup environment variables production
- [ ] Build Next.js production
- [ ] Test production build locally

#### 10.2 Deploy
- [ ] Deploy ke Vercel (frontend + API)
- [ ] Setup PostgreSQL + PostGIS (Railway/Supabase)
- [ ] Import data geografis ke production DB
- [ ] Configure custom domain (optional)
- [ ] Setup monitoring (optional)

#### 10.3 Post-Deployment
- [ ] Smoke testing production
- [ ] Monitor errors (Sentry optional)
- [ ] Backup database
- [ ] Handover ke client/stakeholder

**Deliverable:** Sistem live dan production-ready.

---

## 4. Prioritas Fitur (MVP vs Nice-to-Have)

### **MVP (Must Have)**
✅ Peta 12 kelurahan  
✅ Input data survei minimal 100 titik  
✅ Perhitungan bobot AHP  
✅ Analisis Weighted Product  
✅ Visualisasi hasil WP di peta  
✅ Dashboard dasar  

### **Important (Should Have)**
🔵 Bobot Entropy  
🔵 Bobot Personal  
🔵 Uji sensitivitas  
🔵 Validasi lokasi oleh ahli  
🔵 LISA map  
🔵 Moran's I  

### **Nice-to-Have (Could Have)**
⭐ PCA analisis  
⭐ Klasifikasi tutupan lahan  
⭐ Masukan masyarakat  
⭐ Export report PDF  
⭐ Advanced filtering  
⭐ User authentication  

---

## 5. Tech Stack Checklist

```bash
# Core
✅ Next.js 14+
✅ TypeScript
✅ PostgreSQL 15+
✅ PostGIS 3.3+

# Frontend
✅ Tailwind CSS
✅ shadcn/ui
✅ React Leaflet
✅ Recharts
✅ Lucide Icons
✅ Zod (validation)

# Backend
✅ Next.js API Routes
✅ postgres (npm package)
✅ proj4 (coordinate transform)

# Dev Tools
✅ ESLint
✅ Prettier
✅ Git
```

---

## 6. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|--------|--------|----------|
| Data geografis tidak lengkap | Tinggi | Siapkan data dari BPS/OpenStreetMap terlebih dahulu |
| Performa query spasial lambat | Sedang | Gunakan spatial index, simplify geometry untuk zoom rendah |
| Kesulitan implementasi AHP | Sedang | Gunakan library atau implementasi step-by-step |
| Raster data terlalu besar | Sedang | Gunakan resolusi yang wajar (50m-100m), simpan di file eksternal |
| Deployment database mahal | Rendah | Gunakan free tier Railway/Supabase atau VPS murah |

---

## 7. Timeline Summary

```
Week 1-2:   Setup & Foundation
Week 3-4:   Data Geografis
Week 5-6:   Data Survei
Week 7-8:   Kriteria & Bobot
Week 9-10:  Weighted Product ⭐ CORE
Week 11-12: Analisis Spasial
Week 13:    Validasi & Feedback
Week 14:    Dashboard & Polish
Week 15:    Testing & Docs
Week 16:    Deployment

Total: 16 minggu (4 bulan)
```

---

shortcut: belum ada error monitoring dan analytics, tambahkan Sentry atau LogRocket jika diperlukan tracking production issues
