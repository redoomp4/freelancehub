# Cheat Sheet & Panduan Presentasi Jalur Langit MBD — AI FreelanceHub

Panduan ini disusun khusus untuk presentasi **AI FreelanceHub** (Express.js + MySQL) sesuai **Use Case (`UseCase.drawio.png`)**, **ERD (`UML AI FREELANCE HUB.drawio`)**, dan arsitektur **Routes → Controller → Model → Stored Procedure**.

---

## 1. Fundamental Alur Data & Endpoint di Postman

Sistem Anda memiliki **1 Aktor Utama (`Klien`)** di Use Case (`UseCase.drawio.png`) dengan **6 Use Case** (+ Login JWT & Demo Auto-Delete via Trigger). Saat demo di Postman, jalankan urut dari atas ke bawah:

1. **Use Case 6 — Membuat Akun (`POST /pengguna`)**  
   Klien mendaftarkan akun baru (password langsung di-hash dengan `bcryptjs` di Controller sebelum disimpan oleh prosedur `membuat_akun`).
2. **Autentikasi JWT (`POST /login`)**  
   Klien login menggunakan email & kata sandi. Server mengembalikan **JWT `token`** untuk dipakai di header `Authorization: Bearer <token>` pada endpoint berikutnya.
3. **Use Case 1 — Mencari Jasa Freelancer (`GET /jasa?kata_kunci=website&batas_harga=1000000`)**  
   Klien mencari jasa berdasarkan kata kunci dan batas harga maksimal (mendukung pagination `page` & `limit`).
4. **Use Case 2 — Mendapatkan Rekomendasi Jasa Freelancer (`POST /rekomendasi`)**  
   Klien mengirim `id_kategori` (misal `1`), sistem memilih jasa terbaik berdasarkan rata-rata rating tertinggi lalu harga termurah, dan menyimpannya ke tabel `rekomendasi_ai`.
5. **Use Case 3 — Membuat & Mengecek Pesanan Jasa (`POST /pesanan` & `GET /pesanan`)**  
   Klien memilih `id_jasa` dan `batas_waktu` untuk membuat pesanan baru (`hitung_total_harga(id_jasa)`), lalu dapat mengecek daftar & status pesanannya sendiri lewat `GET /pesanan` (`CALL mencari_pesanan`).
6. **Use Case 4 — Mengkonfirmasi Penyelesaian Pesanan (`PATCH /pesanan/:id_pesanan`)**  
   Klien mengirim `{ "status": "Selesai" }` untuk menyelesaikan pesanan yang berstatus `'Diproses'`.
7. **Use Case 5 — Memberikan Rating Skor (`PATCH /pesanan/:id_pesanan`)**  
   Klien mengirim `{ "skor_rating": 5.0 }` untuk memberi nilai `1..5` pada pesanan yang sudah `'Selesai'`.
8. **Demo Auto-Delete via Trigger (`DELETE /pengguna/:id_pengguna`)**  
   Menghapus akun otomatis memicu Trigger `trg_pengguna_before_delete` yang menghapus `pesanan`, `rekomendasi_ai`, & `jasa` terkait serta mencatat audit ke `log_aktivitas`.

> **JEBAKAN PAK BOWO SAAT TES POSTMAN!**
> Jika Pak Bowo bertanya: *"Dapat `id_jasa` atau `id_pesanan` ini dari mana?"*
> - **JANGAN JAWAB:** *"Dari tabel database, Pak!"*
> - **JAWAB YANG BENAR:** *"Data `id_jasa` didapat dari **response JSON endpoint `GET /jasa`** (atau `POST /rekomendasi`) yang baru kita panggil sebelumnya, Pak. Lalu `id_pesanan` didapat dari **response body `POST /pesanan`** sebelumnya, sedangkan `id_klien` diambil otomatis dari **token JWT hasil `POST /login`**."*

---

## 2. Bedah Kode Express.js (`Routes → Controller → Model`)

Saat diminta membuka VS Code, tunjukkan alur 3 lapis di folder `src/`:

