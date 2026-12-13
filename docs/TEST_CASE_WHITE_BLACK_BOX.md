# Rancangan & Laporan Test Case White-Box & Black-Box (FreelanceHub)

Dokumen ini merangkum arsitektur final yang **selaras dengan ERD & Use Case** serta hasil pengujian **Black-Box** dan **White-Box** untuk seluruh komponen basis data (**Function, Trigger, Cascade Delete, Stored Procedure, Least Privilege**) dan **RESTful API** (`Express.js + JWT + Bcrypt + Helmet`).

---

## 1. Penyelarasan dengan ERD & Use Case

1. **ERD (5 Tabel Inti + 1 Tabel `log_aktivitas` di [UML AI FREELANCE HUB.drawio](file:///D:/Kuliah%20ITK/Semester%205/MBD/UML%20AI%20FREELANCE%20HUB.drawio)):**
   - 5 Tabel inti: `pengguna`, `kategori`, `jasa`, `rekomendasi_ai`, `pesanan`.
   - 1 Tabel pendukung Trigger: `log_aktivitas` (sudah disinkronkan ke diagram ERD `.drawio`).
   - Relasi `jasa.id_pengguna -> pengguna`, `pesanan.id_pengguna -> pengguna`, dan `pesanan.id_jasa -> jasa` menggunakan `ON DELETE CASCADE` sehingga menghapus Freelancer otomatis menghapus jasa dan pesanan terkait.
2. **Trigger (`freelance_Trigger.sql`):**
   - Validasi sepenuhnya dikerjakan oleh **Function** (`freelance_Function.sql`) dan **Procedure** (`freelance_Procedure.sql`).
   - **Trigger** murni melakukan pencatatan otomatis ke `log_aktivitas` saat `INSERT jasa`, `INSERT pesanan`, `UPDATE pesanan`, dan `DELETE pengguna`.
3. **RESTful API Selaras Use Case (`UseCase.drawio.png` + Auth & Cascade Demo):**
   - `GET /jasa` â€” *Mencari Jasa Freelancer*
   - `POST /rekomendasi` â€” *Mendapatkan Rekomendasi Jasa Freelancer*
   - `POST /pesanan` â€” *Membuat Pesanan Jasa Freelancer*
   - `PATCH /pesanan/:id_pesanan` â€” *Mengkonfirmasi Penyelesaian Pesanan* (`status: "Selesai"`) & *Memberikan Rating Skor* (`skor_rating`)
   - `POST /pengguna` â€” *Membuat Akun* (`bcrypt`)
   - `POST /login` â€” Login JWT (`bcrypt` + dukungan akun seed `SHA2`)
   - `DELETE /pengguna/:id_pengguna` â€” Demo *Cascade Delete* Freelancer/Klien + audit `log_aktivitas`
4. **Least Privilege (`freelance_Grant.sql`):**
   - User `api_freelancer` hanya diberi `GRANT EXECUTE` pada 9 Stored Procedure yang dipakai API.

---

## 2. Daftar Test Case Black-Box & White-Box (`test_suite.js`)

| ID | Kategori | Skenario Pengujian | Expected Result |
| :--- | :--- | :--- | :--- |
| **BB-FN-01..05** | Black-Box (Function) | `cek_email_terdaftar`, `cek_rating` (`0.9`, `1.0`, `5.0`, `5.1`), `cek_harga_valid` (`1`, `0`, `-500`, `NULL`), `cek_kategori`, `hitung_total_harga`, `cek_freelancer`, `cek_klien` | Semua nilai valid & boundary tepat |
| **WB-PR-01..09** | White-Box (Procedure) | Jalur sukses & cabang error (`SIGNAL 45000`) pada `membuat_akun`, `mengubah_pengguna`, `membuat_jasa`, `mengubah_jasa`, `mendapatkan_rekomendasi`, `daftar_rekomendasi`, `menghapus_rekomendasi`, `membuat_pesanan`, `mengkonfirmasi_pesanan`, `memberikan_rating`, `membatalkan_pesanan`, `menghapus_pesanan`, `menghapus_kategori` | Semua cabang sukses & error terpenuhi |
| **TG-01..02** | Trigger (Side-Effect) | `trg_jasa_after_insert`, `trg_pesanan_after_insert`, `trg_pesanan_after_update` | `log_aktivitas` terisi otomatis |
| **CD-01..02** | Cascade + Trigger | `menghapus_jasa` & `menghapus_pengguna` (Freelancer) | Jasa & pesanan ikut terhapus (`0` sisa) + audit `DELETE` masuk `log_aktivitas` |
| **API-SEC-01** | Security (Express) | Header `helmet` (`x-content-type-options: nosniff`) | `200 OK` + header aman |
| **API-UC6-01 & AUTH** | REST API (Auth & RBAC) | `POST /pengguna` (`bcrypt`), `POST /login` (`bcrypt` & `SHA2`, `401` salah sandi), `401` tanpa token, `403` salah peran | `201`, `200 + JWT`, `401`, `403` |
| **API-UC1-01** | REST API (Use Case 1) | `GET /jasa` paginated (`200 OK`) & validasi (`400 Bad Request`) | `200`, `400` |
| **API-UC2-01** | REST API (Use Case 2) | `POST /rekomendasi` | `201 Created` |
| **API-UC35-01** | REST API (Use Case 3â€“5) | `POST /pesanan` -> `PATCH` Selesai -> `PATCH` Rating | `201`, `200`, `200` |
| **API-DEL-01** | REST API (Cascade) | `DELETE /pengguna/:id_pengguna` | Cascade hapus jasa+pesanan & log `DELETE` |

---

## 3. Cara Menjalankan Pengujian
```powershell
node test_suite.js
```
