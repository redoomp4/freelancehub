USE freelancehub;

-- ==========================================================
-- 1. UJI SEMUA 7 VIEW (SELECT)
-- ==========================================================
SELECT * FROM view_daftar_pengguna;
SELECT * FROM view_daftar_kategori;
SELECT * FROM view_daftar_jasa;
SELECT * FROM view_riwayat_rekomendasi;
SELECT * FROM view_status_pesanan;
SELECT * FROM view_login_pengguna;
SELECT * FROM view_performa_jasa;
SELECT * FROM view_revoked_token;

-- ==========================================================
-- 2. UJI SEMUA FUNCTION (SELECT)
--    (cek_pesanan_boleh_rating diuji pada bagian 3 setelah
--     pesanan uji dikonfirmasi Selesai)
-- ==========================================================
SELECT cek_email_terdaftar('ridho@gmail.com') AS email_ada,
       cek_email_terdaftar('belumada@gmail.com') AS email_tidak_ada,
       cek_format_email('siti@gmail.com') AS format_email_ok,
       cek_format_email('bukanemail') AS format_email_salah,
       cek_peran_valid('Klien') AS peran_ok,
       cek_peran_valid('Admin') AS peran_salah;

SELECT cek_pengguna_ada(1) AS pengguna_ada,
       cek_pengguna_ada(99999) AS pengguna_tidak_ada,
       cek_klien(4) AS klien_valid,
       cek_klien(1) AS bukan_klien,
       cek_freelancer(1) AS freelancer_valid,
       cek_freelancer(4) AS bukan_freelancer;

SELECT cek_kategori(1) AS kategori_ada,
       cek_kategori(99999) AS kategori_tidak_ada,
       cek_kategori_dipakai(1) AS kategori_dipakai,
       cek_harga_valid(250000) AS harga_ok,
       cek_harga_valid(0) AS harga_nol,
       cek_harga_valid(-1000) AS harga_negatif;

SELECT cek_batas_waktu_valid(CURRENT_DATE) AS deadline_ok,
       cek_batas_waktu_valid(DATE_SUB(CURRENT_DATE, INTERVAL 1 DAY)) AS deadline_lampau,
       cek_batas_waktu_valid(NULL) AS deadline_null,
       cek_status_pesanan_valid('Diproses') AS status_ok,
       cek_status_pesanan_valid('Pending') AS status_salah,
       cek_rating(5.0) AS rating_ok,
       cek_rating(0.5) AS rating_salah,
       hitung_total_harga(1) AS total_harga_jasa_1,
       hitung_rata_rating_jasa(1) AS rata_rating_jasa_1;

-- ==========================================================
-- 3. UJI SEMUA PROCEDURE (CALL) & TRIGGER END-TO-END
--    (Data uji unik dibuat sementara lalu dibersihkan di akhir)
-- ==========================================================

-- 3A. CRUD Kategori
CALL daftar_kategori();
CALL membuat_kategori('Uji Kategori');
SET @id_kat = (SELECT id_kategori FROM kategori WHERE nama_kategori = 'Uji Kategori' ORDER BY id_kategori DESC LIMIT 1);
CALL mengubah_kategori(@id_kat, 'Uji Kategori Edit');
CALL menghapus_kategori(@id_kat);

-- 3B. Akun & Auth
CALL membuat_akun('Freelancer Uji', 'fl.ujicoba@gmail.com', '123456', 'Freelancer');
SET @id_fl = (SELECT id_pengguna FROM pengguna WHERE email = 'fl.ujicoba@gmail.com' ORDER BY id_pengguna DESC LIMIT 1);

CALL membuat_akun('Klien Uji', 'kl.ujicoba@gmail.com', '123456', 'Klien');
SET @id_kl = (SELECT id_pengguna FROM pengguna WHERE email = 'kl.ujicoba@gmail.com' ORDER BY id_pengguna DESC LIMIT 1);

CALL mengambil_pengguna_by_email('kl.ujicoba@gmail.com');
CALL mengambil_pengguna_by_id(@id_kl);
CALL mengubah_pengguna(@id_kl, 'Klien Uji Edit', 'kl.ujicoba@gmail.com', '123456', '654321');
CALL login_pengguna('kl.ujicoba@gmail.com', '654321');
CALL logout_pengguna(@id_kl);
CALL logout_token('jti-uji-sql-001', @id_kl, DATE_ADD(NOW(), INTERVAL 1 HOUR));
CALL cek_token_revoked('jti-uji-sql-001');

-- 3C. Jasa (Tambah, Ubah, Daftar Freelancer, Cari, Pagination)
CALL membuat_jasa(@id_fl, 1, 'Jasa Uji Full', 'Deskripsi uji coba', 350000);
SET @id_jasa = (SELECT id_jasa FROM jasa WHERE id_pengguna = @id_fl AND nama_jasa = 'Jasa Uji Full' ORDER BY id_jasa DESC LIMIT 1);
CALL mengubah_jasa(@id_jasa, @id_fl, 1, 'Jasa Uji Full Edit', 'Deskripsi edit', 450000);
CALL daftar_jasa_freelancer(@id_fl);
CALL detail_jasa(@id_jasa);
CALL mencari_jasa('Uji Full', 500000);
CALL mencari_jasa_paginated('Uji Full', 500000, 10, 0);

