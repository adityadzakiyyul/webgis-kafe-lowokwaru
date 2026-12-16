const fs = require('fs');
const path = require('path');

const geojson = JSON.parse(fs.readFileSync('survei_100_titik.geojson', 'utf8'));
const photosDir = path.join('public', 'uploads', 'survei');
const photoFiles = fs.readdirSync(photosDir).filter((file) => /^JPEG_\d{17}\.jpg$/i.test(file));

function isInIndonesia([lng, lat]) {
  return lat >= -11 && lat <= 6 && lng >= 95 && lng <= 141;
}

function distanceMeters([lng1, lat1], [lng2, lat2]) {
  const dLat = (lat2 - lat1) * 111000;
  const dLng = (lng2 - lng1) * 111000 * Math.cos(lat1 * Math.PI / 180);
  return Math.sqrt(dLat ** 2 + dLng ** 2);
}

function photoTime(file) {
  const match = file.match(/^JPEG_(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\d{3}\.jpg$/i);
  if (!match) return null;
  const [, year, month, day, hour, minute, second] = match;
  return Date.UTC(+year, +month - 1, +day, +hour, +minute, +second);
}

const availablePhotos = photoFiles
  .map((file) => ({ file, time: photoTime(file) }))
  .filter((photo) => photo.time !== null);
const usedPhotos = new Set();

function matchPhoto(timestamp) {
  const target = Date.parse(timestamp);
  let best = null;
  for (const photo of availablePhotos) {
    if (usedPhotos.has(photo.file)) continue;
    const difference = Math.abs(photo.time - target);
    if (!best || difference < best.difference) best = { ...photo, difference };
  }
  // QField photo and GPS timestamps can differ slightly; reject unrelated photos.
  if (!best || best.difference > 2 * 60 * 1000) return null;
  usedPhotos.add(best.file);
  return `/uploads/survei/${best.file}`;
}

const cleanFeatures = [];
for (const feature of geojson.features) {
  const coords = feature.geometry.coordinates;
  if (!isInIndonesia(coords)) continue;

  cleanFeatures.push({
    type: 'Feature',
    properties: {
      id: feature.properties.fid,
      layer: feature.properties.layer,
      timestamp: feature.properties.timestamp,
      foto: matchPhoto(feature.properties.timestamp),
    },
    geometry: { type: 'Point', coordinates: [coords[0], coords[1]] },
  });
}

const outputDir = path.join('public', 'data');
fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(
  path.join(outputDir, 'survei-clean.json'),
  JSON.stringify({ type: 'FeatureCollection', features: cleanFeatures }, null, 2)
);

console.log(`GPS awal: ${geojson.features.length}`);
console.log(`Titik valid unik: ${cleanFeatures.length}`);
console.log(`Foto terhubung: ${cleanFeatures.filter((feature) => feature.properties.foto).length}`);
console.log('Output: public/data/survei-clean.json');
