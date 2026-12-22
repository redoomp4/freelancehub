USE freelancehub;

DELIMITER //

DROP FUNCTION IF EXISTS cek_email_terdaftar //
CREATE FUNCTION cek_email_terdaftar(email_cek VARCHAR(150))
RETURNS INT READS SQL DATA
BEGIN
 RETURN (SELECT COUNT(*) FROM pengguna WHERE email = email_cek);
END //

DROP FUNCTION IF EXISTS cek_klien //
CREATE FUNCTION cek_klien(id_klien INT)
RETURNS INT READS SQL DATA
BEGIN
 RETURN (SELECT COUNT(*) FROM pengguna WHERE id_pengguna = id_klien AND peran = 'Klien');
END //

DROP FUNCTION IF EXISTS cek_freelancer //
CREATE FUNCTION cek_freelancer(id_freelancer INT)
RETURNS INT READS SQL DATA
BEGIN
 RETURN (SELECT COUNT(*) FROM pengguna WHERE id_pengguna = id_freelancer AND peran = 'Freelancer');
END //

DROP FUNCTION IF EXISTS cek_kategori //
CREATE FUNCTION cek_kategori(id_kategori_cek INT)
RETURNS INT READS SQL DATA
BEGIN
 RETURN (SELECT COUNT(*) FROM kategori WHERE id_kategori = id_kategori_cek);
END //

DROP FUNCTION IF EXISTS hitung_total_harga //
CREATE FUNCTION hitung_total_harga(id_jasa_pilihan INT)
RETURNS DECIMAL(15,2) READS SQL DATA
BEGIN
 RETURN (SELECT harga FROM jasa WHERE id_jasa = id_jasa_pilihan);
END //

DROP FUNCTION IF EXISTS cek_rating //
CREATE FUNCTION cek_rating(nilai_rating DECIMAL(2,1))
RETURNS INT DETERMINISTIC
BEGIN
 RETURN IF(nilai_rating BETWEEN 1 AND 5, 1, 0);
END //

DROP FUNCTION IF EXISTS cek_harga_valid //
CREATE FUNCTION cek_harga_valid(harga_cek DECIMAL(15,2))
RETURNS INT DETERMINISTIC
BEGIN
 RETURN IF(harga_cek IS NOT NULL AND harga_cek > 0, 1, 0);
END //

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

DROP FUNCTION IF EXISTS cek_pengguna_ada //
CREATE FUNCTION cek_pengguna_ada(id_pengguna_cek INT)
RETURNS INT READS SQL DATA
BEGIN
 RETURN (SELECT COUNT(*) FROM pengguna WHERE id_pengguna = id_pengguna_cek);
END //

DROP FUNCTION IF EXISTS cek_format_email //
CREATE FUNCTION cek_format_email(email_cek VARCHAR(150))
RETURNS INT DETERMINISTIC
BEGIN
 RETURN IF(email_cek IS NOT NULL AND TRIM(email_cek) LIKE '%_@_%._%', 1, 0);
END //

DROP FUNCTION IF EXISTS cek_peran_valid //
CREATE FUNCTION cek_peran_valid(peran_cek VARCHAR(20))
RETURNS INT DETERMINISTIC
BEGIN
 RETURN IF(peran_cek IN ('Klien','Freelancer'), 1, 0);
END //

DROP FUNCTION IF EXISTS cek_status_pesanan_valid //
CREATE FUNCTION cek_status_pesanan_valid(status_cek VARCHAR(20))
RETURNS INT DETERMINISTIC
BEGIN
 RETURN IF(status_cek IN ('Diproses','Selesai','Dibatalkan'), 1, 0);
END //

DROP FUNCTION IF EXISTS cek_batas_waktu_valid //
CREATE FUNCTION cek_batas_waktu_valid(tanggal_deadline DATE)
RETURNS INT READS SQL DATA
BEGIN
 RETURN IF(tanggal_deadline IS NOT NULL AND tanggal_deadline >= CURRENT_DATE, 1, 0);
END //

DROP FUNCTION IF EXISTS cek_kategori_dipakai //
CREATE FUNCTION cek_kategori_dipakai(id_kategori_cek INT)
RETURNS INT READS SQL DATA
BEGIN
 RETURN (SELECT COUNT(*) FROM jasa WHERE id_kategori = id_kategori_cek);
END //

DROP FUNCTION IF EXISTS hitung_rata_rating_jasa //
CREATE FUNCTION hitung_rata_rating_jasa(id_jasa_cek INT)
RETURNS DECIMAL(3,2) READS SQL DATA
BEGIN
 RETURN (
  SELECT ROUND(AVG(skor_rating), 2)
  FROM pesanan
  WHERE id_jasa = id_jasa_cek
    AND status = 'Selesai'
 );
END //

DELIMITER ;
