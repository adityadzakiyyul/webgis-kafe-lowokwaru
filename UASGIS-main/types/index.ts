// ============================================================================
// TYPESCRIPT TYPES - GEOGRAFIS
// ============================================================================

export interface Kecamatan {
  id: number;
  nama: string;
  luas_km2: number;
  created_at: string;
  updated_at: string;
}

export interface Kelurahan {
  id: number;
  kecamatan_id: number;
  nama: string;
  kode_wilayah: string;
  luas_km2: number;
  created_at: string;
  updated_at: string;
}

export interface KelurahanWithStats extends Kelurahan {
  jumlah_poi: number;
  jumlah_titik_survei: number;
  kepadatan_penduduk?: number;
}

export interface Jalan {
  id: number;
  nama_jalan: string;
  kelas_jalan: 'arteri' | 'kolektor' | 'lokal';
  kondisi: 'baik' | 'sedang' | 'rusak';
  panjang_m: number;
  created_at: string;
  updated_at: string;
}

export interface PointOfInterest {
  id: number;
  kelurahan_id: number;
  nama: string;
  kategori: 'kampus' | 'warung' | 'atm' | 'minimarket' | 'lainnya';
  deskripsi?: string;
  alamat: string;
  latitude: number;
  longitude: number;
  created_at: string;
  updated_at: string;
}

export interface TutupanLahan {
  id: number;
  kelurahan_id: number;
  kelas_tutupan: 'bangunan' | 'vegetasi' | 'tanah_terbuka' | 'badan_air';
  sumber_data?: string;
  tanggal_akuisisi?: string;
  luas_m2: number;
  created_at: string;
  updated_at: string;
}

export interface KepadatanPenduduk {
  id: number;
  kelurahan_id: number;
  tahun: number;
  jumlah_penduduk: number;
  kepadatan_per_km2: number;
  sumber_data?: string;
  created_at: string;
  updated_at: string;
}

// ============================================================================
// TYPESCRIPT TYPES - SURVEI
// ============================================================================

export interface Surveyor {
  id: number;
  nim: string;
  nama: string;
  email?: string;
  no_telepon?: string;
  institusi?: string;
  created_at: string;
  updated_at: string;
}

export interface TitikSurvei {
  id: number;
  kode_titik: string;
  surveyor_id: number;
  kelurahan_id: number;
  latitude: number;
  longitude: number;
  elevasi_m?: number;
  tanggal_survei: string;
  waktu_survei?: string;
  catatan?: string;
  status: 'draft' | 'validated' | 'rejected';
  created_at: string;
  updated_at: string;
}

export interface TitikSurveiWithRelations extends TitikSurvei {
  surveyor: Surveyor;
  kelurahan: Kelurahan;
  foto_survei: FotoSurvei[];
  penilaian: PenilaianSurvei[];
}

export interface FotoSurvei {
  id: number;
  titik_survei_id: number;
  nama_file: string;
  path_file: string;
  deskripsi?: string;
  urutan: number;
  waktu_pengambilan?: string;
  created_at: string;
  updated_at: string;
}

export interface PenilaianSurvei {
  id: number;
  titik_survei_id: number;
  kriteria_id: number;
  nilai_mentah: number;
  nilai_normalisasi?: number;
  metode_pengukuran?: string;
  created_at: string;
  updated_at: string;
}

export interface PenilaianSurveiWithKriteria extends PenilaianSurvei {
  kriteria: Kriteria;
}

// ============================================================================
// TYPESCRIPT TYPES - KRITERIA DAN BOBOT
// ============================================================================

