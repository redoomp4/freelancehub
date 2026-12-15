# Rancangan & Laporan Test Case White-Box & Black-Box (FreelanceHub)

Dokumen ini merangkum arsitektur final yang **selaras dengan ERD & Use Case** serta hasil pengujian **Black-Box** dan **White-Box** (total **36 test case**) untuk seluruh komponen basis data (**Function, Trigger, ON DELETE CASCADE, Stored Procedure, Least Privilege**) dan **RESTful API** (`Express.js + JWT + Bcrypt + Helmet`).

---

## 1. Penyelarasan dengan ERD & Use Case

1. **ERD (5 Tabel Inti + 1 Tabel `log_aktivitas` di [UML AI FREELANCE HUB.drawio](file:///D:/Kuliah%20ITK/Semester%205/MBD/docs/UML%20AI%20FREELANCE%20HUB.drawio)):**
   - 5 Tabel inti: `pengguna`, `kategori`, `jasa`, `rekomendasi_ai`, `pesanan`.
   - 1 Tabel pendukung Trigger: `log_aktivitas` (sinkron ke diagram ERD `.drawio`).
   - Relasi `jasa`, `rekomendasi_ai`, dan `pesanan` dijaga dengan Foreign Key, sementara penghapusan otomatis data anak (saat Freelancer, Klien, atau Jasa dihapus) ditangani secara eksplisit oleh Trigger `BEFORE DELETE`.
2. **Trigger (`sql/freelance_Trigger.sql`):**
   - Validasi sepenuhnya dikerjakan oleh **Function** (`sql/freelance_Function.sql`) dan **Procedure** (`sql/freelance_Procedure.sql`).
   - **Trigger** murni melakukan aksi otomatis ke tabel lain: mencatat ke `log_aktivitas` (`INSERT jasa`, `INSERT pesanan`, `UPDATE pesanan`) serta otomatis menghapus data terkait (`pesanan`, `rekomendasi_ai`, `jasa`) dan mencatat audit saat `BEFORE DELETE jasa` dan `BEFORE DELETE pengguna`.
3. **RESTful API Selaras Use Case (`UseCase.drawio.png` + Auth & Cascade Demo):**
   - `GET /jasa` — *Mencari Jasa Freelancer*
   - `POST /rekomendasi` — *Mendapatkan Rekomendasi Jasa Freelancer*
   - `POST /pesanan` & `GET /pesanan` — *Membuat & Mengecek Pesanan Jasa Freelancer*
   - `PATCH /pesanan/:id_pesanan` — *Mengkonfirmasi Penyelesaian Pesanan* (`status: "Selesai"`) & *Memberikan Rating Skor* (`skor_rating`)
   - `POST /pengguna` — *Membuat Akun* (`bcrypt`)
   - `POST /login` — Login JWT (`bcrypt` + dukungan akun seed `SHA2`)
   - `DELETE /pengguna/:id_pengguna` — Demo *Cascade Delete* Freelancer/Klien + audit `log_aktivitas`
4. **Least Privilege (`sql/freelance_Grant.sql`):**
   - User `api_freelancer` hanya diberi `GRANT EXECUTE` pada 10 Stored Procedure yang dipakai API.

---

## 2. Daftar 36 Test Case Black-Box & White-Box (`tests/test_suite.js`)

| ID | Kategori | Skenario Pengujian | Expected Result |
| :--- | :--- | :--- | :--- |
| **BB-FN-01..05** | Black-Box (Function) | `cek_email_terdaftar`, `cek_rating` (`0.9`, `1.0`, `5.0`, `5.1`), `cek_harga_valid` (`1`, `0`, `-500`, `NULL`), `cek_kategori`, `hitung_total_harga`, `cek_freelancer`, `cek_klien` | Semua nilai valid & boundary tepat |
| **WB-PR-01..09** | White-Box (Procedure) | Jalur sukses & cabang error (`SIGNAL 45000`) pada `membuat_akun`, `mengubah_pengguna`, `membuat_jasa`, `mengubah_jasa`, `mendapatkan_rekomendasi`, `daftar_rekomendasi`, `menghapus_rekomendasi`, `membuat_pesanan`, `mengkonfirmasi_pesanan`, `memberikan_rating`, `membatalkan_pesanan`, `menghapus_pesanan`, `menghapus_kategori` | Semua cabang sukses & error terpenuhi |
| **WB-PR-10** | White-Box (Procedure) | `login_pengguna` (salah & benar) serta `logout_pengguna` (berhasil & logout kedua ditolak) | `@id_login` valid & cabang error sesuai |
| **WB-PR-11** | White-Box (Procedure) | Double konfirmasi pesanan `Selesai` & Freelancer mencoba mengubah status jadi `Selesai` | Ditolak `SIGNAL 45000` |
| **TG-01..02** | Trigger (Side-Effect) | `trg_jasa_after_insert`, `trg_pesanan_after_insert`, `trg_pesanan_after_update` | `log_aktivitas` terisi otomatis |
| **CD-01..03** | Cascade Delete + Trigger | `menghapus_jasa`, `menghapus_pengguna` (Freelancer), & `menghapus_pengguna` (Klien) | Jasa/pesanan/rekomendasi terkait terhapus otomatis (`0` sisa), jasa tetap utuh saat Klien dihapus, audit `DELETE` masuk `log_aktivitas` |
| **API-SEC-01** | Security (Express) | Header `helmet` (`x-content-type-options: nosniff`) | `200 OK` + header aman |
| **API-SEC-02..03** | Security (IDOR) | Klien B ubah pesanan Klien A (`400`) & User B hapus akun User A (`403`) | Cross-user access diblokir |
| **API-SEC-04** | Security (SQLi) | `GET /jasa?kata_kunci=' OR 1=1 --` | `200 OK`, `total=0`, tabel `jasa` tetap utuh |
| **API-SEC-05** | Security (Express) | Token JWT palsu (`401`) & endpoint tidak ada (`404`) | `401`, `404` |
| **API-VAL-01..03** | REST API (Validation) | Sandi `<6`, email invalid, peran `Admin`; `kata_kunci >100`, `page=0`, `limit=101`, `batas_harga=abc`; rating `6.0`/`0.5`, body kosong, `id_kategori=999` | Semua ditolak `400 Bad Request` |
| **API-UC6-01 & AUTH** | REST API (Auth & RBAC) | `POST /pengguna` (`bcrypt`), `POST /login` (`bcrypt` & `SHA2`, `401` salah sandi), `401` tanpa token, `403` salah peran | `201`, `200 + JWT`, `401`, `403` |
| **API-UC1-01** | REST API (Use Case 1) | `GET /jasa` paginated (`200 OK`) & validasi (`400 Bad Request`) | `200`, `400` |
| **API-UC2-01** | REST API (Use Case 2) | `POST /rekomendasi` | `201 Created` |
| **API-UC35-01** | REST API (Use Case 3–5) | `POST` & `GET /pesanan` → `PATCH` Selesai → `PATCH` Rating | `201`, `200`, `200`, `200` |
| **API-DEL-01** | REST API (Cascade) | `DELETE /pengguna/:id_pengguna` | Cascade hapus jasa+pesanan & log `DELETE` |

---

## 3. Cara Menjalankan Pengujian
Pastikan MySQL Laragon dan server (`npm start`) berjalan, lalu jalankan:
```powershell
npm test
```
