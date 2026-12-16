const fs = require('fs');
const postgres = require('postgres');

// Muat DATABASE_URL dari .env.local atau .env
for (const envFile of ['.env.local', '.env']) {
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^DATABASE_URL\s*=\s*["']?(.+?)["']?$/);
      if (m && !process.env.DATABASE_URL) process.env.DATABASE_URL = m[1].trim();
    }
  }
}

function escapeSqlVal(val, udtName) {
  if (val === null || val === undefined) return 'NULL';
  if (udtName === 'geometry' || udtName === 'geography') {
    return `ST_GeomFromEWKT('${String(val).replace(/'/g, "''")}')`;
  }
  if (typeof val === 'number' || typeof val === 'bigint') return String(val);
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
  if (val instanceof Date) return `'${val.toISOString()}'`;
  if (typeof val === 'object') return `'${JSON.stringify(val).replace(/'/g, "''")}'::jsonb`;
  return `'${String(val).replace(/'/g, "''")}'`;
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL tidak ditemukan');
  const sql = postgres(process.env.DATABASE_URL, { ssl: 'require' });

  const tables = await sql`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
      AND table_name <> 'spatial_ref_sys'
    ORDER BY table_name
  `;

  const out = [
    '-- PostGIS Database Dump (Schema + Latest Data)',
    `-- Generated at: ${new Date().toISOString()}`,
    'BEGIN;',
    'CREATE EXTENSION IF NOT EXISTS postgis;',
    ''
  ];

  // Gabungkan skema dasar jika file 01-setup-and-schema.sql ada
  if (fs.existsSync('database/01-setup-and-schema.sql')) {
    out.push('-- === BASE SCHEMA (from 01-setup-and-schema.sql) ===');
    out.push(fs.readFileSync('database/01-setup-and-schema.sql', 'utf8'));
    out.push('');
  }

  out.push('-- === DATA DUMP (LATEST SNAPSHOT) ===');

  for (const { table_name } of tables) {
    const cols = await sql`
      SELECT column_name, udt_name
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = ${table_name}
      ORDER BY ordinal_position
    `;

    const selectExprs = cols.map((c) =>
      c.udt_name === 'geometry' || c.udt_name === 'geography'
        ? `ST_AsEWKT("${c.column_name}") AS "${c.column_name}"`
        : `"${c.column_name}"`
    );

    const rows = await sql.unsafe(`SELECT ${selectExprs.join(', ')} FROM "${table_name}"`);
    out.push(`-- Table: ${table_name} (${rows.length} rows)`);
    if (rows.length > 0) {
      out.push(`TRUNCATE TABLE "${table_name}" RESTART IDENTITY CASCADE;`);
      const colNames = cols.map((c) => `"${c.column_name}"`).join(', ');
      for (const row of rows) {
        const vals = cols.map((c) => escapeSqlVal(row[c.column_name], c.udt_name)).join(', ');
        out.push(`INSERT INTO "${table_name}" (${colNames}) VALUES (${vals});`);
      }
    }
    out.push('');
  }

  out.push('COMMIT;');
  fs.writeFileSync('database/dump_postgis_terbaru.sql', out.join('\n'), 'utf8');
  console.log(`Berhasil membuat database/dump_postgis_terbaru.sql (${tables.length} tabel diekspor).`);
  await sql.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
