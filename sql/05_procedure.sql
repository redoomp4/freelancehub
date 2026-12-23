USE freelancehub;

DELIMITER //
DROP PROCEDURE IF EXISTS membuat_akun //
CREATE PROCEDURE membuat_akun(
 IN nama_baru VARCHAR(100), IN email_baru VARCHAR(150),
 IN kata_sandi_baru VARCHAR(255), IN peran_baru VARCHAR(20))
BEGIN
 DECLARE email_ada INT;
 DECLARE EXIT HANDLER FOR 1062
 BEGIN
  ROLLBACK;
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Email sudah digunakan';
 END;
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
  ROLLBACK;
  RESIGNAL;
 END;

 START TRANSACTION;

 SET email_ada = cek_email_terdaftar(TRIM(email_baru));
 IF nama_baru IS NULL OR TRIM(nama_baru) = '' THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Nama tidak boleh kosong';
 ELSEIF cek_format_email(email_baru) = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Format email tidak valid';
 ELSEIF kata_sandi_baru IS NULL OR TRIM(kata_sandi_baru) = '' THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kata sandi wajib diisi';
 ELSEIF email_ada > 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Email sudah digunakan';
 ELSEIF cek_peran_valid(peran_baru) = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Peran harus Klien atau Freelancer';
 END IF;

 INSERT INTO pengguna (nama,email,kata_sandi,peran)
 VALUES (
  TRIM(nama_baru),
  TRIM(email_baru),
  IF(kata_sandi_baru LIKE '$2a$%' OR kata_sandi_baru LIKE '$2b$%', kata_sandi_baru, SHA2(kata_sandi_baru,256)),
  peran_baru
 );
 COMMIT;

 SELECT id_pengguna, nama, email, peran FROM pengguna WHERE id_pengguna = LAST_INSERT_ID();
END //

DROP PROCEDURE IF EXISTS mencari_jasa //
CREATE PROCEDURE mencari_jasa(IN kata_kunci VARCHAR(150), IN batas_harga DECIMAL(15,2))
BEGIN
 SELECT id_jasa, nama_jasa, deskripsi, harga, nama_kategori, nama_freelancer, rata_rata_rating
 FROM view_daftar_jasa
 WHERE (kata_kunci IS NULL OR TRIM(kata_kunci) = ''
     OR nama_jasa LIKE CONCAT('%',TRIM(kata_kunci),'%')
     OR deskripsi LIKE CONCAT('%',TRIM(kata_kunci),'%')
     OR nama_kategori LIKE CONCAT('%',TRIM(kata_kunci),'%'))
   AND (batas_harga IS NULL OR harga <= batas_harga)
 ORDER BY harga;
END //

DROP PROCEDURE IF EXISTS mencari_jasa_paginated //
CREATE PROCEDURE mencari_jasa_paginated(
 IN kata_kunci VARCHAR(150),
 IN batas_harga DECIMAL(15,2),
 IN p_limit INT,
 IN p_offset INT
)
BEGIN
 DECLARE v_limit INT DEFAULT 50;
 DECLARE v_offset INT DEFAULT 0;

 IF p_limit IS NOT NULL AND p_limit BETWEEN 1 AND 100 THEN
  SET v_limit = p_limit;
 END IF;
 IF p_offset IS NOT NULL AND p_offset >= 0 THEN
  SET v_offset = p_offset;
 END IF;

 SELECT id_jasa, nama_jasa, deskripsi, harga, nama_kategori, nama_freelancer, rata_rata_rating
 FROM view_daftar_jasa
 WHERE (kata_kunci IS NULL OR TRIM(kata_kunci) = ''
     OR nama_jasa LIKE CONCAT('%',TRIM(kata_kunci),'%')
     OR deskripsi LIKE CONCAT('%',TRIM(kata_kunci),'%')
     OR nama_kategori LIKE CONCAT('%',TRIM(kata_kunci),'%'))
   AND (batas_harga IS NULL OR harga <= batas_harga)
 ORDER BY harga ASC, id_jasa ASC
 LIMIT v_limit OFFSET v_offset;
END //

