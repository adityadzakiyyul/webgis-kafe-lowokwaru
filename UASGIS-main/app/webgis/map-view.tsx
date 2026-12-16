'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet';
import type { CircleMarker as LeafletCircleMarker } from 'leaflet';
import type { FeatureCollection, Point } from 'geojson';

type SurveyProperties = {
  id: number;
  kode_titik: string;
  surveyor: string;
  nim: string;
  tanggal: string;
  status: string;
  foto: Array<{ nama_file: string; path_file: string }>;
  kriteria: Record<string, number>;
  kelas_kesesuaian: number | null;
  label_kesesuaian: string | null;
  skor_wp: number | null;
};
type SurveyData = FeatureCollection<Point, SurveyProperties>;

type DisplayFeature = SurveyData['features'][number] & {
  displayCoords: [number, number]; // [lat, lng]
  isJittered: boolean;
};

const SURVEYOR_CONFIG: Record<string, { label: string; color: string }> = {
  '230605110190': { label: 'M Aditya Dzakiyyul F (190)', color: '#16a34a' }, // Hijau
  '230605110074': { label: 'Muhammad Athourrahman (074)', color: '#f97316' }, // Oranye
  '230605110125': { label: 'Muhammad Ghifarin Azzam (125)', color: '#dc2626' }, // Merah
  '230605110187': { label: 'Mohammad Rafi Dzikrul H (187)', color: '#2563eb' }, // Biru
};

function getSurveyorColor(nim: string, kodeTitik: string): string {
  if (SURVEYOR_CONFIG[nim]) return SURVEYOR_CONFIG[nim].color;
  if (kodeTitik?.startsWith('TPS-190')) return '#16a34a';
  if (kodeTitik?.startsWith('TPS-074')) return '#f97316';
  if (kodeTitik?.startsWith('TPS-125')) return '#dc2626';
  if (kodeTitik?.startsWith('TPS-187')) return '#2563eb';
  return '#64748b';
}

function FitBounds({ features }: { features: DisplayFeature[] }) {
  const map = useMap();
  useEffect(() => {
    if (features.length === 0) return;
    const bounds = features.map((f) => f.displayCoords);
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 17 });
  }, [features, map]);
  return null;
}

function FlyToSelected({
  target,
  markerRefs,
}: {
  target: DisplayFeature | null;
  markerRefs: React.MutableRefObject<Record<number, LeafletCircleMarker | null>>;
}) {
  const map = useMap();
  useEffect(() => {
    if (!target) return;
    map.flyTo(target.displayCoords, 18, { duration: 0.8 });
    const timer = setTimeout(() => {
      const marker = markerRefs.current[target.properties.id];
      if (marker) marker.openPopup();
    }, 850);
    return () => clearTimeout(timer);
  }, [target, map, markerRefs]);
  return null;
}