* **Entry Point (`server.js`):**
  Menyiapkan middleware keamanan (`helmet`, `cors`, `rateLimit`), `express.json()`, lalu memasang route `/login`, `/pengguna`, `/jasa`, `/pesanan`, dan `/rekomendasi`, serta middleware `errorHandler` (`src/middlewares/error.middleware.js`).
* **Routes (`src/routes/*.routes.js`):**
  Peta navigasi URL. Tugasnya **hanya** memetakan HTTP Method (`GET`, `POST`, `PATCH`, `DELETE`) dan middleware autentikasi (`authenticateToken`, `authorizeRole('Klien')`) ke Controller.
* **Controller (`src/controllers/*.controller.js`):**
  Olah logika HTTP. Mengambil input dari `req.params`, `req.query`, `req.body`, dan `req.user` (dari token JWT), melakukan validasi awal, memanggil Model, lalu mengembalikan JSON + HTTP Status Code (`200`, `201`, `400`, `401`, `403`, `500`).
* **Model (`src/models/*.model.js`):**
  Satu-satunya tempat yang berbicara ke MySQL melalui `pool.query('CALL ...')` (`src/config/db.js`). Controller tidak menyentuh SQL langsung.

### Beda `SELECT` Biasa vs `SELECT VIEW` (contoh `view_daftar_jasa` & `view_status_pesanan`)
- **`SELECT` Biasa:** Backend atau prosedur harus menulis `JOIN` antar tabel (`jasa` + `kategori` + `pengguna`) berulang kali.
- **`SELECT VIEW`:** Query `JOIN` rumit sudah dibungkus menjadi tabel virtual di `sql/freelance_View&index.sql` (`view_daftar_jasa`, `view_status_pesanan`, `view_riwayat_rekomendasi`, `view_daftar_pengguna`). Di prosedur (`mencari_jasa`, `mencari_pesanan`, `mendapatkan_rekomendasi`), cukup `SELECT ... FROM view_daftar_jasa`, sehingga kode lebih bersih, konsisten, dan kolom sensitif (`kata_sandi`) tersembunyi.

---

## 3. Bedah SQL Database (JOIN, Function, Procedure, Transaction, Trigger, Privilege)

1. **Konsep JOIN di Proyek Ini:**
   - **`INNER JOIN`** (di `view_daftar_jasa` dan `view_status_pesanan`): Mengambil data yang pasti punya pasangan valid di kedua tabel (`jasa` pasti punya `kategori` dan `pengguna` pemilik jasa).
   - **`LEFT JOIN`** (di `view_daftar_kategori` dan `mendapatkan_rekomendasi`): Tetap menampilkan kategori/jasa meskipun belum ada jasa atau belum punya pesanan/rating (`AVG(p.skor_rating)` bernilai `NULL`).
2. **Beda `FUNCTION` vs `STORED PROCEDURE`:**
   - **Function (`sql/freelance_Function.sql`):** Wajib mengembalikan 1 nilai skalar lewat `RETURN`, dipanggil di dalam `SELECT` atau di dalam kondisi `IF` prosedur, dan **tidak bisa** mengatur transaksi (`COMMIT`/`ROLLBACK`). Contoh di sini: `cek_klien`, `cek_freelancer`, `cek_rating`, `cek_harga_valid`, `hitung_total_harga`.
   - **Stored Procedure (`sql/freelance_Procedure.sql`):** Dipanggil dengan `CALL`, bisa mengembalikan tabel hasil (`SELECT`), dan **bisa** mengontrol transaksi penuh (`START TRANSACTION`, `COMMIT`, `ROLLBACK`).