DROP PROCEDURE IF EXISTS mencari_pesanan //
CREATE PROCEDURE mencari_pesanan(
    IN p_id_pengguna INT,
    IN kata_kunci VARCHAR(150),
    IN status_pesanan VARCHAR(20)
)
BEGIN
    IF p_id_pengguna IS NULL
       OR cek_pengguna_ada(p_id_pengguna) = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pengguna tidak ditemukan';
    ELSEIF status_pesanan IS NOT NULL
       AND cek_status_pesanan_valid(status_pesanan) = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Status harus Diproses, Selesai, atau Dibatalkan';
    END IF;

    SELECT id_pesanan, id_klien, nama_klien,
           id_jasa, nama_jasa, tanggal_pesan,
           batas_waktu, total_harga, skor_rating, status
    FROM view_status_pesanan
    WHERE id_klien = p_id_pengguna
      AND (
          kata_kunci IS NULL
          OR nama_jasa LIKE CONCAT('%', kata_kunci, '%')
      )
      AND (
          status_pesanan IS NULL
          OR status = status_pesanan
      )
    ORDER BY tanggal_pesan DESC, id_pesanan DESC;
END //

DROP PROCEDURE IF EXISTS mendapatkan_rekomendasi //
CREATE PROCEDURE mendapatkan_rekomendasi(IN id_klien INT, IN kategori_pilihan INT)
BEGIN
 DECLARE klien_valid INT;
 DECLARE jasa_terpilih INT DEFAULT NULL;
 DECLARE rata_rating DECIMAL(3,2) DEFAULT NULL;
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
  ROLLBACK;
  RESIGNAL;
 END;

 START TRANSACTION;

 SET klien_valid = cek_klien(id_klien);
 IF klien_valid = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Klien tidak ditemukan';
 END IF;

 SELECT j.id_jasa, AVG(p.skor_rating) INTO jasa_terpilih, rata_rating
 FROM jasa j
 LEFT JOIN pesanan p ON p.id_jasa = j.id_jasa AND p.status = 'Selesai'
 WHERE j.id_kategori = kategori_pilihan
 GROUP BY j.id_jasa
 ORDER BY AVG(p.skor_rating) DESC, j.harga ASC, j.id_jasa ASC
 LIMIT 1;

 IF jasa_terpilih IS NULL THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Jasa pada kategori tersebut tidak ditemukan';
 END IF;

 INSERT INTO rekomendasi_ai (id_pengguna, id_jasa) VALUES (id_klien, jasa_terpilih);
 COMMIT;

 SELECT r.id_rekomendasi, v.id_jasa, v.nama_jasa, v.harga, v.nama_kategori, v.nama_freelancer,
        rata_rating AS rata_rata_rating,
        IF(rata_rating IS NULL, 'Harga termurah (belum ada rating)', 'Rata-rata rating tertinggi') AS dasar_rekomendasi
 FROM rekomendasi_ai r
 JOIN view_daftar_jasa v ON v.id_jasa = r.id_jasa
 WHERE r.id_rekomendasi = LAST_INSERT_ID();
END //

DROP PROCEDURE IF EXISTS membuat_pesanan //
CREATE PROCEDURE membuat_pesanan(IN id_klien INT, IN jasa_pilihan INT, IN tanggal_deadline DATE)
BEGIN
 DECLARE klien_valid INT;
 DECLARE total_pesanan DECIMAL(15,2);
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
  ROLLBACK;
  RESIGNAL;
 END;

 START TRANSACTION;

 SET klien_valid = cek_klien(id_klien);
 SET total_pesanan = hitung_total_harga(jasa_pilihan);

 IF klien_valid = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Klien tidak ditemukan';
 ELSEIF total_pesanan IS NULL THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Jasa tidak ditemukan';
 ELSEIF cek_batas_waktu_valid(tanggal_deadline) = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Batas waktu tidak boleh sebelum hari ini';
 END IF;

 INSERT INTO pesanan (id_pengguna, id_jasa, tanggal_pesan, batas_waktu, total_harga)
 VALUES (id_klien, jasa_pilihan, CURRENT_DATE, tanggal_deadline, total_pesanan);
 COMMIT;

 SELECT * FROM view_status_pesanan WHERE id_pesanan = LAST_INSERT_ID();
END //

DROP PROCEDURE IF EXISTS mengkonfirmasi_pesanan //
CREATE PROCEDURE mengkonfirmasi_pesanan(IN nomor_pesanan INT, IN id_klien INT)
BEGIN
 DECLARE status_sekarang VARCHAR(20) DEFAULT NULL;
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
  ROLLBACK;
  RESIGNAL;
 END;

 START TRANSACTION;

 SELECT status INTO status_sekarang FROM pesanan
 WHERE id_pesanan = nomor_pesanan AND id_pengguna = id_klien
 FOR UPDATE;

 IF status_sekarang IS NULL THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pesanan tidak ditemukan atau bukan milik klien';
 ELSEIF status_sekarang <> 'Diproses' THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pesanan tidak berstatus Diproses';
 END IF;

 UPDATE pesanan SET status = 'Selesai'
 WHERE id_pesanan = nomor_pesanan AND id_pengguna = id_klien AND status = 'Diproses';

 IF ROW_COUNT() = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Konfirmasi gagal: pesanan tidak lagi memenuhi syarat';
 END IF;

 COMMIT;

 SELECT * FROM view_status_pesanan WHERE id_pesanan = nomor_pesanan;
