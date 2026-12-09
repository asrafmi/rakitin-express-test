const express = require('express');
const { pool, migrate } = require('./db');

const app = express();
const port = process.env.PORT || 8080;

app.use(express.json());

app.get('/', (req, res) => {
  console.log(`${req.method} ${req.url}`);
  res.send(process.env.GREETING || 'Halo dari Rakitin');
});

function needDatabase(req, res, next) {
  if (!pool) return res.status(503).json({ error: 'DATABASE_URL belum diisi' });
  next();
}

// MariaDB menyimpan boolean sebagai 0/1; API tetap mengembalikan true/false.
const toNote = (row) => ({ ...row, done: Boolean(row.done) });

// MariaDB menganggap '1abc' sama dengan 1, jadi id harus dicek sebelum dipakai di query.
app.param('id', (req, res, next, id) => {
  if (!/^\d+$/.test(id)) return res.status(404).json({ error: 'tidak ditemukan' });
  next();
});

// Cek sambungan database dan versi migrasi terakhir.
app.get('/health', needDatabase, async (req, res) => {
  const rows = await pool.query(
    'SELECT name FROM schema_migrations ORDER BY id DESC LIMIT 1',
  );
  res.json({ ok: true, migration: rows[0]?.name ?? null });
});

app.get('/notes', needDatabase, async (req, res) => {
  const rows = await pool.query('SELECT * FROM notes ORDER BY id');
  res.json(rows.map(toNote));
});

app.post('/notes', needDatabase, async (req, res) => {
  const text = String(req.body?.text ?? '').trim();
  if (!text) return res.status(400).json({ error: 'text wajib diisi' });
  const rows = await pool.query(
    'INSERT INTO notes (text) VALUES (?) RETURNING *',
    [text],
  );
  res.status(201).json(toNote(rows[0]));
});

app.patch('/notes/:id', needDatabase, async (req, res) => {
  // MariaDB belum mendukung UPDATE ... RETURNING di versi LTS, jadi dibaca ulang.
  await pool.query('UPDATE notes SET done = ? WHERE id = ?', [
    req.body?.done === true,
    req.params.id,
  ]);
  const rows = await pool.query('SELECT * FROM notes WHERE id = ?', [
    req.params.id,
  ]);
  if (!rows[0]) return res.status(404).json({ error: 'tidak ditemukan' });
  res.json(toNote(rows[0]));
});

app.delete('/notes/:id', needDatabase, async (req, res) => {
  const { affectedRows } = await pool.query('DELETE FROM notes WHERE id = ?', [
    req.params.id,
  ]);
  res.status(affectedRows ? 204 : 404).end();
});

// Express 5 meneruskan error dari handler async ke sini.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Terjadi kesalahan' });
});

// Migrasi dulu, baru terima request. Kalau migrasi gagal, app berhenti dan pod restart.
migrate()
  .then(() => app.listen(port, () => console.log(`Listening on port ${port}`)))
  .catch((err) => {
    console.error('Migrasi gagal:', err.message);
    process.exit(1);
  });
