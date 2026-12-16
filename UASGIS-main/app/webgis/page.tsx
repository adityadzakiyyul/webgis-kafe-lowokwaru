'use client';

import dynamic from 'next/dynamic';

const MapView = dynamic(() => import('./map-view'), { ssr: false });

export default function WebGISPage() {
  return (
    <main className="min-h-screen p-6 md:p-8">
      <div className="mx-auto max-w-7xl">
        <a className="text-sm text-blue-600 hover:underline" href="/">← Dashboard</a>
        <h1 className="mt-3 text-3xl font-bold">WebGIS Titik Survei</h1>
        <p className="mt-2 text-slate-600">
          Titik GPS valid dari QField. Klik marker untuk melihat foto survei.
        </p>
        <MapView />
      </div>
    </main>
  );
}
