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

DELIMITER ;
