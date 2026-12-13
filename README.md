# AI FreelanceHub — Manajemen Basis Data (MBD)

RESTful API untuk platform **AI FreelanceHub** berbasis **Express.js (`Routes → Controllers → Models`)** dan **MySQL (`Stored Procedures`, `Functions`, `Views`, `Indexes`, `Triggers`, `ON DELETE CASCADE`, & `Least Privilege`)**.

---

## Struktur Folder

```text
├── server.js                    # Entry point Express.js (Helmet, CORS, Rate Limit)
├── src/
│   ├── config/db.js             # Koneksi pool MySQL (mysql2/promise)
│   ├── middlewares/             # JWT Auth, RBAC, & Global Error Handler
│   ├── routes/                  # Pemetaan HTTP Method & URL
│   ├── controllers/             # Validasi HTTP, Bcrypt, JWT, & Response JSON
│   └── models/                  # Eksekusi Stored Procedure (CALL ...)
├── sql/
│   ├── freelance_Tabel.sql      # 5 Tabel inti ERD + log_aktivitas (ON DELETE CASCADE)
│   ├── freelance_Function.sql   # 8 Fungsi validasi & kalkulasi
│   ├── freelance_View&index.sql # 6 Views + B-Tree & Fulltext Index
│   ├── freelance_Trigger.sql    # 4 Trigger otomasi audit ke log_aktivitas
│   ├── freelance_Procedure.sql  # Stored Procedures + Transaction (COMMIT/ROLLBACK)
│   ├── freelance_Grant.sql      # Least Privilege (api_freelancer - 10 SP)
│   ├── freelance_Explain.sql    # Analisis EXPLAIN (B+Tree Index vs Full Scan)
│   └── freelance_Test_WhiteBlackBox.sql
├── docs/                        # ERD, Use Case, Cheat Sheet Presentasi, & Laporan Test Case
├── postman/                     # Koleksi Postman siap import
└── tests/                       # Automated White-Box & Black-Box Test Suite
```

---

## Cara Setup & Menjalankan

1. **Import Database MySQL** secara berurutan (lewat Laragon/XAMPP/CLI):
   1. `sql/freelance_Tabel.sql`
   2. `sql/freelance_Function.sql`
   3. `sql/freelance_View&index.sql`
   4. `sql/freelance_Trigger.sql`
   5. `sql/freelance_Procedure.sql`
   6. `sql/freelance_Grant.sql`

2. **Konfigurasi Environment:**
   Salin `.env.example` menjadi `.env`, lalu sesuaikan `DB_PASSWORD` dan `JWT_SECRET`.

3. **Install & Jalankan:**
   ```bash
   npm install
   npm start
   ```

4. **Jalankan Test Suite (White-Box & Black-Box):**
   ```bash
   npm test
   ```

---

## Endpoint RESTful API (Selaras Use Case)

| Use Case | Method | Endpoint | Akses |
| :--- | :---: | :--- | :---: |
| Membuat Akun | `POST` | `/api/pengguna` | Publik |
| Login JWT | `POST` | `/api/auth/login` | Publik |
| Mencari Jasa Freelancer | `GET` | `/api/jasa` | Publik |
| Rekomendasi Jasa AI | `POST` | `/api/rekomendasi` | Klien (JWT) |
| Membuat & Cek Pesanan Jasa | `POST`, `GET` | `/api/pesanan` | Klien (JWT) |
| Konfirmasi Selesai & Rating | `PATCH` | `/api/pesanan/:id` | Klien (JWT) |
| Hapus Akun (Demo Cascade) | `DELETE` | `/api/pengguna/:id` | Pemilik (JWT) |
