USE freelancehub;

DELIMITER //
## Membuat Function (Validasi & Kalkulasi)

DROP FUNCTION IF EXISTS cek_email_terdaftar //
CREATE FUNCTION cek_email_terdaftar(email_cek VARCHAR(150))
RETURNS INT READS SQL DATA
BEGIN
 RETURN (SELECT COUNT(*) FROM pengguna WHERE email = email_cek);
END //
-- Contoh uji: SELECT cek_email_terdaftar('ridho@gmail.com') AS email_ada;

DROP FUNCTION IF EXISTS cek_klien //
CREATE FUNCTION cek_klien(id_klien INT)
RETURNS INT READS SQL DATA
BEGIN
 RETURN (SELECT COUNT(*) FROM pengguna WHERE id_pengguna = id_klien AND peran = 'Klien');
END //
-- Contoh uji: SELECT cek_klien(4) AS klien_siti, cek_klien(1) AS klien_ridho;

DROP FUNCTION IF EXISTS cek_freelancer //
CREATE FUNCTION cek_freelancer(id_freelancer INT)
RETURNS INT READS SQL DATA
BEGIN
 RETURN (SELECT COUNT(*) FROM pengguna WHERE id_pengguna = id_freelancer AND peran = 'Freelancer');
END //
-- Contoh uji: SELECT cek_freelancer(1) AS fl_ridho, cek_freelancer(4) AS fl_siti;

DROP FUNCTION IF EXISTS cek_kategori //
CREATE FUNCTION cek_kategori(id_kategori_cek INT)
RETURNS INT READS SQL DATA
BEGIN
 RETURN (SELECT COUNT(*) FROM kategori WHERE id_kategori = id_kategori_cek);
END //
-- Contoh uji: SELECT cek_kategori(3) AS cek_kategori;

DROP FUNCTION IF EXISTS hitung_total_harga //
CREATE FUNCTION hitung_total_harga(id_jasa_pilihan INT)
RETURNS DECIMAL(15,2) READS SQL DATA
BEGIN
 RETURN (SELECT harga FROM jasa WHERE id_jasa = id_jasa_pilihan);
END //
-- Contoh uji: SELECT hitung_total_harga(3) AS harga_jasa_3;

DROP FUNCTION IF EXISTS cek_rating //
CREATE FUNCTION cek_rating(nilai_rating DECIMAL(2,1))
RETURNS INT DETERMINISTIC
BEGIN
 RETURN IF(nilai_rating BETWEEN 1 AND 5, 1, 0);
END //
-- Contoh uji: SELECT cek_rating(5.0) AS rating5, cek_rating(0.5) AS rating05, cek_rating(9.0) AS rating9;

DROP FUNCTION IF EXISTS cek_harga_valid //
CREATE FUNCTION cek_harga_valid(harga_cek DECIMAL(15,2))
RETURNS INT DETERMINISTIC
BEGIN
 RETURN IF(harga_cek IS NOT NULL AND harga_cek > 0, 1, 0);
END //
-- Contoh uji: SELECT cek_harga_valid(250000) AS valid_harga, cek_harga_valid(0) AS nol, cek_harga_valid(-100) AS negatif;

DROP FUNCTION IF EXISTS cek_pesanan_boleh_rating //
CREATE FUNCTION cek_pesanan_boleh_rating(id_pesanan_cek INT, id_klien_cek INT)
RETURNS INT READS SQL DATA
BEGIN
 RETURN (
  SELECT COUNT(*)
  FROM pesanan
  WHERE id_pesanan = id_pesanan_cek
    AND id_pengguna = id_klien_cek
    AND status = 'Selesai'
    AND skor_rating IS NULL
 );
END //
-- Contoh uji: SELECT cek_pesanan_boleh_rating(1, 4) AS boleh_rating;

DELIMITER ;
