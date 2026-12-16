const cards = [
  { href: '/webgis', title: 'WebGIS', text: 'Peta titik survei, foto, kriteria, dan kelas kesesuaian.', icon: '⌖', tone: 'blue' },
  { href: '/survei', title: 'Data Survei', text: 'Tabel 110 titik dari PostGIS dengan pencarian.', icon: '▤', tone: 'violet' },
  { href: '/wp', title: 'Weighted Product', text: 'Ranking, distribusi kelas, dan sensitivitas SINTETIS.', icon: '↗', tone: 'emerald' },
  { href: '/validasi', title: 'Validasi', text: 'Perbandingan 15 lokasi dengan penilaian narasumber.', icon: '✓', tone: 'amber' },
];

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 p-6 md:p-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div><span className="badge">GIS • LOWOKWARU</span><h1 className="mt-3 text-4xl font-black tracking-tight text-slate-950">Analisis lokasi kuliner</h1><p className="mt-2 max-w-xl text-slate-600">Dashboard WebGIS untuk mengelola survei lapangan dan menilai kesesuaian lokasi.</p></div>
          <a href="/webgis" className="button-primary">Buka peta →</a>
        </header>
        <div className="mt-8 grid gap-4 sm:grid-cols-3"><div className="stat"><b>110</b><span>Titik survei</span></div><div className="stat"><b>6</b><span>Kriteria penilaian</span></div><div className="stat"><b>5</b><span>Kelas kesesuaian</span></div></div>
        <section className="mt-8 grid gap-5 md:grid-cols-3">{cards.map((card) => <a key={card.href} href={card.href} className="group card p-6"><div className={`icon ${card.tone}`}>{card.icon}</div><h2 className="mt-5 text-xl font-bold text-slate-950">{card.title}<span className="ml-2 text-blue-500 transition group-hover:ml-3">→</span></h2><p className="mt-2 text-sm leading-6 text-slate-600">{card.text}</p></a>)}</section>
        <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900"><b>Catatan data:</b> GPS dan foto berasal dari survei. Nilai kriteria, bobot, ranking, layer kosong, dan sensitivitas diberi label <b>SINTETIS</b> untuk kebutuhan demo deadline.</div>
      </div>
    </main>
  );
}