END //

DROP PROCEDURE IF EXISTS memberikan_rating //
CREATE PROCEDURE memberikan_rating(IN nomor_pesanan INT, IN id_klien INT, IN rating_diberikan DECIMAL(2,1))
BEGIN
 DECLARE status_sekarang VARCHAR(20) DEFAULT NULL;
 DECLARE rating_sekarang DECIMAL(2,1) DEFAULT NULL;
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
  ROLLBACK;
  RESIGNAL;
 END;

 START TRANSACTION;

 IF cek_rating(rating_diberikan) = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Rating harus bernilai 1 sampai 5';
 END IF;

 SELECT status, skor_rating INTO status_sekarang, rating_sekarang FROM pesanan
 WHERE id_pesanan = nomor_pesanan AND id_pengguna = id_klien
 FOR UPDATE;

 IF status_sekarang IS NULL THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pesanan tidak ditemukan atau bukan milik klien';
 ELSEIF status_sekarang <> 'Selesai' THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pesanan belum Selesai';
 ELSEIF rating_sekarang IS NOT NULL THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pesanan sudah diberi rating';
 END IF;

 UPDATE pesanan SET skor_rating = rating_diberikan
 WHERE id_pesanan = nomor_pesanan AND id_pengguna = id_klien
   AND status = 'Selesai' AND skor_rating IS NULL;

 IF ROW_COUNT() = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pemberian rating gagal: pesanan tidak lagi memenuhi syarat';
 END IF;

 COMMIT;

 SELECT * FROM view_status_pesanan WHERE id_pesanan = nomor_pesanan;
END //

DROP PROCEDURE IF EXISTS menghapus_rekomendasi //
CREATE PROCEDURE menghapus_rekomendasi(IN nomor_rekomendasi INT, IN id_klien INT)
BEGIN
 DECLARE ditemukan INT DEFAULT NULL;
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
  ROLLBACK;
  RESIGNAL;
 END;

 START TRANSACTION;

 SELECT id_rekomendasi INTO ditemukan FROM rekomendasi_ai
 WHERE id_rekomendasi = nomor_rekomendasi AND id_pengguna = id_klien
 FOR UPDATE;

 IF ditemukan IS NULL THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Rekomendasi tidak ditemukan atau bukan milik klien';
 END IF;

 DELETE FROM rekomendasi_ai WHERE id_rekomendasi = nomor_rekomendasi AND id_pengguna = id_klien;
 COMMIT;
END //

DROP PROCEDURE IF EXISTS membuat_jasa //
CREATE PROCEDURE membuat_jasa(
 IN id_freelancer INT, IN kategori_pilihan INT,
 IN nama_baru VARCHAR(150), IN deskripsi_baru TEXT, IN harga_baru DECIMAL(15,2))
BEGIN
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
  ROLLBACK;
  RESIGNAL;
 END;

 START TRANSACTION;

 IF cek_freelancer(id_freelancer) = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Freelancer tidak ditemukan';
 ELSEIF cek_kategori(kategori_pilihan) = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kategori tidak ditemukan';
 ELSEIF cek_harga_valid(harga_baru) = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Harga harus lebih dari 0';
 END IF;

 INSERT INTO jasa (id_pengguna, id_kategori, nama_jasa, deskripsi, harga)
 VALUES (id_freelancer, kategori_pilihan, nama_baru, deskripsi_baru, harga_baru);
 COMMIT;

 SELECT * FROM view_daftar_jasa WHERE id_jasa = LAST_INSERT_ID();
END //

DROP PROCEDURE IF EXISTS mengubah_jasa //
CREATE PROCEDURE mengubah_jasa(
 IN nomor_jasa INT, IN id_freelancer INT, IN kategori_pilihan INT,
 IN nama_baru VARCHAR(150), IN deskripsi_baru TEXT, IN harga_baru DECIMAL(15,2))
