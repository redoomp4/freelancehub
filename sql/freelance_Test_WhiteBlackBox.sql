USE freelancehub;

SELECT cek_email_terdaftar('ridho@gmail.com') AS fn_email_terdaftar,
       cek_email_terdaftar('tidakada@gmail.com') AS fn_email_belum_ada;

SELECT cek_klien(4) AS fn_klien_valid,
       cek_klien(1) AS fn_bukan_klien;

SELECT cek_freelancer(1) AS fn_freelancer_valid,
       cek_freelancer(4) AS fn_bukan_freelancer;

SELECT cek_kategori(1) AS fn_kategori_ada,
       cek_kategori(999) AS fn_kategori_tidak_ada;

SELECT hitung_total_harga(1) AS fn_harga_jasa_1,
       hitung_total_harga(999) AS fn_harga_jasa_tidak_ada;

SELECT cek_rating(5.0) AS fn_rating_max,
       cek_rating(1.0) AS fn_rating_min,
       cek_rating(0.5) AS fn_rating_bawah_batas,
       cek_rating(5.1) AS fn_rating_atas_batas;

SELECT cek_harga_valid(250000) AS fn_harga_valid,
       cek_harga_valid(0) AS fn_harga_nol,
       cek_harga_valid(-5000) AS fn_harga_negatif,
       cek_harga_valid(NULL) AS fn_harga_null;

CALL membuat_akun('Freelancer Uji', 'fl.uji@gmail.com', '123456', 'Freelancer');
SET @id_fl_uji = (SELECT id_pengguna FROM pengguna WHERE email = 'fl.uji@gmail.com');

CALL membuat_jasa(@id_fl_uji, 1, 'Jasa Uji Cascade', 'Untuk uji trigger & cascade', 400000);
SET @id_jasa_uji = (SELECT id_jasa FROM jasa WHERE id_pengguna = @id_fl_uji LIMIT 1);

CALL membuat_pesanan(4, @id_jasa_uji, DATE_ADD(CURRENT_DATE, INTERVAL 7 DAY));
SET @id_pesanan_uji = (SELECT id_pesanan FROM pesanan WHERE id_jasa = @id_jasa_uji LIMIT 1);

CALL mengkonfirmasi_pesanan(@id_pesanan_uji, 4);
SELECT cek_pesanan_boleh_rating(@id_pesanan_uji, 4) AS fn_boleh_rating_sebelum;
CALL memberikan_rating(@id_pesanan_uji, 4, 4.5);
SELECT cek_pesanan_boleh_rating(@id_pesanan_uji, 4) AS fn_boleh_rating_sesudah;

CALL mencari_jasa('Cascade', 500000);
CALL mencari_jasa(NULL, NULL);

CALL menghapus_pengguna(@id_fl_uji);

SELECT (SELECT COUNT(*) FROM pengguna WHERE id_pengguna = @id_fl_uji) AS sisa_pengguna,
       (SELECT COUNT(*) FROM jasa WHERE id_jasa = @id_jasa_uji) AS sisa_jasa,
       (SELECT COUNT(*) FROM pesanan WHERE id_pesanan = @id_pesanan_uji) AS sisa_pesanan;

SELECT * FROM log_aktivitas ORDER BY id_log DESC LIMIT 10;
