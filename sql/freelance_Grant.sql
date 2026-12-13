USE freelancehub;

-- =====================================================================
-- USER PRIVILEGE (LEAST PRIVILEGE PRINCIPLE)
-- Reset hak akses dan berikan HANYA EXECUTE pada 9 Stored Procedure
-- yang digunakan oleh Use Case REST API (tanpa akses langsung ke tabel).
-- =====================================================================
DROP USER IF EXISTS 'api_freelancer'@'localhost';
CREATE USER 'api_freelancer'@'localhost' IDENTIFIED BY 'Rahasia123!';

-- Use Case 1: Mencari Jasa Freelancer
GRANT EXECUTE ON PROCEDURE freelancehub.mencari_jasa TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mencari_jasa_paginated TO 'api_freelancer'@'localhost';

-- Use Case 2: Mendapatkan Rekomendasi Jasa Freelancer
GRANT EXECUTE ON PROCEDURE freelancehub.mendapatkan_rekomendasi TO 'api_freelancer'@'localhost';

-- Use Case 3: Membuat & Melihat Pesanan Jasa Freelancer
GRANT EXECUTE ON PROCEDURE freelancehub.membuat_pesanan TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mencari_pesanan TO 'api_freelancer'@'localhost';

-- Use Case 4: Mengkonfirmasi Penyelesaian Pesanan
GRANT EXECUTE ON PROCEDURE freelancehub.mengkonfirmasi_pesanan TO 'api_freelancer'@'localhost';

-- Use Case 5: Memberikan Rating Skor
GRANT EXECUTE ON PROCEDURE freelancehub.memberikan_rating TO 'api_freelancer'@'localhost';

-- Use Case 6: Membuat Akun (+ Login JWT & Demo Cascade Delete)
GRANT EXECUTE ON PROCEDURE freelancehub.membuat_akun TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.mengambil_pengguna_by_email TO 'api_freelancer'@'localhost';
GRANT EXECUTE ON PROCEDURE freelancehub.menghapus_pengguna TO 'api_freelancer'@'localhost';

FLUSH PRIVILEGES;
SHOW GRANTS FOR 'api_freelancer'@'localhost';