BEGIN
 DECLARE ditemukan INT DEFAULT NULL;
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
  ROLLBACK;
  RESIGNAL;
 END;

 START TRANSACTION;

 SELECT id_jasa INTO ditemukan FROM jasa
 WHERE id_jasa = nomor_jasa AND id_pengguna = id_freelancer
 FOR UPDATE;

 IF ditemukan IS NULL THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Jasa tidak ditemukan atau bukan milik freelancer';
 ELSEIF cek_kategori(kategori_pilihan) = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kategori tidak ditemukan';
 ELSEIF cek_harga_valid(harga_baru) = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Harga harus lebih dari 0';
 END IF;

 UPDATE jasa
 SET id_kategori = kategori_pilihan, nama_jasa = nama_baru,
     deskripsi = deskripsi_baru, harga = harga_baru
 WHERE id_jasa = nomor_jasa AND id_pengguna = id_freelancer;
 COMMIT;

 SELECT * FROM view_daftar_jasa WHERE id_jasa = nomor_jasa;
END //

DROP PROCEDURE IF EXISTS menghapus_jasa //
CREATE PROCEDURE menghapus_jasa(IN nomor_jasa INT, IN id_freelancer INT)
BEGIN
 DECLARE ditemukan INT DEFAULT NULL;
 DECLARE jumlah_pesanan INT DEFAULT 0;
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
  ROLLBACK;
  RESIGNAL;
 END;

 START TRANSACTION;

 SELECT id_jasa INTO ditemukan FROM jasa
 WHERE id_jasa = nomor_jasa AND id_pengguna = id_freelancer
 FOR UPDATE;

 IF ditemukan IS NULL THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Jasa tidak ditemukan atau bukan milik freelancer';
 END IF;

 SELECT COUNT(*) INTO jumlah_pesanan FROM pesanan WHERE id_jasa = nomor_jasa;

 DELETE FROM jasa WHERE id_jasa = nomor_jasa AND id_pengguna = id_freelancer;
 COMMIT;

 SELECT nomor_jasa AS id_jasa_dihapus,
        jumlah_pesanan AS pesanan_ikut_terhapus,
        'Jasa dan pesanan terkait berhasil dihapus' AS pesan;
END //

DROP PROCEDURE IF EXISTS menghapus_kategori //
CREATE PROCEDURE menghapus_kategori(IN id_target INT)
BEGIN
 DECLARE ditemukan INT DEFAULT NULL;
 DECLARE jumlah_jasa INT DEFAULT 0;
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
  ROLLBACK;
  RESIGNAL;
 END;

 START TRANSACTION;

 SELECT id_kategori INTO ditemukan FROM kategori
 WHERE id_kategori = id_target
 FOR UPDATE;

 IF ditemukan IS NULL THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kategori tidak ditemukan';
 END IF;

 SET jumlah_jasa = cek_kategori_dipakai(id_target);

 DELETE FROM kategori WHERE id_kategori = id_target;
 COMMIT;

 SELECT id_target AS id_kategori_dihapus,
        jumlah_jasa AS jasa_ikut_terhapus,
        'Kategori beserta jasa dan pesanan terkait berhasil dihapus (via Trigger)' AS pesan;
END //

DROP PROCEDURE IF EXISTS mengubah_status_pesanan //
CREATE PROCEDURE mengubah_status_pesanan(
 IN nomor_pesanan INT, IN id_pelaku INT, IN status_baru VARCHAR(20))
BEGIN
 DECLARE status_sekarang VARCHAR(20) DEFAULT NULL;
 DECLARE id_klien_pesanan INT;
 DECLARE id_freelancer_jasa INT;
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
  ROLLBACK;
  RESIGNAL;
 END;

 START TRANSACTION;

 SELECT ps.status, ps.id_pengguna, j.id_pengguna
 INTO status_sekarang, id_klien_pesanan, id_freelancer_jasa
 FROM pesanan ps
 JOIN jasa j ON j.id_jasa = ps.id_jasa
 WHERE ps.id_pesanan = nomor_pesanan
 FOR UPDATE;

 IF status_sekarang IS NULL THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pesanan tidak ditemukan';
 ELSEIF status_baru IS NULL OR status_baru NOT IN ('Selesai','Dibatalkan') THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Status tujuan harus Selesai atau Dibatalkan';
 ELSEIF status_sekarang <> 'Diproses' THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pesanan sudah berstatus final dan tidak dapat diubah';
 ELSEIF id_pelaku IS NULL OR id_pelaku NOT IN (id_klien_pesanan, id_freelancer_jasa) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pengguna tidak terkait dengan pesanan ini';
 ELSEIF status_baru = 'Selesai' AND id_pelaku <> id_klien_pesanan THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Hanya klien yang dapat mengkonfirmasi penyelesaian';
 END IF;

 UPDATE pesanan SET status = status_baru
 WHERE id_pesanan = nomor_pesanan AND status = 'Diproses';

 IF ROW_COUNT() = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Perubahan gagal: pesanan tidak lagi berstatus Diproses';
 END IF;

 COMMIT;

 SELECT * FROM view_status_pesanan WHERE id_pesanan = nomor_pesanan;
