USE freelancehub;

-- ==========================================================
-- 1. USER ADMIN / FULL API EXECUTE (dipakai Express .env)
--    Least Privilege: hanya EXECUTE 28 stored procedure API
-- ==========================================================
DROP USER IF EXISTS 'api_freelancer'@'localhost';
CREATE USER 'api_freelancer'@'localhost' IDENTIFIED BY 'Rahasia123!';

GRANT EXECUTE ON PROCEDURE freelancehub.mencari_jasa TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mencari_jasa_paginated TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.detail_jasa TO 'api_freelancer'@'localhost';

GRANT EXECUTE ON PROCEDURE freelancehub.logout_token TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.cek_token_revoked TO 'api_freelancer'@'localhost';

GRANT EXECUTE ON PROCEDURE freelancehub.mendapatkan_rekomendasi TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.rekomendasi_jasa_by_kategori TO 'api_freelancer'@'localhost';

GRANT EXECUTE ON PROCEDURE freelancehub.membuat_pesanan TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mencari_pesanan TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mencari_pesanan_freelancer TO 'api_freelancer'@'localhost';

GRANT EXECUTE ON PROCEDURE freelancehub.mengkonfirmasi_pesanan TO 'api_freelancer'@'localhost';

GRANT EXECUTE ON PROCEDURE freelancehub.memberikan_rating TO 'api_freelancer'@'localhost';

GRANT EXECUTE ON PROCEDURE freelancehub.membuat_akun TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mengambil_pengguna_by_email TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mengambil_pengguna_by_id TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mengubah_pengguna TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.menghapus_pengguna TO 'api_freelancer'@'localhost';

GRANT EXECUTE ON PROCEDURE freelancehub.daftar_kategori TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.membuat_kategori TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mengubah_kategori TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.menghapus_kategori TO 'api_freelancer'@'localhost';

GRANT EXECUTE ON PROCEDURE freelancehub.daftar_jasa_freelancer TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.membuat_jasa TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mengubah_jasa TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.menghapus_jasa TO 'api_freelancer'@'localhost';

GRANT EXECUTE ON PROCEDURE freelancehub.daftar_rekomendasi TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.menghapus_rekomendasi TO 'api_freelancer'@'localhost';

GRANT EXECUTE ON PROCEDURE freelancehub.membatalkan_pesanan TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.menghapus_pesanan TO 'api_freelancer'@'localhost';

-- ==========================================================
-- 2. USER KLIEN 1 (hanya EXECUTE 20 procedure Klien & Auth)
--    Tidak boleh kelola kategori/jasa freelancer atau query tabel
-- ==========================================================
DROP USER IF EXISTS 'klien_1'@'localhost';
CREATE USER 'klien_1'@'localhost' IDENTIFIED BY 'Klien123!';

GRANT EXECUTE ON PROCEDURE freelancehub.membuat_akun TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mengambil_pengguna_by_email TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mengambil_pengguna_by_id TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mengubah_pengguna TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.menghapus_pengguna TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.logout_token TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.cek_token_revoked TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.daftar_kategori TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mencari_jasa TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mencari_jasa_paginated TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.detail_jasa TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mendapatkan_rekomendasi TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.rekomendasi_jasa_by_kategori TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.daftar_rekomendasi TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.menghapus_rekomendasi TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.membuat_pesanan TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mencari_pesanan TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mengkonfirmasi_pesanan TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.memberikan_rating TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.membatalkan_pesanan TO 'klien_1'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.menghapus_pesanan TO 'klien_1'@'localhost';

-- ==========================================================
-- 3. USER KLIEN 2 (hanya EXECUTE 20 procedure Klien & Auth)
--    Tidak boleh kelola kategori/jasa freelancer atau query tabel
-- ==========================================================
DROP USER IF EXISTS 'klien_2'@'localhost';
CREATE USER 'klien_2'@'localhost' IDENTIFIED BY 'Klien123!';

GRANT EXECUTE ON PROCEDURE freelancehub.membuat_akun TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mengambil_pengguna_by_email TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mengambil_pengguna_by_id TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mengubah_pengguna TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.menghapus_pengguna TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.logout_token TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.cek_token_revoked TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.daftar_kategori TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mencari_jasa TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mencari_jasa_paginated TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.detail_jasa TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mendapatkan_rekomendasi TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.rekomendasi_jasa_by_kategori TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.daftar_rekomendasi TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.menghapus_rekomendasi TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.membuat_pesanan TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mencari_pesanan TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mengkonfirmasi_pesanan TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.memberikan_rating TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.membatalkan_pesanan TO 'klien_2'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.menghapus_pesanan TO 'klien_2'@'localhost';

FLUSH PRIVILEGES;

SHOW GRANTS FOR 'api_freelancer'@'localhost';
SHOW GRANTS FOR 'klien_1'@'localhost';
SHOW GRANTS FOR 'klien_2'@'localhost';