3. **Anatomi Transaction di Prosedur (`membuat_pesanan`, `mengkonfirmasi_pesanan`, `memberikan_rating`, `menghapus_pengguna`):**
   - `START TRANSACTION;` membuka transaksi atomik (semua sukses atau semua batal).
   - `SELECT ... FOR UPDATE;` mengunci baris yang sedang diproses agar tidak terjadi bentrok (*race condition*) saat 2 request masuk bersamaan.
   - `SIGNAL SQLSTATE '45000'` melempar error bisnis saat validasi gagal, yang langsung ditangkap `DECLARE EXIT HANDLER FOR SQLEXCEPTION` untuk mengeksekusi **`ROLLBACK;`** lalu `RESIGNAL;` ke Express (dikembalikan sebagai HTTP `400`).
   - Jika semua langkah aman, **`COMMIT;`** menyimpan perubahan secara permanen.
4. **Trigger (`sql/freelance_Trigger.sql`):**
   - Sesuai arahan dosen: **Trigger bukan untuk validasi** (validasi ada di Function & Procedure). Trigger berjalan otomatis ketika ada perubahan data yang mempengaruhi tabel lain:
     - `trg_jasa_after_insert` (`AFTER INSERT ON jasa` — mencatat jasa baru ke `log_aktivitas`)
     - `trg_jasa_before_delete` (`BEFORE DELETE ON jasa` — otomatis menghapus `pesanan` & `rekomendasi_ai` milik jasa tersebut lalu mencatat ke `log_aktivitas`)
     - `trg_pesanan_after_insert` (`AFTER INSERT ON pesanan` — mencatat pesanan baru ke `log_aktivitas`)
     - `trg_pesanan_after_update` (`AFTER UPDATE ON pesanan` — mencatat perubahan status & rating ke `log_aktivitas`)
     - `trg_pengguna_before_delete` (`BEFORE DELETE ON pengguna` — otomatis menghapus `pesanan`, `rekomendasi_ai`, & `jasa` terkait sebelum pengguna dihapus lalu mencatat ke `log_aktivitas`).
5. **User Privilege, `SECURITY DEFINER`, & Konsep Row-Level Security (RLS) (`sql/freelance_Grant.sql`):**
   - **Least Privilege:** Express **tidak** login sebagai `root`, melainkan user `api_freelancer`@`localhost` yang hanya diberi hak **`GRANT EXECUTE`** pada **10 Stored Procedure** Use Case API (tanpa akses langsung `SELECT`, `DELETE`, atau `DROP TABLE` ke tabel fisik).
   - **`SECURITY DEFINER`:** Di MySQL, Stored Procedure secara default berjalan dengan `SQL SECURITY DEFINER` (hak akses pembuat prosedur/admin). Itulah sebabnya `api_freelancer` tetap bisa memproses transaksi lewat `CALL` tanpa perlu diberi akses langsung ke tabel fisik!
   - **Konsep Row-Level Security (RLS):** Setiap endpoint terproteksi mengambil `req.user.id_pengguna` langsung dari token JWT dan meneruskannya ke klausa `WHERE id_pengguna = id_klien` (pada `mencari_pesanan`, `mengkonfirmasi_pesanan`, `memberikan_rating`), sehingga Klien A tidak pernah bisa melihat atau mengubah baris pesanan milik Klien B.
6. **Query Optimization & `EXPLAIN` (`sql/freelance_Explain.sql`):**
   - File khusus `sql/freelance_Explain.sql` membuktikan perbedaan performa menggunakan **B+Tree Index** (`type: ref` / `range`) dibandingkan **Full Table Scan** (`IGNORE INDEX` → `type: ALL` + `Using filesort`) serta *View Merge* pada `view_daftar_jasa`.

---

## 4. Kamus Singkat Klausa SQL yang Dipakai di Proyek Ini

