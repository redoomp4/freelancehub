USE freelancehub;

CREATE OR REPLACE VIEW view_daftar_pengguna AS
SELECT u.id_pengguna, u.nama, u.email, u.peran,
       (SELECT COUNT(*) FROM jasa j WHERE j.id_pengguna = u.id_pengguna) AS jumlah_jasa,
       (SELECT COUNT(*) FROM pesanan p WHERE p.id_pengguna = u.id_pengguna) AS jumlah_pesanan
FROM pengguna u;

CREATE OR REPLACE VIEW view_daftar_kategori AS
SELECT k.id_kategori, k.nama_kategori, COUNT(j.id_jasa) AS jumlah_jasa
FROM kategori k
LEFT JOIN jasa j ON j.id_kategori = k.id_kategori
GROUP BY k.id_kategori, k.nama_kategori;

CREATE OR REPLACE VIEW view_daftar_jasa AS
SELECT j.id_jasa, j.nama_jasa, j.deskripsi, j.harga,
       k.id_kategori, k.nama_kategori,
       u.id_pengguna AS id_freelancer, u.nama AS nama_freelancer,
       hitung_rata_rating_jasa(j.id_jasa) AS rata_rata_rating
FROM jasa j
JOIN kategori k ON k.id_kategori = j.id_kategori
JOIN pengguna u ON u.id_pengguna = j.id_pengguna;

CREATE OR REPLACE VIEW view_riwayat_rekomendasi AS
SELECT r.id_rekomendasi, r.id_pengguna AS id_klien, u.nama AS nama_klien,
       r.id_jasa, j.nama_jasa, j.harga, k.nama_kategori,
       f.nama AS nama_freelancer
FROM rekomendasi_ai r
JOIN pengguna u ON u.id_pengguna = r.id_pengguna
JOIN jasa j ON j.id_jasa = r.id_jasa
JOIN kategori k ON k.id_kategori = j.id_kategori
JOIN pengguna f ON f.id_pengguna = j.id_pengguna;

CREATE OR REPLACE VIEW view_status_pesanan AS
SELECT ps.id_pesanan, ps.id_pengguna AS id_klien, u.nama AS nama_klien,
       j.id_pengguna AS id_freelancer, ps.id_jasa, j.nama_jasa,
       ps.tanggal_pesan, ps.batas_waktu, ps.total_harga, ps.skor_rating, ps.status
FROM pesanan ps
JOIN pengguna u ON u.id_pengguna = ps.id_pengguna
JOIN jasa j ON j.id_jasa = ps.id_jasa;

CREATE OR REPLACE VIEW view_login_pengguna AS
SELECT id_pengguna, email, kata_sandi
FROM pengguna;

CREATE OR REPLACE VIEW view_performa_jasa AS
SELECT j.id_jasa, j.nama_jasa, j.harga,
       k.id_kategori, k.nama_kategori,
       u.id_pengguna AS id_freelancer, u.nama AS nama_freelancer,
       COUNT(p.id_pesanan) AS jumlah_pesanan_selesai,
       ROUND(AVG(p.skor_rating), 2) AS rata_rata_rating
FROM jasa j
JOIN kategori k ON k.id_kategori = j.id_kategori
JOIN pengguna u ON u.id_pengguna = j.id_pengguna
LEFT JOIN pesanan p ON p.id_jasa = j.id_jasa AND p.status = 'Selesai'
GROUP BY j.id_jasa, j.nama_jasa, j.harga,
         k.id_kategori, k.nama_kategori,
         u.id_pengguna, u.nama;

CREATE OR REPLACE VIEW view_revoked_token AS
SELECT rt.id_revoked, rt.jti, rt.id_pengguna, u.nama, rt.revoked_at, rt.expired_at
FROM revoked_token rt
JOIN pengguna u ON u.id_pengguna = rt.id_pengguna;

CREATE INDEX idx_jasa_kategori_harga ON jasa(id_kategori, harga);
CREATE INDEX idx_jasa_harga ON jasa(harga);
CREATE FULLTEXT INDEX idx_jasa_fulltext ON jasa(nama_jasa, deskripsi);
CREATE INDEX idx_pesanan_klien_status ON pesanan(id_pengguna, status, tanggal_pesan);
CREATE INDEX idx_pesanan_jasa_status ON pesanan(id_jasa, status);
CREATE INDEX idx_rekomendasi_pengguna ON rekomendasi_ai(id_pengguna, id_rekomendasi);
CREATE INDEX idx_revoked_token_pengguna ON revoked_token(id_pengguna);