END //

DROP PROCEDURE IF EXISTS menghapus_pesanan //
CREATE PROCEDURE menghapus_pesanan(IN nomor_pesanan INT, IN id_klien INT)
BEGIN
 DECLARE status_sekarang VARCHAR(20) DEFAULT NULL;
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
  ROLLBACK;
  RESIGNAL;
 END;

 START TRANSACTION;

 SELECT status INTO status_sekarang FROM pesanan
 WHERE id_pesanan = nomor_pesanan AND id_pengguna = id_klien
 FOR UPDATE;

 IF status_sekarang IS NULL THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pesanan tidak ditemukan atau bukan milik klien';
 END IF;

 DELETE FROM pesanan
 WHERE id_pesanan = nomor_pesanan AND id_pengguna = id_klien;
 COMMIT;

 SELECT nomor_pesanan AS id_pesanan_dihapus,
        status_sekarang AS status_terakhir,
        'Pesanan berhasil dihapus secara permanen' AS pesan;
END //

DROP PROCEDURE IF EXISTS menghapus_pengguna //
CREATE PROCEDURE menghapus_pengguna(IN id_target INT)
BEGIN
 DECLARE ditemukan INT DEFAULT NULL;
 DECLARE peran_target VARCHAR(20) DEFAULT NULL;
 DECLARE jumlah_jasa INT DEFAULT 0;
 DECLARE jumlah_pesanan INT DEFAULT 0;
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
  ROLLBACK;
  RESIGNAL;
 END;

 START TRANSACTION;

 SELECT id_pengguna, peran INTO ditemukan, peran_target FROM pengguna
 WHERE id_pengguna = id_target
 FOR UPDATE;

 IF ditemukan IS NULL THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pengguna tidak ditemukan';
 END IF;

 SELECT COUNT(*) INTO jumlah_jasa FROM jasa WHERE id_pengguna = id_target;
 SELECT COUNT(*) INTO jumlah_pesanan FROM pesanan
 WHERE id_pengguna = id_target
    OR id_jasa IN (SELECT id_jasa FROM jasa WHERE id_pengguna = id_target);

 DELETE FROM pengguna WHERE id_pengguna = id_target;
 COMMIT;

 SELECT id_target AS id_pengguna_dihapus,
        peran_target AS peran,
        jumlah_jasa AS jasa_ikut_terhapus,
        jumlah_pesanan AS pesanan_ikut_terhapus,
        'Pengguna beserta jasa dan pesanan terkait berhasil dihapus (via Trigger)' AS pesan;
END //

        
DROP PROCEDURE IF EXISTS mengubah_pengguna //
CREATE PROCEDURE mengubah_pengguna(
 IN id_target INT, IN nama_baru VARCHAR(100), IN email_baru VARCHAR(150),
 IN sandi_lama VARCHAR(255), IN sandi_baru VARCHAR(255))