| Klausa / Perintah | Arti Singkat | Dipakai di File |
| :--- | :--- | :--- |
| `DELIMITER //` | Mengubah pemisah akhir perintah sementara agar `;` di dalam blok `BEGIN...END` tidak memutus pembuatan prosedur/fungsi/trigger | `Function`, `Trigger`, `Procedure` |
| `DECLARE` | Menyiapkan variabel lokal atau penangan error (`EXIT HANDLER`) di dalam blok SQL | `Procedure`, `Trigger` |
| `BEGIN ... END` | Pembatas awal dan akhir blok logika SQL | `Function`, `Trigger`, `Procedure` |
| `START TRANSACTION` | Memulai transaksi atomik agar operasi database bersifat *all-or-nothing* | `Procedure` |
| `FOR UPDATE` | Mengunci baris hasil `SELECT` selama transaksi berlangsung agar tidak diubah proses lain | `Procedure` |
| `COMMIT` / `ROLLBACK` | Menyimpan perubahan permanen (`COMMIT`) atau membatalkan seluruh perubahan jika error (`ROLLBACK`) | `Procedure` |
| `SIGNAL SQLSTATE '45000'` | Membangkitkan error kustom yang dikirim ke Express.js | `Procedure` |
| `RESIGNAL` | Meneruskan error asli ke pemanggil setelah `ROLLBACK` dijalankan di `EXIT HANDLER` | `Procedure` |
| `LAST_INSERT_ID()` | Mengambil ID `AUTO_INCREMENT` terakhir yang baru dibuat pada koneksi tersebut | `Procedure` |
| `ROW_COUNT()` | Mengecek berapa banyak baris yang terpengaruh oleh perintah `UPDATE`/`DELETE` sebelumnya | `Procedure` |
| `BEFORE DELETE` / `AFTER INSERT` | Event Trigger yang berjalan otomatis sebelum hapus atau sesudah tambah data | `freelance_Trigger.sql` |
| `CREATE FULLTEXT INDEX` / `USING BTREE` | Indeks untuk mempercepat pencarian teks dan filter/sorting harga | `freelance_View&index.sql` |

---

## 5. FAQ Latihan Interview ala Pak Bowo (12 Pertanyaan Kunci)

1. **Q: Coba jelaskan alur aplikasi kamu dari awal sampai akhir!**  
   **A:** *"Klien daftar lewat `POST /pengguna` lalu login lewat `POST /login` untuk mendapat token JWT. Klien mencari jasa lewat `GET /jasa`, atau minta rekomendasi lewat `POST /rekomendasi`. Setelah dapat `id_jasa`, Klien memesan lewat `POST /pesanan` dan bisa cek pesanannya lewat `GET /pesanan`. Setelah dikerjakan, Klien konfirmasi selesai dan memberi rating lewat `PATCH /pesanan/:id_pesanan`."*
2. **Q: ID jasa dan ID pesanan di Postman ini dapat dari mana?**  
   **A:** *"`id_jasa` didapat dari response JSON `GET /jasa` atau `POST /rekomendasi`. `id_pesanan` didapat dari response `POST /pesanan`. Sedangkan `id_pengguna` Klien diambil otomatis oleh backend dari token JWT hasil `POST /login`."*
3. **Q: Apa tugas file Routes, Controller, dan Model?**  
   **A:** *"Routes (`src/routes/`) memetakan method HTTP dan URL ke Controller. Controller (`src/controllers/`) membaca `req.body`/`req.query`/`req.params`, memvalidasi input, dan mengembalikan JSON + status HTTP. Model (`src/models/`) adalah satu-satunya layer yang memanggil Stored Procedure MySQL via `CALL`."*
4. **Q: Kenapa pakai `VIEW` (`view_daftar_jasa`, `view_status_pesanan`)?**  
   **A:** *"Agar query `JOIN` yang kompleks cukup ditulis sekali di database, kode prosedur lebih ringkas, dan kolom sensitif seperti `kata_sandi` tidak ikut terekspos."*
5. **Q: Apa bedanya `INNER JOIN` dan `LEFT JOIN` di proyekmu?**  
   **A:** *"`INNER JOIN` di `view_daftar_jasa` hanya mengambil jasa yang valid memiliki kategori dan freelancer. `LEFT JOIN` di `mendapatkan_rekomendasi` dan `view_daftar_kategori` tetap menampilkan jasa/kategori meskipun belum punya pesanan/rating."*
