# rakitin-express-test

App Express kecil untuk menguji Rakitin, dengan MariaDB dan migrasi.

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

Butuh MariaDB 10.5 ke atas. `DATABASE_URL` boleh berawalan `mariadb://` atau `mysql://`.

Migrasi baru: tambah file `migrations/<timestamp>_nama-migrasi.sql`. Isi satu statement per file, karena DDL di MariaDB tidak bisa di-rollback. Tidak ada migrasi turun.

Lokal: `DATABASE_URL=mariadb://user:pass@localhost:3306/db npm start`. Migrasi saja: `npm run migrate`.
