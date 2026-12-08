const { Pool } = require('pg');

// DATABASE_URL diisi Rakitin saat database dinyalakan. Tanpa itu, app tetap jalan tanpa database.
const url = process.env.DATABASE_URL;
const pool = url ? new Pool({ connectionString: url, max: 5 }) : null;

// Jalankan migrasi yang belum pernah dijalankan. Aman dipanggil tiap start.
// node-pg-migrate berformat ESM, jadi dimuat dengan import().
async function migrate() {
  if (!url) return false;
  const { runner } = await import('node-pg-migrate');
  const done = await runner({
    databaseUrl: url,
    dir: 'migrations',
    direction: 'up',
    migrationsTable: 'pgmigrations',
    log: () => {},
  });
  console.log(`Migrasi selesai, baru dijalankan: ${done.length}`);
  return true;
}

module.exports = { pool, migrate };