export interface Kriteria {
  id: number;
  kode_kriteria: string;
  nama_kriteria: string;
  deskripsi?: string;
  jenis_kriteria: 'benefit' | 'cost';
  satuan?: string;
  min_value?: number;
  max_value?: number;
  urutan: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Narasumber {
  id: number;
  nama: string;
  jabatan?: string;
  institusi?: string;
  keahlian?: string;
  email?: string;
  no_telepon?: string;
  created_at: string;
  updated_at: string;
}

export interface PerbandinganAHP {
  id: number;
  narasumber_id: number;
  kriteria_1_id: number;
  kriteria_2_id: number;
  nilai_perbandingan: number;
  created_at: string;
  updated_at: string;
}

export type JenisBobot = 'ahp' | 'entropy' | 'personal';

export interface BobotKriteria {
  id: number;
  kriteria_id: number;
  narasumber_id?: number;
  jenis_bobot: JenisBobot;
  identifier?: string; // NIM untuk personal
  bobot: number;
  consistency_ratio?: number;
  tanggal_perhitungan: string;
  keterangan?: string;
  created_at: string;
  updated_at: string;
}

export interface BobotKriteriaWithDetails extends BobotKriteria {
  kriteria: Kriteria;
  narasumber?: Narasumber;
}

export interface BobotSet {
  jenis_bobot: JenisBobot;
  identifier?: string;
  narasumber?: string;
  consistency_ratio?: number;
  bobot: Array<{
    kriteria_id: number;
    kode_kriteria: string;
    nama_kriteria: string;
    bobot: number;
  }>;
}

// ============================================================================
// TYPESCRIPT TYPES - ANALISIS WEIGHTED PRODUCT
// ============================================================================

export interface RasterMetadata {
  id: number;
  nama_raster: string;
  deskripsi?: string;
  path_file: string;
  resolusi_m: number;
  jumlah_baris: number;
  jumlah_kolom: number;
  srid: string;
  created_at: string;
  updated_at: string;
}

export interface SelRaster {
  id: number;
  raster_metadata_id: number;
  baris: number;
  kolom: number;
  centroid_x: number;
  centroid_y: number;
  created_at: string;
  updated_at: string;
}

export interface SkorKriteriaRaster {
  id: number;
  sel_raster_id: number;
  kriteria_id: number;
  nilai_mentah: number;
  nilai_normalisasi?: number;
  created_at: string;
  updated_at: string;
}

export type KelasKesesuaian = 1 | 2 | 3 | 4 | 5;

export type LabelKesesuaian = 
  | 'sangat_rendah' 
  | 'rendah' 
  | 'sedang' 
  | 'tinggi' 
  | 'sangat_tinggi';

export interface HasilWeightedProduct {
  id: number;
  sel_raster_id: number;
  bobot_set_id?: number;
  jenis_bobot_digunakan: JenisBobot;
  identifier_bobot?: string;
  vektor_s: number;
  vektor_v: number;
  kelas_kesesuaian: KelasKesesuaian;
  label_kesesuaian: LabelKesesuaian;
  tanggal_analisis: string;
  created_at: string;
  updated_at: string;
}

export interface HasilWPWithLocation extends HasilWeightedProduct {
  sel_raster: SelRaster;
  koordinat: {
    x: number;
    y: number;
  };
}

export interface PengujianSensitivitas {
  id: number;
  hasil_wp_id: number;
  kriteria_id: number;
  perubahan_bobot_persen: number;
  vektor_v_baru: number;
  kelas_kesesuaian_baru: KelasKesesuaian;
  is_changed: boolean;
  created_at: string;
  updated_at: string;
}

export interface SensitivitasWithDetails extends PengujianSensitivitas {
  kriteria: Kriteria;
  hasil_wp: HasilWeightedProduct;
}

// ============================================================================
// TYPESCRIPT TYPES - ANALISIS SPASIAL
// ============================================================================

export interface AnalisisMoransI {
  id: number;
  variabel_dianalisis: string;
  morans_i: number;
  expected_i: number;
  variance: number;
  z_score: number;
  p_value: number;
  interpretasi?: string;
  tanggal_analisis: string;
  created_at: string;
  updated_at: string;
}

export type ClusterType = 'HH' | 'LL' | 'HL' | 'LH' | 'not_significant';

export interface AnalisisLISA {
  id: number;
  kelurahan_id: number;
  variabel_dianalisis: string;
  cluster_type: ClusterType;
  local_morans_i: number;
  p_value: number;
  is_significant: boolean;
  tanggal_analisis: string;
  created_at: string;
  updated_at: string;
}

export interface AnalisisLISAWithKelurahan extends AnalisisLISA {
  kelurahan: Kelurahan;
}

export interface AnalisisPCA {
  id: number;
  kelurahan_id: number;
  nama_komponen: string;
  nilai_pc: number;
  variance_explained?: number;
  variabel_input?: string[];
  tanggal_analisis: string;
  created_at: string;
  updated_at: string;
}

export interface KlasifikasiTutupanLahan {
  id: number;
  nama_klasifikasi: string;
  metode: string;
  kelas_tutupan: string[];
  path_citra_input?: string;
  path_hasil_klasifikasi?: string;
  overall_accuracy?: number;
  kappa_coefficient?: number;
  confusion_matrix?: number[][];
  producer_accuracy?: Record<string, number>;
  user_accuracy?: Record<string, number>;
  mcnemar_statistic?: number;
  mcnemar_p_value?: number;
  tanggal_klasifikasi: string;
  catatan?: string;
  created_at: string;
  updated_at: string;
}

// ============================================================================
// TYPESCRIPT TYPES - VALIDASI DAN FEEDBACK
// ============================================================================

export interface ValidasiLokasi {
  id: number;
  hasil_wp_id: number;
  narasumber_id: number;
  ranking_sistem: number;
  skor_ahli: number;
  kesesuaian_ahli: LabelKesesuaian;
  is_match: boolean;
  komentar?: string;
  tanggal_validasi: string;
  created_at: string;
  updated_at: string;
}

export interface ValidasiLokasiWithDetails extends ValidasiLokasi {
  hasil_wp: HasilWeightedProduct;
  narasumber: Narasumber;
}

export type KategoriMasukan = 'saran' | 'kritik' | 'pertanyaan' | 'laporan';
export type StatusMasukan = 'baru' | 'ditinjau' | 'ditindaklanjuti' | 'selesai';

export interface MasukanWarga {
  id: number;
  kelurahan_id?: number;
  nama_pengirim?: string;
  email?: string;
  no_telepon?: string;
  isi_masukan: string;
  kategori: KategoriMasukan;
  latitude?: number;
  longitude?: number;
  status: StatusMasukan;
  respon_admin?: string;
  waktu_kirim: string;
  waktu_respon?: string;
  created_at: string;
  updated_at: string;
}

export interface MasukanWargaWithKelurahan extends MasukanWarga {
  kelurahan?: Kelurahan;
}

// ============================================================================
// TYPESCRIPT TYPES - GEOJSON
// ============================================================================

export interface GeoJSONFeature<G = GeoJSON.Geometry, P = any> {
  type: 'Feature';
  id?: number | string;
  geometry: G;
  properties: P;
}

export interface GeoJSONFeatureCollection<G = GeoJSON.Geometry, P = any> {
  type: 'FeatureCollection';
  features: GeoJSONFeature<G, P>[];
}

// Properties untuk berbagai feature types
export interface KelurahanProperties {
  nama: string;
  kode_wilayah: string;
  luas_km2: number;
  jumlah_poi?: number;
  jumlah_titik_survei?: number;
}

export interface TitikSurveiProperties {
  kode_titik: string;
  kelurahan: string;
  surveyor: string;
  nim: string;
  tanggal_survei: string;
  status: string;
  jumlah_foto: number;
  penilaian?: Record<string, number>;
}

export interface POIProperties {
  nama: string;
  kategori: string;
  alamat: string;
  kelurahan?: string;
}

export interface WPResultProperties {
  vektor_v: number;
  kelas_kesesuaian: KelasKesesuaian;
  label_kesesuaian: LabelKesesuaian;
  kriteria?: Record<string, number>;
}

// Type-safe GeoJSON types
export type KelurahanGeoJSON = GeoJSONFeatureCollection<
  GeoJSON.MultiPolygon,
  KelurahanProperties
>;

export type TitikSurveiGeoJSON = GeoJSONFeatureCollection<
  GeoJSON.Point,
  TitikSurveiProperties
>;

export type POIGeoJSON = GeoJSONFeatureCollection<
  GeoJSON.Point,
  POIProperties
>;

export type WPResultGeoJSON = GeoJSONFeatureCollection<
  GeoJSON.Polygon,
  WPResultProperties
>;

// ============================================================================
// TYPESCRIPT TYPES - API RESPONSES
// ============================================================================

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
  message?: string;
}