BEGIN
 DECLARE hash_tersimpan VARCHAR(255) DEFAULT NULL;
 DECLARE EXIT HANDLER FOR 1062
 BEGIN
  ROLLBACK;
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Email sudah digunakan';
 END;
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
  ROLLBACK;
  RESIGNAL;
 END;

 START TRANSACTION;

 SELECT kata_sandi INTO hash_tersimpan FROM pengguna
 WHERE id_pengguna = id_target
 FOR UPDATE;

 IF hash_tersimpan IS NULL THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pengguna tidak ditemukan';
 ELSEIF nama_baru IS NULL OR TRIM(nama_baru) = '' THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Nama tidak boleh kosong';
 ELSEIF cek_format_email(email_baru) = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Format email tidak valid';
 ELSEIF (SELECT COUNT(*) FROM pengguna WHERE email = TRIM(email_baru) AND id_pengguna <> id_target) > 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Email sudah digunakan';
 ELSEIF sandi_baru IS NOT NULL AND sandi_baru NOT LIKE '$2a$%' AND sandi_baru NOT LIKE '$2b$%' AND (sandi_lama IS NULL OR hash_tersimpan <> SHA2(sandi_lama,256)) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kata sandi lama salah';
 ELSEIF sandi_baru IS NOT NULL AND sandi_baru NOT LIKE '$2a$%' AND sandi_baru NOT LIKE '$2b$%' AND (TRIM(sandi_baru) = '' OR CHAR_LENGTH(sandi_baru) < 6) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kata sandi baru minimal 6 karakter';
 ELSEIF sandi_baru IS NOT NULL AND sandi_baru NOT LIKE '$2a$%' AND sandi_baru NOT LIKE '$2b$%' AND BINARY sandi_baru = BINARY sandi_lama THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kata sandi baru tidak boleh sama dengan kata sandi lama';
 END IF;

 UPDATE pengguna
 SET nama = TRIM(nama_baru),
     email = TRIM(email_baru),
     kata_sandi = IF(
      sandi_baru IS NULL,
      kata_sandi,
      IF(sandi_baru LIKE '$2a$%' OR sandi_baru LIKE '$2b$%', sandi_baru, SHA2(sandi_baru,256))
     )
 WHERE id_pengguna = id_target;
 COMMIT;

 SELECT id_pengguna, nama, email, peran,
        IF(sandi_baru IS NULL, 'Tidak diubah', 'Diubah') AS status_kata_sandi
 FROM view_daftar_pengguna WHERE id_pengguna = id_target;
END //

DROP PROCEDURE IF EXISTS membatalkan_pesanan //
CREATE PROCEDURE membatalkan_pesanan(IN nomor_pesanan INT, IN id_pelaku INT)
BEGIN
 DECLARE status_sekarang VARCHAR(20) DEFAULT NULL;
 DECLARE id_klien_pesanan INT;
 DECLARE id_freelancer_jasa INT;
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
  ROLLBACK;
  RESIGNAL;
 END;

 START TRANSACTION;

 SELECT ps.status, ps.id_pengguna, j.id_pengguna
 INTO status_sekarang, id_klien_pesanan, id_freelancer_jasa
 FROM pesanan ps
 JOIN jasa j ON j.id_jasa = ps.id_jasa
 WHERE ps.id_pesanan = nomor_pesanan
 FOR UPDATE;

 IF status_sekarang IS NULL THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pesanan tidak ditemukan';
 ELSEIF id_pelaku IS NULL OR id_pelaku NOT IN (id_klien_pesanan, id_freelancer_jasa) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pengguna tidak terkait dengan pesanan ini';
 ELSEIF status_sekarang = 'Selesai' THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pesanan yang sudah Selesai tidak dapat dibatalkan';
 ELSEIF status_sekarang = 'Dibatalkan' THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pesanan sudah dibatalkan sebelumnya';
 END IF;

 UPDATE pesanan SET status = 'Dibatalkan'
 WHERE id_pesanan = nomor_pesanan AND status = 'Diproses';

 IF ROW_COUNT() = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pembatalan gagal: pesanan tidak lagi berstatus Diproses';
 END IF;

 COMMIT;

 SELECT * FROM view_status_pesanan WHERE id_pesanan = nomor_pesanan;
END //

DROP PROCEDURE IF EXISTS login_pengguna //
CREATE PROCEDURE login_pengguna(IN email_login VARCHAR(150), IN sandi_login VARCHAR(255))
BEGIN
 DECLARE id_ditemukan INT DEFAULT NULL;
 DECLARE hash_tersimpan VARCHAR(255) DEFAULT NULL;

 IF email_login IS NULL OR TRIM(email_login) = '' THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Email wajib diisi';
 ELSEIF sandi_login IS NULL OR sandi_login = '' THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kata sandi wajib diisi';
 END IF;

 SELECT id_pengguna, kata_sandi INTO id_ditemukan, hash_tersimpan
 FROM view_login_pengguna
 WHERE email = TRIM(email_login)
 LIMIT 1;

 IF id_ditemukan IS NULL OR hash_tersimpan <> SHA2(sandi_login,256) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Email atau kata sandi salah';
 END IF;

 SET @id_login = id_ditemukan;

 SELECT id_pengguna, nama, email, peran,
        'Login berhasil' AS pesan
 FROM view_daftar_pengguna
 WHERE id_pengguna = id_ditemukan;
END //

