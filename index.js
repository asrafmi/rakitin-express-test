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

// Cek sambungan database dan versi migrasi terakhir.
app.get('/health', needDatabase, async (req, res) => {
  const { rows } = await pool.query(
    'SELECT name FROM pgmigrations ORDER BY id DESC LIMIT 1',
  );
  res.json({ ok: true, migration: rows[0]?.name ?? null });
});

app.get('/notes', needDatabase, async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM notes ORDER BY id');
  res.json(rows);
});

app.post('/notes', needDatabase, async (req, res) => {
  const text = String(req.body?.text ?? '').trim();
  if (!text) return res.status(400).json({ error: 'text wajib diisi' });
  const { rows } = await pool.query(
    'INSERT INTO notes (text) VALUES ($1) RETURNING *',
    [text],
  );
  res.status(201).json(rows[0]);
});

app.patch('/notes/:id', needDatabase, async (req, res) => {
  const { rows } = await pool.query(
    'UPDATE notes SET done = $1 WHERE id = $2 RETURNING *',
    [req.body?.done === true, req.params.id],
  );
  if (!rows[0]) return res.status(404).json({ error: 'tidak ditemukan' });
  res.json(rows[0]);
});

app.delete('/notes/:id', needDatabase, async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM notes WHERE id = $1', [
    req.params.id,
  ]);
  res.status(rowCount ? 204 : 404).end();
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