export default function MapView() {
  const [data, setData] = useState<SurveyData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedNim, setSelectedNim] = useState<string>('ALL');
  const [colorMode, setColorMode] = useState<'surveyor' | 'kesesuaian'>('surveyor');
  const [activeFeature, setActiveFeature] = useState<DisplayFeature | null>(null);
  const markerRefs = useRef<Record<number, LeafletCircleMarker | null>>({});

  useEffect(() => {
    fetch('/api/survei/titik')
      .then((response) => {
        if (!response.ok) throw new Error('Data survei tidak ditemukan');
        return response.json();
      })
      .then(setData)
      .catch((reason: Error) => setError(reason.message));
  }, []);

  // Filter berdasarkan surveyor & pisahkan titik yang bertumpuk (spiderfy)
  const displayFeatures = useMemo<DisplayFeature[]>(() => {
    if (!data) return [];

    const filtered =
      selectedNim === 'ALL'
        ? data.features
        : data.features.filter(
            (f) =>
              f.properties.nim === selectedNim ||
              f.properties.kode_titik?.startsWith(`TPS-${selectedNim.slice(-3)}`)
          );

    // Kelompokkan koordinat yang sama/sangat berdekatan (~5 meter)
    const coordGroups = new Map<string, number>();
    return filtered.map((feature) => {
      const [lng, lat] = feature.geometry.coordinates;
      const bucketKey = `${lat.toFixed(4)}_${lng.toFixed(4)}`;
      const indexInGroup = coordGroups.get(bucketKey) || 0;
      coordGroups.set(bucketKey, indexInGroup + 1);

      if (indexInGroup === 0) {
        return {
          ...feature,
          displayCoords: [lat, lng],
          isJittered: false,
        };
      }

      // Sebar melingkar agar semua marker yang bertumpuk terlihat dan bisa diklik
      const ring = Math.floor((indexInGroup - 1) / 8) + 1;
      const angle = ((indexInGroup - 1) % 8) * (Math.PI / 4) + ring * 0.35;
      const radiusDeg = 0.00012 * ring; // ~13 meter per cincin

      return {
        ...feature,
        displayCoords: [
          lat + radiusDeg * Math.sin(angle),
          lng + radiusDeg * Math.cos(angle),
        ],
        isJittered: true,
      };
    });
  }, [data, selectedNim]);

  if (error) return <p className="mt-6 rounded bg-red-50 p-4 text-red-700">{error}</p>;
  if (!data) return <p className="mt-6">Memuat data survei...</p>;

  const kesesuaianColors: Record<string, string> = {
    sangat_tinggi: '#16a34a',
    tinggi: '#84cc16',
    sedang: '#eab308',
    rendah: '#f97316',
    sangat_rendah: '#dc2626',
  };

  return (
    <section className="mt-6 overflow-hidden rounded-xl bg-white shadow">
      {/* Header jumlah titik, filter surveyor, dan pilihan mode warna */}
      <div className="flex flex-col gap-3 border-b p-4 md:flex-row md:items-center md:justify-between">
        <div className="font-medium">
          Menampilkan {displayFeatures.length} dari {data.features.length} titik survei
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedNim}
            onChange={(e) => {
              setSelectedNim(e.target.value);
              setActiveFeature(null);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-green-600 focus:outline-none"
          >
            <option value="ALL">Semua Surveyor ({data.features.length} titik)</option>
            {Object.entries(SURVEYOR_CONFIG).map(([nim, cfg]) => {
              const count = data.features.filter(
                (f) =>
                  f.properties.nim === nim ||
                  f.properties.kode_titik?.startsWith(`TPS-${nim.slice(-3)}`)
              ).length;
              return (
                <option key={nim} value={nim}>
                  {cfg.label} ({count} titik)
                </option>
              );
            })}
          </select>

          <select
            value={colorMode}
            onChange={(e) => setColorMode(e.target.value as 'surveyor' | 'kesesuaian')}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-green-600 focus:outline-none"
          >
            <option value="surveyor">Warna: Per Surveyor</option>
            <option value="kesesuaian">Warna: Kelas Kesesuaian</option>
          </select>
        </div>
      </div>

      {/* Legenda warna surveyor */}
      {colorMode === 'surveyor' && (
        <div className="flex flex-wrap items-center gap-3 border-b bg-slate-50 px-4 py-2.5 text-xs text-slate-700">
          <span className="font-semibold">Legenda Surveyor:</span>
          {Object.entries(SURVEYOR_CONFIG).map(([nim, cfg]) => (
            <button
              key={nim}
              type="button"
              onClick={() => {
                setSelectedNim((prev) => (prev === nim ? 'ALL' : nim));
                setActiveFeature(null);
              }}
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 transition ${
                selectedNim === nim
                  ? 'border-slate-800 bg-white font-semibold shadow-sm'
                  : 'border-slate-200 bg-white hover:bg-slate-100'
              }`}
            >
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: cfg.color }}
              />
              <span>{cfg.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Peta Leaflet */}
      <MapContainer center={[-7.95, 112.6]} zoom={14} className="h-[65vh] w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds features={displayFeatures} />
        <FlyToSelected target={activeFeature} markerRefs={markerRefs} />
        {displayFeatures.map((feature) => {
          const [origLng, origLat] = feature.geometry.coordinates;
          const {
            id,
            kode_titik,
            surveyor,
            nim,
            tanggal,
            foto,
            kriteria,
            kelas_kesesuaian,
            label_kesesuaian,
            skor_wp,
          } = feature.properties;

          const kesesuaianColor =
            kesesuaianColors[label_kesesuaian as keyof typeof kesesuaianColors] || '#2563eb';
          const color =
            colorMode === 'surveyor' ? getSurveyorColor(nim, kode_titik) : kesesuaianColor;

          return (
            <CircleMarker
              key={id}
              ref={(el) => {
                markerRefs.current[id] = el;
              }}
              center={feature.displayCoords}
              radius={8}
              pathOptions={{
                color: '#ffffff',
                weight: 1.5,
                fillColor: color,
                fillOpacity: 0.9,
              }}
            >
              <Popup maxWidth={300}>
                <div className="w-72">
                  {foto && foto.length > 0 ? (
                    <img
                      src={foto[0].path_file}
                      alt={`Foto ${kode_titik}`}
                      className="mb-2 h-32 w-full rounded object-cover"
                    />
                  ) : (
                    <div className="mb-2 rounded bg-slate-100 p-4 text-center text-sm">
                      Foto tidak tersedia
                    </div>
                  )}
                  <strong>{kode_titik}</strong>
                  <div className="mt-2 text-sm text-slate-600">
                    <div>
                      Surveyor: {surveyor} ({nim})
                    </div>
                    <div>Tanggal: {new Date(tanggal).toLocaleDateString('id-ID')}</div>
                    <div>
                      Koordinat Asli: {origLat.toFixed(6)}, {origLng.toFixed(6)}
                    </div>
                  </div>

                  {kriteria && Object.keys(kriteria).length > 0 && (
                    <div className="mt-3 border-t pt-2">
                      <div className="text-sm font-medium">Nilai Kriteria:</div>
                      <div className="mt-1 grid grid-cols-2 gap-1 text-xs text-slate-600">
                        {Object.entries(kriteria).map(([k, v]) => (
                          <div key={k}>
                            {k}: {v}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {kelas_kesesuaian && (
                    <div className="mt-3 rounded bg-slate-50 p-2 text-sm">
                      <div className="font-medium">Kesesuaian Lokasi:</div>
                      <div className="mt-1 flex items-center gap-2">
                        <span
                          className="inline-block h-3 w-3 rounded-full"
                          style={{ backgroundColor: kesesuaianColor }}
                        />
                        <span className="capitalize">{label_kesesuaian?.replace(/_/g, ' ')}</span>
                        <span className="text-slate-500">(Kelas {kelas_kesesuaian})</span>
                      </div>
                      {skor_wp && (
                        <div className="text-xs text-slate-500">Skor: {skor_wp.toFixed(4)}</div>
                      )}
                    </div>
                  )}
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      {/* Daftar titik interaktif di bawah peta */}
      <div className="border-t bg-slate-50 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800">
            Daftar Titik Survei ({displayFeatures.length} titik) — Klik baris untuk menuju lokasi di peta
          </h2>
        </div>

        <div className="max-h-72 overflow-y-auto rounded-lg border bg-white">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="sticky top-0 border-b bg-slate-100 text-slate-600">
              <tr>
                <th className="px-3 py-2">Kode Titik</th>
                <th className="px-3 py-2">Surveyor</th>
                <th className="px-3 py-2">Koordinat (Lat, Lng)</th>
                <th className="px-3 py-2">Kesesuaian</th>
                <th className="px-3 py-2 text-right">Skor WP</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {displayFeatures.map((feature) => {
                const [origLng, origLat] = feature.geometry.coordinates;
                const { id, kode_titik, surveyor, nim, label_kesesuaian, skor_wp } =
                  feature.properties;
                const dotColor = getSurveyorColor(nim, kode_titik);
                const isSelected = activeFeature?.properties.id === id;

                return (
                  <tr
                    key={id}
                    onClick={() => {
                      setActiveFeature(feature);
                      window.scrollTo({ top: 120, behavior: 'smooth' });
                    }}
                    className={`cursor-pointer transition hover:bg-green-50 ${
                      isSelected ? 'bg-green-100 font-medium' : ''
                    }`}
                  >
                    <td className="px-3 py-2 font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: dotColor }}
                        />
                        {kode_titik}
                      </span>
                    </td>
                    <td className="px-3 py-2">{surveyor}</td>
                    <td className="px-3 py-2 font-mono">
                      {origLat.toFixed(6)}, {origLng.toFixed(6)}
                    </td>
                    <td className="px-3 py-2 capitalize">
                      {label_kesesuaian ? label_kesesuaian.replace(/_/g, ' ') : '-'}
                    </td>
                    <td className="px-3 py-2 text-right font-mono">
                      {skor_wp ? skor_wp.toFixed(4) : '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}