DROP PROCEDURE IF EXISTS logout_pengguna //
CREATE PROCEDURE logout_pengguna(IN id_target INT)
BEGIN
 IF id_target IS NULL OR cek_pengguna_ada(id_target) = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pengguna tidak ditemukan';
 ELSEIF @id_login IS NULL OR @id_login <> id_target THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pengguna tidak sedang login';
 END IF;

 SET @id_login = NULL;

 SELECT 'Logout berhasil' AS status,
        'Pengguna berhasil keluar dari akun.' AS pesan;
END //

DROP PROCEDURE IF EXISTS mengambil_pengguna_by_email //
CREATE PROCEDURE mengambil_pengguna_by_email(IN email_cek VARCHAR(150))
BEGIN
 SELECT id_pengguna, nama, email, kata_sandi, peran
 FROM pengguna
 WHERE email = TRIM(email_cek)
 LIMIT 1;
END //

DROP PROCEDURE IF EXISTS daftar_rekomendasi //
CREATE PROCEDURE daftar_rekomendasi(IN id_klien_cek INT)
BEGIN
 IF cek_klien(id_klien_cek) = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Klien tidak ditemukan';
 END IF;

 SELECT id_rekomendasi, id_klien, nama_klien, id_jasa, nama_jasa, harga, nama_kategori, nama_freelancer
 FROM view_riwayat_rekomendasi
 WHERE id_klien = id_klien_cek
 ORDER BY id_rekomendasi DESC;
END //

DROP PROCEDURE IF EXISTS membuat_kategori //
CREATE PROCEDURE membuat_kategori(IN nama_kategori_baru VARCHAR(100))
BEGIN
 DECLARE EXIT HANDLER FOR 1062
 BEGIN
  ROLLBACK;
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Nama kategori sudah ada';
 END;
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
  ROLLBACK;
  RESIGNAL;
 END;

 START TRANSACTION;

 IF nama_kategori_baru IS NULL OR TRIM(nama_kategori_baru) = '' THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Nama kategori tidak boleh kosong';
 END IF;

 INSERT INTO kategori (nama_kategori) VALUES (TRIM(nama_kategori_baru));
 COMMIT;

 SELECT id_kategori, nama_kategori
 FROM kategori
 WHERE id_kategori = LAST_INSERT_ID();
END //

DROP PROCEDURE IF EXISTS mengubah_kategori //
CREATE PROCEDURE mengubah_kategori(IN id_target INT, IN nama_kategori_baru VARCHAR(100))
BEGIN
 DECLARE ditemukan INT DEFAULT NULL;
 DECLARE EXIT HANDLER FOR 1062
 BEGIN
  ROLLBACK;
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Nama kategori sudah ada';
 END;
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
  ROLLBACK;
  RESIGNAL;
 END;

 START TRANSACTION;

 SELECT id_kategori INTO ditemukan FROM kategori
 WHERE id_kategori = id_target
 FOR UPDATE;

 IF ditemukan IS NULL THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kategori tidak ditemukan';
 ELSEIF nama_kategori_baru IS NULL OR TRIM(nama_kategori_baru) = '' THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Nama kategori tidak boleh kosong';
 END IF;

 UPDATE kategori
 SET nama_kategori = TRIM(nama_kategori_baru)
 WHERE id_kategori = id_target;
 COMMIT;

 SELECT id_kategori, nama_kategori
 FROM kategori
 WHERE id_kategori = id_target;
END //

DROP PROCEDURE IF EXISTS daftar_jasa_freelancer //
CREATE PROCEDURE daftar_jasa_freelancer(IN p_id_freelancer INT)
BEGIN
 IF cek_freelancer(p_id_freelancer) = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Freelancer tidak ditemukan';
 END IF;

 SELECT id_jasa, nama_jasa, harga, id_kategori, nama_kategori,
        id_freelancer, nama_freelancer, jumlah_pesanan_selesai, rata_rata_rating
 FROM view_performa_jasa
 WHERE id_freelancer = p_id_freelancer
 ORDER BY id_jasa DESC;
END //

DROP PROCEDURE IF EXISTS mengambil_pengguna_by_id //
CREATE PROCEDURE mengambil_pengguna_by_id(IN id_target INT)
BEGIN
 IF id_target IS NULL OR cek_pengguna_ada(id_target) = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pengguna tidak ditemukan';
 END IF;

 SELECT id_pengguna, nama, email, peran, jumlah_jasa, jumlah_pesanan
 FROM view_daftar_pengguna
 WHERE id_pengguna = id_target;
END //

DROP PROCEDURE IF EXISTS daftar_kategori //
CREATE PROCEDURE daftar_kategori()
BEGIN
 SELECT id_kategori, nama_kategori, jumlah_jasa
 FROM view_daftar_kategori
 ORDER BY id_kategori ASC;