export interface PaginatedResponse<T = any> {
  success: boolean;
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface DashboardStats {
  total_kelurahan: number;
  total_titik_survei: number;
  total_poi: number;
  total_surveyor: number;
  distribusi_kesesuaian: {
    sangat_tinggi: number;
    tinggi: number;
    sedang: number;
    rendah: number;
    sangat_rendah: number;
  };
  kelurahan_terbaik: Array<{
    nama: string;
    rata_rata_kesesuaian: number;
  }>;
  last_updated: string;
}

// ============================================================================
// TYPESCRIPT TYPES - FORM INPUTS
// ============================================================================

export interface TitikSurveiFormInput {
  kode_titik: string;
  surveyor_id: number;
  kelurahan_id: number;
  latitude: number;
  longitude: number;
  elevasi_m?: number;
  tanggal_survei: string;
  waktu_survei?: string;
  catatan?: string;
  penilaian: Array<{
    kriteria_id: number;
    nilai_mentah: number;
  }>;
}

export interface POIFormInput {
  nama: string;
  kategori: string;
  alamat: string;
  kelurahan_id: number;
  latitude: number;
  longitude: number;
  deskripsi?: string;
}

export interface MasukanFormInput {
  nama_pengirim?: string;
  email?: string;
  no_telepon?: string;
  isi_masukan: string;
  kategori: KategoriMasukan;
  kelurahan_id?: number;
  latitude?: number;
  longitude?: number;
}

export interface AnalisisWPRequest {
  jenis_bobot: JenisBobot;
  bobot_set_id?: number;
  identifier?: string;
  raster_metadata_id: number;
}

// ============================================================================
// TYPESCRIPT TYPES - MAP & CHART
// ============================================================================

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface MapCenter {
  lat: number;
  lng: number;
}

export interface LayerConfig {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;
  color?: string;
  zIndex?: number;
}

export interface ChartDataPoint {
  label: string;
  value: number;
  color?: string;
}

export interface DistribusiKesesuaianChart {
  sangat_tinggi: number;
  tinggi: number;
  sedang: number;
  rendah: number;
  sangat_rendah: number;
}
