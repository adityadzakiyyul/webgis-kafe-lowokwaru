'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { KelurahanGeoJSON, TitikSurveiGeoJSON, POIGeoJSON } from '@/types';

// Fix Leaflet default icon issue in Next.js
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: '/leaflet/marker-icon-2x.png',
  iconUrl: '/leaflet/marker-icon.png',
  shadowUrl: '/leaflet/marker-shadow.png',
});

interface LeafletMapProps {
  center?: [number, number];
  zoom?: number;
  kelurahanData?: KelurahanGeoJSON;
  titikSurveiData?: TitikSurveiGeoJSON;
  poiData?: POIGeoJSON;
  onFeatureClick?: (feature: any) => void;
  height?: string;
}

export default function LeafletMap({
  center = [-7.9553, 112.6145], // Lowokwaru, Malang
  zoom = 13,
  kelurahanData,
  titikSurveiData,
  poiData,
  onFeatureClick,
  height = '600px',
}: LeafletMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [isMapReady, setIsMapReady] = useState(false);

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current).setView(center, zoom);

    // Add base layer (OpenStreetMap)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;
    setIsMapReady(true);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [center, zoom]);

  // Add Kelurahan layer
  useEffect(() => {
    if (!mapRef.current || !isMapReady || !kelurahanData) return;

    const layer = L.geoJSON(kelurahanData, {
      style: {
        color: '#3b82f6',
        weight: 2,
        fillColor: '#93c5fd',
        fillOpacity: 0.2,
      },
      onEachFeature: (feature, layer) => {
        const props = feature.properties;
        layer.bindPopup(`
          <div class="p-2">
            <h3 class="font-bold text-lg">${props.nama}</h3>
            <p class="text-sm">Luas: ${props.luas_km2?.toFixed(2)} km²</p>
            ${props.jumlah_poi ? `<p class="text-sm">POI: ${props.jumlah_poi}</p>` : ''}
            ${props.jumlah_titik_survei ? `<p class="text-sm">Titik Survei: ${props.jumlah_titik_survei}</p>` : ''}
          </div>
        `);

        layer.on('click', () => {
          if (onFeatureClick) onFeatureClick(feature);
        });
      },
    }).addTo(mapRef.current);

    // Fit bounds to kelurahan
    mapRef.current.fitBounds(layer.getBounds());

    return () => {
      layer.remove();
    };
  }, [isMapReady, kelurahanData, onFeatureClick]);

  // Add Titik Survei layer with clustering
  useEffect(() => {
    if (!mapRef.current || !isMapReady || !titikSurveiData) return;

    const markerClusterGroup = (L as any).markerClusterGroup?.() || L.layerGroup();

    L.geoJSON(titikSurveiData, {
      pointToLayer: (feature, latlng) => {
        const props = feature.properties;
        const color =
          props.status === 'validated' ? '#16a34a' :
          props.status === 'draft' ? '#eab308' :
          '#dc2626';

        return L.circleMarker(latlng, {
          radius: 8,
          fillColor: color,
          color: '#fff',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.8,
        });
      },
      onEachFeature: (feature, layer) => {
        const props = feature.properties;
        layer.bindPopup(`
          <div class="p-2 min-w-[200px]">
            <h3 class="font-bold">${props.kode_titik}</h3>
            <p class="text-sm">Kelurahan: ${props.kelurahan}</p>
            <p class="text-sm">Surveyor: ${props.surveyor}</p>
            <p class="text-sm">Tanggal: ${props.tanggal_survei}</p>
            <p class="text-sm">Status: <span class="font-semibold">${props.status}</span></p>
            ${props.jumlah_foto ? `<p class="text-sm">📷 ${props.jumlah_foto} foto</p>` : ''}
            <a href="/survei/${feature.id}" class="text-blue-600 text-sm underline">Lihat Detail →</a>
          </div>
        `);

        layer.on('click', () => {
          if (onFeatureClick) onFeatureClick(feature);
        });
      },
    }).addTo(markerClusterGroup);

    markerClusterGroup.addTo(mapRef.current);

    return () => {
      markerClusterGroup.remove();
    };
  }, [isMapReady, titikSurveiData, onFeatureClick]);

  // Add POI layer
  useEffect(() => {
    if (!mapRef.current || !isMapReady || !poiData) return;

    const poiIcons: Record<string, string> = {
      kampus: '🎓',
      warung: '🍜',
      atm: '🏧',
      minimarket: '🏪',
      lainnya: '📍',
    };

    const layer = L.geoJSON(poiData, {
      pointToLayer: (feature, latlng) => {
        const kategori = feature.properties.kategori;
        const icon = L.divIcon({
          html: `<div style="font-size: 24px;">${poiIcons[kategori] || '📍'}</div>`,
          className: 'poi-icon',
          iconSize: [30, 30],
          iconAnchor: [15, 15],
        });

        return L.marker(latlng, { icon });
      },
      onEachFeature: (feature, layer) => {
        const props = feature.properties;
        layer.bindPopup(`
          <div class="p-2">
            <h3 class="font-bold">${props.nama}</h3>
            <p class="text-sm">Kategori: ${props.kategori}</p>
            ${props.alamat ? `<p class="text-sm">${props.alamat}</p>` : ''}
          </div>
        `);

        layer.on('click', () => {
          if (onFeatureClick) onFeatureClick(feature);
        });
      },
    }).addTo(mapRef.current);

    return () => {
      layer.remove();
    };
  }, [isMapReady, poiData, onFeatureClick]);

  return (
    <div className="relative">
      <div
        ref={mapContainerRef}
        style={{ height, width: '100%' }}
        className="rounded-lg shadow-lg z-0"
      />
      {!isMapReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded-lg">
          <p className="text-gray-600">Loading map...</p>
        </div>
      )}
    </div>
  );
}