-- 3D. Rekomendasi AI (Lihat Tanpa Simpan, Buat, Daftar, Hapus)
CALL rekomendasi_jasa_by_kategori(1);
CALL mendapatkan_rekomendasi(@id_kl, 1);
SET @id_rek = (SELECT id_rekomendasi FROM rekomendasi_ai WHERE id_pengguna = @id_kl ORDER BY id_rekomendasi DESC LIMIT 1);
CALL daftar_rekomendasi(@id_kl);
CALL menghapus_rekomendasi(@id_rek, @id_kl);

-- 3E. Pesanan #1: Buat -> Cari -> Konfirmasi Selesai -> Cek Fungsi -> Rating
CALL membuat_pesanan(@id_kl, @id_jasa, DATE_ADD(CURRENT_DATE, INTERVAL 7 DAY));
SET @id_pes1 = (SELECT id_pesanan FROM pesanan WHERE id_pengguna = @id_kl AND id_jasa = @id_jasa ORDER BY id_pesanan DESC LIMIT 1);
CALL mencari_pesanan(@id_kl, NULL, 'Diproses');
CALL mencari_pesanan_freelancer(@id_fl, NULL, NULL);
CALL mengkonfirmasi_pesanan(@id_pes1, @id_kl);
SELECT cek_pesanan_boleh_rating(@id_pes1, @id_kl) AS boleh_rating_sebelum;
CALL memberikan_rating(@id_pes1, @id_kl, 4.5);
SELECT cek_pesanan_boleh_rating(@id_pes1, @id_kl) AS boleh_rating_sesudah;

-- 3F. Pesanan #2: Buat -> Batal -> Hapus
CALL membuat_pesanan(@id_kl, @id_jasa, DATE_ADD(CURRENT_DATE, INTERVAL 3 DAY));
SET @id_pes2 = (SELECT id_pesanan FROM pesanan WHERE id_pengguna = @id_kl AND id_jasa = @id_jasa ORDER BY id_pesanan DESC LIMIT 1);
CALL membatalkan_pesanan(@id_pes2, @id_fl);
CALL menghapus_pesanan(@id_pes2, @id_kl);

-- 3G. Jasa #2 + Pesanan #3: Uji mengubah_status_pesanan & menghapus_jasa (cascade)
CALL membuat_jasa(@id_fl, 1, 'Jasa Uji Kedua', 'Deskripsi jasa kedua', 250000);
SET @id_jasa2 = (SELECT id_jasa FROM jasa WHERE id_pengguna = @id_fl AND nama_jasa = 'Jasa Uji Kedua' ORDER BY id_jasa DESC LIMIT 1);
CALL membuat_pesanan(@id_kl, @id_jasa2, DATE_ADD(CURRENT_DATE, INTERVAL 5 DAY));
SET @id_pes3 = (SELECT id_pesanan FROM pesanan WHERE id_pengguna = @id_kl AND id_jasa = @id_jasa2 ORDER BY id_pesanan DESC LIMIT 1);
CALL mengubah_status_pesanan(@id_pes3, @id_kl, 'Dibatalkan');
CALL menghapus_jasa(@id_jasa2, @id_fl);

-- 3H. Uji Trigger Cascade BEFORE DELETE Pengguna (Freelancer & Klien)
CALL menghapus_pengguna(@id_fl);
CALL menghapus_pengguna(@id_kl);

-- ==========================================================
-- 4. BUKTI TRIGGER (CASCADE & LOG AKTIVITAS)
-- ==========================================================
SELECT (SELECT COUNT(*) FROM pengguna WHERE id_pengguna IN (@id_fl, @id_kl)) AS sisa_pengguna,
       (SELECT COUNT(*) FROM jasa WHERE id_jasa IN (@id_jasa, @id_jasa2)) AS sisa_jasa,
       (SELECT COUNT(*) FROM pesanan WHERE id_pesanan IN (@id_pes1, @id_pes2, @id_pes3)) AS sisa_pesanan;

SELECT * FROM log_aktivitas ORDER BY id_log DESC LIMIT 15;

-- (Opsional) Jalankan baris di bawah jika ingin menghapus jejak log uji coba:
-- DELETE FROM log_aktivitas WHERE id_referensi IN (@id_fl, @id_kl, @id_jasa, @id_jasa2, @id_pes1, @id_pes2, @id_pes3, @id_rek);

-- ==========================================================
-- 5. UJI INDEX (EXPLAIN)
-- ==========================================================
EXPLAIN SELECT id_jasa, nama_jasa, harga
FROM jasa
WHERE id_kategori = 1;

EXPLAIN SELECT id_jasa, nama_jasa, harga
FROM jasa
WHERE harga <= 500000
ORDER BY harga;

EXPLAIN SELECT id_jasa, nama_jasa, harga
FROM jasa IGNORE INDEX (idx_jasa_kategori_harga, idx_jasa_harga)
WHERE id_kategori = 1
ORDER BY harga;

EXPLAIN SELECT id_pesanan, status, tanggal_pesan
FROM pesanan
WHERE id_pengguna = 4 AND status = 'Diproses'
ORDER BY tanggal_pesan DESC;
