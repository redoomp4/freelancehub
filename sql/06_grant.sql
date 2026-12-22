USE freelancehub;

DROP USER IF EXISTS 'api_freelancer'@'localhost';
CREATE USER 'api_freelancer'@'localhost' IDENTIFIED BY 'Rahasia123!';

GRANT EXECUTE ON PROCEDURE freelancehub.mencari_jasa TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mencari_jasa_paginated TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.detail_jasa TO 'api_freelancer'@'localhost';

GRANT EXECUTE ON PROCEDURE freelancehub.logout_token TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.cek_token_revoked TO 'api_freelancer'@'localhost';

GRANT EXECUTE ON PROCEDURE freelancehub.mendapatkan_rekomendasi TO 'api_freelancer'@'localhost';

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

FLUSH PRIVILEGES;
SHOW GRANTS FOR 'api_freelancer'@'localhost';