END //

DROP PROCEDURE IF EXISTS detail_jasa //
CREATE PROCEDURE detail_jasa(IN p_id_jasa INT)
BEGIN
 IF p_id_jasa IS NULL OR NOT EXISTS (SELECT 1 FROM jasa WHERE id_jasa = p_id_jasa) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Jasa tidak ditemukan';
 END IF;

 SELECT j.id_jasa, j.nama_jasa, j.deskripsi, j.harga,
        v.id_kategori, v.nama_kategori,
        v.id_freelancer, v.nama_freelancer,
        v.jumlah_pesanan_selesai, v.rata_rata_rating
 FROM jasa j
 JOIN view_performa_jasa v ON v.id_jasa = j.id_jasa
 WHERE j.id_jasa = p_id_jasa;
END //

DROP PROCEDURE IF EXISTS logout_token //
CREATE PROCEDURE logout_token(
 IN p_jti VARCHAR(64),
 IN p_id_pengguna INT,
 IN p_expired_at DATETIME
)
BEGIN
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
  ROLLBACK;
  RESIGNAL;
 END;

 START TRANSACTION;

 IF p_jti IS NULL OR TRIM(p_jti) = '' THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Token JTI wajib diisi';
 ELSEIF p_id_pengguna IS NULL OR cek_pengguna_ada(p_id_pengguna) = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pengguna tidak ditemukan';
 ELSEIF p_expired_at IS NULL THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Waktu kedaluwarsa token wajib diisi';
 END IF;

 INSERT IGNORE INTO revoked_token (jti, id_pengguna, expired_at)
 VALUES (TRIM(p_jti), p_id_pengguna, p_expired_at);
 COMMIT;

 SELECT 'Logout berhasil' AS status,
        'Token berhasil dicabut di database.' AS pesan;
END //

DROP PROCEDURE IF EXISTS cek_token_revoked //
CREATE PROCEDURE cek_token_revoked(IN p_jti VARCHAR(64))
BEGIN
 SELECT COUNT(*) AS is_revoked
 FROM view_revoked_token
 WHERE jti = TRIM(p_jti);
END //

DROP PROCEDURE IF EXISTS mencari_pesanan_freelancer //
CREATE PROCEDURE mencari_pesanan_freelancer(
 IN p_id_freelancer INT,
 IN kata_kunci VARCHAR(150),
 IN status_pesanan VARCHAR(20)
)
BEGIN
 IF p_id_freelancer IS NULL OR cek_freelancer(p_id_freelancer) = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Freelancer tidak ditemukan';
 ELSEIF status_pesanan IS NOT NULL AND cek_status_pesanan_valid(status_pesanan) = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Status harus Diproses, Selesai, atau Dibatalkan';
 END IF;

 SELECT ps.id_pesanan, ps.id_pengguna AS id_klien, u.nama AS nama_klien,
        ps.id_jasa, j.nama_jasa, ps.tanggal_pesan, ps.batas_waktu,
        ps.total_harga, ps.skor_rating, ps.status
 FROM pesanan ps
 JOIN pengguna u ON u.id_pengguna = ps.id_pengguna
 JOIN jasa j ON j.id_jasa = ps.id_jasa
 WHERE j.id_pengguna = p_id_freelancer
   AND (kata_kunci IS NULL OR j.nama_jasa LIKE CONCAT('%', kata_kunci, '%'))
   AND (status_pesanan IS NULL OR ps.status = status_pesanan)
 ORDER BY ps.tanggal_pesan DESC, ps.id_pesanan DESC;
END //

DROP PROCEDURE IF EXISTS rekomendasi_jasa_by_kategori //
CREATE PROCEDURE rekomendasi_jasa_by_kategori(IN p_id_kategori INT)
BEGIN
 IF p_id_kategori IS NOT NULL AND cek_kategori(p_id_kategori) = 0 THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kategori tidak ditemukan';
 END IF;

 SELECT id_jasa, nama_jasa, harga, id_kategori, nama_kategori,
        id_freelancer, nama_freelancer, jumlah_pesanan_selesai, rata_rata_rating,
        IF(rata_rata_rating IS NULL, 'Harga termurah (belum ada rating)', 'Rata-rata rating tertinggi') AS dasar_rekomendasi
 FROM view_performa_jasa
 WHERE (p_id_kategori IS NULL OR id_kategori = p_id_kategori)
 ORDER BY rata_rata_rating DESC, harga ASC, id_jasa ASC;
END //

DELIMITER ;
