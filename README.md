# rakitin-express-test

App Express kecil untuk menguji Rakitin, dengan PostgreSQL dan migrasi.

- Tanpa `DATABASE_URL`, app tetap jalan: hanya `/` yang berfungsi, endpoint lain membalas 503.
- Dengan `DATABASE_URL` (diisi Rakitin saat pilihan database dinyalakan), migrasi di [migrations/](migrations) dijalankan otomatis tiap start, sebelum app menerima request.

| Endpoint | Fungsi |
|---|---|
| `GET /` | Salam |
| `GET /health` | Cek database dan nama migrasi terakhir |
| `GET /notes` | Daftar catatan |
| `POST /notes` | Tambah, body `{"text": "..."}` |
| `PATCH /notes/:id` | Tandai selesai, body `{"done": true}` |
| `DELETE /notes/:id` | Hapus |

Migrasi baru: `npx node-pg-migrate create nama-migrasi --migration-file-language sql -m migrations`.
Lokal: `DATABASE_URL=postgresql://user:pass@localhost:5432/db npm start`.
