const fs = require('fs');
const path = require('path');

function findJpgs(dir, list = []) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory() && f !== 'node_modules' && f !== '.git') {
      findJpgs(p, list);
    } else if (f.toLowerCase().endsWith('.jpg')) {
      list.push(p);
    }
  }
  return list;
}

function extractExifGps(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;

  let offset = 2;
  while (offset < buf.length - 4) {
    if (buf[offset] !== 0xff) break;
    const marker = buf[offset + 1];
    const len = buf.readUInt16BE(offset + 2);
    if (marker === 0xe1 && buf.toString('ascii', offset + 4, offset + 10) === 'Exif\0\0') {
      const tiffStart = offset + 10;
      const littleEndian = buf.toString('ascii', tiffStart, tiffStart + 2) === 'II';
      const readU16 = (o) => (littleEndian ? buf.readUInt16LE(o) : buf.readUInt16BE(o));
      const readU32 = (o) => (littleEndian ? buf.readUInt32LE(o) : buf.readUInt32BE(o));

      const readRational = (o) => {
        const num = readU32(o);
        const den = readU32(o + 4);
        return den ? num / den : 0;
      };

      const ifd0Offset = readU32(tiffStart + 4);
      const numEntries = readU16(tiffStart + ifd0Offset);
      let gpsIfdOffset = null;

      for (let i = 0; i < numEntries; i++) {
        const entryOffset = tiffStart + ifd0Offset + 2 + i * 12;
        if (readU16(entryOffset) === 0x8825) {
          gpsIfdOffset = readU32(entryOffset + 8);
          break;
        }
      }
      if (!gpsIfdOffset) return null;

      const gpsEntries = readU16(tiffStart + gpsIfdOffset);
      let latRef = 'N', lngRef = 'E', latVals = null, lngVals = null;

      for (let i = 0; i < gpsEntries; i++) {
        const entryOffset = tiffStart + gpsIfdOffset + 2 + i * 12;
        const tag = readU16(entryOffset);
        const valOffset = readU32(entryOffset + 8);

        if (tag === 1) latRef = String.fromCharCode(buf[entryOffset + 8]);
        if (tag === 2) {
          const base = tiffStart + valOffset;
          latVals = [readRational(base), readRational(base + 8), readRational(base + 16)];
        }
        if (tag === 3) lngRef = String.fromCharCode(buf[entryOffset + 8]);
        if (tag === 4) {
          const base = tiffStart + valOffset;
          lngVals = [readRational(base), readRational(base + 8), readRational(base + 16)];
        }
      }

      if (!latVals || !lngVals) return null;
      let lat = latVals[0] + latVals[1] / 60 + latVals[2] / 3600;
      let lng = lngVals[0] + lngVals[1] / 60 + lngVals[2] / 3600;
      if (latRef === 'S') lat = -lat;
      if (lngRef === 'W') lng = -lng;
      return { lat, lng };
    }
    offset += 2 + len;
  }
  return null;
}

const sessionPhotos = findJpgs('.')
  .filter((f) => {
    const name = path.basename(f);
    return name.startsWith('JPEG_2026121609') || name.startsWith('JPEG_2026121610');
  })
  .sort((a, b) => path.basename(a).localeCompare(path.basename(b)));

const sqlLines = ['BEGIN;'];
let validCount = 0;

sessionPhotos.forEach((file, idx) => {
  const gps = extractExifGps(file);
  const kode = `TPS-190-${String(86 + idx).padStart(3, '0')}`;
  const fileName = path.basename(file);
  if (gps) {
    validCount++;
    sqlLines.push(
      `-- ${kode} (${fileName})\n` +
      `UPDATE titik_survei SET latitude = ${gps.lat.toFixed(7)}, longitude = ${gps.lng.toFixed(7)}, geom = ST_SetSRID(ST_MakePoint(${gps.lng.toFixed(7)}, ${gps.lat.toFixed(7)}), 4326) WHERE kode_titik = '${kode}';`
    );
  }
});

sqlLines.push('COMMIT;');
const outSql = sqlLines.join('\n');
fs.writeFileSync('scripts/update-190-exif.sql', outSql, 'utf8');

console.log(`Berhasil mengekstrak ${validCount} koordinat GPS EXIF ke scripts/update-190-exif.sql\n`);
console.log(outSql);