6. **Q: Apa bedanya `FUNCTION` dan `PROCEDURE`?**  
   **A:** *"Function (`cek_klien`, `cek_rating`, `hitung_total_harga`) wajib mengembalikan 1 nilai lewat `RETURN` dan tidak bisa mengatur transaksi. Procedure (`membuat_pesanan`, `mengkonfirmasi_pesanan`) dipanggil lewat `CALL` dan bisa mengelola `START TRANSACTION`, `COMMIT`, serta `ROLLBACK`."*
7. **Q: Bagaimana alur Transaction (`COMMIT` dan `ROLLBACK`) di prosedur kamu?**  
   **A:** *"Saat prosedur dimulai, `START TRANSACTION` aktif dan baris target dikunci dengan `FOR UPDATE`. Jika salah satu validasi gagal, `SIGNAL SQLSTATE '45000'` memicu `EXIT HANDLER` untuk `ROLLBACK` agar data tidak tersimpan setengah-setengah. Jika semua berhasil, `COMMIT` dijalankan."*
8. **Q: Kenapa Trigger tidak dipakai untuk validasi?**  
   **A:** *"Sesuai arahan revisi, validasi ditangani oleh Function dan Procedure. Trigger di `sql/freelance_Trigger.sql` dipakai untuk aksi otomatis ke tabel lain: mencatat `log_aktivitas` serta otomatis menghapus data terkait saat pengguna atau jasa dihapus."*
9. **Q: Bagaimana mekanisme saat Freelancer atau Klien dihapus?**  
   **A:** *"Saat `DELETE FROM pengguna` dijalankan oleh prosedur `menghapus_pengguna`, Trigger `trg_pengguna_before_delete` (`BEFORE DELETE ON pengguna`) otomatis menghapus seluruh `pesanan`, `rekomendasi_ai`, dan `jasa` terkait terlebih dahulu lalu mencatat log penghapusannya ke `log_aktivitas`."*
10. **Q: Kenapa `server.js` tidak koneksi database pakai `root`?**  
    **A:** *"Karena prinsip Least Privilege. File `sql/freelance_Grant.sql` membuat user `api_freelancer` yang hanya diberi `GRANT EXECUTE` pada 10 Stored Procedure Use Case, tanpa akses `SELECT`, `DELETE`, atau `DROP TABLE` langsung ke tabel."*
11. **Q: Kenapa endpoint tidak dinamai `/cari_jasa` atau `/buat_pesanan`?**  
    **A:** *"Karena standar RESTful API menggunakan kata benda resource (`/jasa`, `/pesanan`, `/rekomendasi`, `/pengguna`), sedangkan aksinya dibedakan lewat HTTP Method (`GET`, `POST`, `PATCH`, `DELETE`)."*
12. **Q: Bagaimana keamanan login di API kamu?**  
    **A:** *"Password di-hash memakai `bcryptjs` saat daftar di `POST /pengguna`, lalu saat `POST /login` server mengeluarkan token JWT yang diverifikasi middleware `authenticateToken` dan `authorizeRole('Klien')`."*

---

## 6. Urutan Buka File Saat Presentasi (Checklist Cepat)
1. **Postman:** Import `postman/FreelanceHub_MBD.postman_collection.json`, jalankan berurutan nomor 1 s.d. 8.
2. **VS Code — Routes:** Buka `src/routes/pesanan.routes.js` & `jasa.routes.js` (tunjukkan method + URL + middleware JWT).
3. **VS Code — Controller:** Buka `src/controllers/pesanan.controller.js` (tunjukkan `req.body`, `req.params`, `req.user`, status `200/201/400`).
4. **VS Code — Model:** Buka `src/models/pesanan.model.js` (tunjukkan panggilan `CALL ...`).
5. **VS Code — SQL:** Buka `sql/freelance_Procedure.sql` (tunjukkan `START TRANSACTION`, `FOR UPDATE`, `COMMIT`, `ROLLBACK`), `sql/freelance_Function.sql`, `sql/freelance_Trigger.sql`, `sql/freelance_View&index.sql`, `sql/freelance_Explain.sql`, dan `sql/freelance_Grant.sql`.
