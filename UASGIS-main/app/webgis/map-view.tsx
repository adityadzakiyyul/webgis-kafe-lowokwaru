'use client';

import { useEffect, useState } from 'react';
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet';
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

function FitBounds({ data }: { data: SurveyData }) {
  const map = useMap();
  useEffect(() => {
    if (data.features.length === 0) return;
    const bounds = data.features.map(({ geometry }) => [
      geometry.coordinates[1],
      geometry.coordinates[0],
    ] as [number, number]);
    map.fitBounds(bounds, { padding: [30, 30] });
  }, [data, map]);
  return null;
}

export default function MapView() {
  const [data, setData] = useState<SurveyData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/survei/titik')
      .then((response) => {
        if (!response.ok) throw new Error('Data survei tidak ditemukan');
        return response.json();
      })
      .then(setData)
      .catch((reason: Error) => setError(reason.message));
  }, []);

  if (error) return <p className="mt-6 rounded bg-red-50 p-4 text-red-700">{error}</p>;
  if (!data) return <p className="mt-6">Memuat data survei...</p>;

  return (
    <section className="mt-6 overflow-hidden rounded-xl bg-white shadow">
      <div className="border-b p-4 font-medium">{data.features.length} titik survei</div>
      <MapContainer center={[-7.95, 112.6]} zoom={14} className="h-[70vh] w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds data={data} />
        {data.features.map((feature) => {
          const [lng, lat] = feature.geometry.coordinates;
          const { 
            id, kode_titik, surveyor, nim, tanggal, 
            foto, kriteria, kelas_kesesuaian, label_kesesuaian, skor_wp 
          } = feature.properties;
          
          // Warna marker berdasarkan kelas kesesuaian
          const colors = {
            sangat_tinggi: '#16a34a',
            tinggi: '#84cc16',
            sedang: '#eab308',
            rendah: '#f97316',
            sangat_rendah: '#dc2626',
          };
          const color = colors[label_kesesuaian as keyof typeof colors] || '#2563eb';
          
          return (
            <CircleMarker key={id} center={[lat, lng]} radius={7} pathOptions={{ color, fillColor: color, fillOpacity: 0.7 }}>
              <Popup maxWidth={300}>
                <div className="w-72">
                  {foto && foto.length > 0 ? (
                    <img src={foto[0].path_file} alt={`Foto ${kode_titik}`} className="mb-2 h-32 w-full rounded object-cover" />
                  ) : (
                    <div className="mb-2 rounded bg-slate-100 p-4 text-center text-sm">Foto tidak tersedia</div>
                  )}
                  <strong>{kode_titik}</strong>
                  <div className="mt-2 text-sm text-slate-600">
                    <div>Surveyor: {surveyor} ({nim})</div>
                    <div>Tanggal: {new Date(tanggal).toLocaleDateString('id-ID')}</div>
                    <div>Koordinat: {lat.toFixed(6)}, {lng.toFixed(6)}</div>
                  </div>
                  
                  {kriteria && Object.keys(kriteria).length > 0 && (
                    <div className="mt-3 border-t pt-2">
                      <div className="text-sm font-medium">Nilai Kriteria:</div>
                      <div className="mt-1 grid grid-cols-2 gap-1 text-xs text-slate-600">
                        {Object.entries(kriteria).map(([k, v]) => (
                          <div key={k}>{k}: {v}</div>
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
                          style={{ backgroundColor: color }}
                        />
                        <span className="capitalize">{label_kesesuaian?.replace(/_/g, ' ')}</span>
                        <span className="text-slate-500">(Kelas {kelas_kesesuaian})</span>
                      </div>
                      {skor_wp && <div className="text-xs text-slate-500">Skor: {skor_wp.toFixed(4)}</div>}
                    </div>
                  )}
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </section>
  );
}
