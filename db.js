const fs = require('node:fs/promises');
const path = require('node:path');
const mariadb = require('mariadb');

// DATABASE_URL diisi Rakitin saat database dinyalakan. Tanpa itu, app tetap jalan tanpa database.
const url = process.env.DATABASE_URL;
const pool = url ? mariadb.createPool(connectionString(url)) : null;

function connectionString(raw) {
  // Driver hanya menerima mariadb://, sedangkan mysql:// juga lazim dipakai.
  const normalized = raw.replace(/^mysql:/, 'mariadb:');
  // Dicek di sini karena pesan error driver ikut mencetak URL beserta password.
  if (!normalized.startsWith('mariadb://')) {
    throw new Error('DATABASE_URL harus berawalan mariadb:// atau mysql://');
  }
  const separator = normalized.includes('?') ? '&' : '?';
  return `${normalized}${separator}connectionLimit=5&timezone=Z`;
}

// Jalankan migrasi yang belum pernah dijalankan. Aman dipanggil tiap start.
// Satu file di migrations/ berisi satu statement SQL, dijalankan urut nama file.
async function migrate() {
  if (!pool) return false;
  const conn = await pool.getConnection();
  try {
    // Kunci supaya dua pod yang start bersamaan tidak menjalankan migrasi yang sama.
    const [lock] = await conn.query(
      "SELECT GET_LOCK(CONCAT(DATABASE(), '.migrate'), 60) AS ok",
    );
    if (Number(lock.ok) !== 1) throw new Error('kunci migrasi tidak didapat');

    try {
      await conn.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
          id int AUTO_INCREMENT PRIMARY KEY,
          name varchar(255) NOT NULL UNIQUE,
          run_at timestamp NOT NULL DEFAULT current_timestamp()
        )
      `);
      const rows = await conn.query('SELECT name FROM schema_migrations');
      const applied = new Set(rows.map((row) => row.name));

      const dir = path.join(__dirname, 'migrations');
      const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.sql'));
      let count = 0;
      for (const file of files.sort()) {
        const name = path.basename(file, '.sql');
        if (applied.has(name)) continue;
        await conn.query(await fs.readFile(path.join(dir, file), 'utf8'));
        await conn.query('INSERT INTO schema_migrations (name) VALUES (?)', [
          name,
        ]);
        count += 1;
      }
      console.log(`Migrasi selesai, baru dijalankan: ${count}`);
    } finally {
      await conn.query("SELECT RELEASE_LOCK(CONCAT(DATABASE(), '.migrate'))");
    }
  } finally {
    await conn.release();
  }
  return true;
}

module.exports = { pool, migrate };

// `npm run migrate`: jalankan migrasi saja, tanpa server.
if (require.main === module) {
  migrate()
    .then((ran) => {
      if (!ran) console.log('DATABASE_URL belum diisi');
    })
    .catch((err) => {
      console.error('Migrasi gagal:', err.message);
      process.exitCode = 1;
    })
    .finally(() => pool?.end());
}
