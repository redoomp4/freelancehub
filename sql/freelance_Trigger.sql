USE freelancehub;

DELIMITER //

## Trigger untuk otomasi pencatatan ke tabel lain (log_aktivitas)
## Catatan: Validasi bisnis ditangani oleh FUNCTION & PROCEDURE, bukan TRIGGER.

DROP TRIGGER IF EXISTS trg_rating_pesanan_selesai //
DROP TRIGGER IF EXISTS trg_rating_pesanan_baru //
DROP TRIGGER IF EXISTS trg_jasa_pemilik_baru //
DROP TRIGGER IF EXISTS trg_jasa_pemilik_ubah //
DROP TRIGGER IF EXISTS trg_jasa_after_insert //
DROP TRIGGER IF EXISTS trg_pesanan_after_insert //
DROP TRIGGER IF EXISTS trg_pesanan_after_update //
DROP TRIGGER IF EXISTS trg_pengguna_before_delete //

-- 1. Saat jasa baru ditambahkan -> otomatis mencatat ke tabel log_aktivitas
CREATE TRIGGER trg_jasa_after_insert
AFTER INSERT ON jasa FOR EACH ROW
BEGIN
 INSERT INTO log_aktivitas (tabel_terkait, id_referensi, aksi, keterangan)
 VALUES (
  'jasa',
  NEW.id_jasa,
  'INSERT',
  CONCAT('Jasa baru ditambahkan: ', NEW.nama_jasa, ' (Harga: Rp', NEW.harga, ') oleh Freelancer ID ', NEW.id_pengguna)
 );
END //

-- 2. Saat pesanan baru dibuat -> otomatis mencatat ke tabel log_aktivitas
CREATE TRIGGER trg_pesanan_after_insert
AFTER INSERT ON pesanan FOR EACH ROW
BEGIN
 INSERT INTO log_aktivitas (tabel_terkait, id_referensi, aksi, keterangan)
 VALUES (
  'pesanan',
  NEW.id_pesanan,
  'INSERT',
  CONCAT('Pesanan baru dibuat oleh Klien ID ', NEW.id_pengguna, ' untuk Jasa ID ', NEW.id_jasa, ' (Total: Rp', NEW.total_harga, ')')
 );
END //

-- 3. Saat status atau rating pesanan diperbarui -> otomatis mencatat ke tabel log_aktivitas
CREATE TRIGGER trg_pesanan_after_update
AFTER UPDATE ON pesanan FOR EACH ROW
BEGIN
 IF OLD.status <> NEW.status THEN
  INSERT INTO log_aktivitas (tabel_terkait, id_referensi, aksi, keterangan)
  VALUES (
   'pesanan',
   NEW.id_pesanan,
   'UPDATE',
   CONCAT('Status pesanan berubah dari ', OLD.status, ' menjadi ', NEW.status)
  );
 END IF;

 IF OLD.skor_rating IS NULL AND NEW.skor_rating IS NOT NULL THEN
  INSERT INTO log_aktivitas (tabel_terkait, id_referensi, aksi, keterangan)
  VALUES (
   'pesanan',
   NEW.id_pesanan,
   'UPDATE',
   CONCAT('Klien memberikan rating ', NEW.skor_rating, ' untuk pesanan ID ', NEW.id_pesanan)
  );
 END IF;
END //

-- 4. Saat pengguna (Freelancer/Klien) dihapus -> otomatis mencatat log audit sebelum cascade delete menghapus jasa & pesanan terkait
CREATE TRIGGER trg_pengguna_before_delete
BEFORE DELETE ON pengguna FOR EACH ROW
BEGIN
 DECLARE jml_jasa INT DEFAULT 0;
 DECLARE jml_pesanan INT DEFAULT 0;

 SELECT COUNT(*) INTO jml_jasa
 FROM jasa
 WHERE id_pengguna = OLD.id_pengguna;

 SELECT COUNT(*) INTO jml_pesanan
 FROM pesanan
 WHERE id_pengguna = OLD.id_pengguna
    OR id_jasa IN (SELECT id_jasa FROM jasa WHERE id_pengguna = OLD.id_pengguna);

 INSERT INTO log_aktivitas (tabel_terkait, id_referensi, aksi, keterangan)
 VALUES (
  'pengguna',
  OLD.id_pengguna,
  'DELETE',
  CONCAT('Pengguna ', OLD.nama, ' (', OLD.peran, ') dihapus. Cascade ikut menghapus ', jml_jasa, ' jasa dan ', jml_pesanan, ' pesanan terkait.')
 );
END //

DELIMITER ;
