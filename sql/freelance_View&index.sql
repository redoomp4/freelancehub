USE freelancehub;

## view untuk tabel pengguna (tanpa kata_sandi)
CREATE VIEW view_daftar_pengguna AS
SELECT u.id_pengguna, u.nama, u.email, u.peran,
       (SELECT COUNT(*) FROM jasa j WHERE j.id_pengguna = u.id_pengguna) AS jumlah_jasa,
       (SELECT COUNT(*) FROM pesanan p WHERE p.id_pengguna = u.id_pengguna) AS jumlah_pesanan
FROM pengguna u;
SELECT * FROM view_daftar_pengguna;


## view untuk tabel kategori
CREATE VIEW view_daftar_kategori AS
SELECT k.id_kategori, k.nama_kategori, COUNT(j.id_jasa) AS jumlah_jasa
FROM kategori k
LEFT JOIN jasa j ON j.id_kategori = k.id_kategori
GROUP BY k.id_kategori, k.nama_kategori;

SELECT * FROM view_daftar_kategori;

## view untuk tabel jasa
CREATE VIEW view_daftar_jasa AS
SELECT j.id_jasa, j.nama_jasa, j.deskripsi, j.harga,
       k.id_kategori, k.nama_kategori,
       u.id_pengguna AS id_freelancer, u.nama AS nama_freelancer
FROM jasa j
JOIN kategori k ON k.id_kategori = j.id_kategori
JOIN pengguna u ON u.id_pengguna = j.id_pengguna;

SELECT * FROM view_daftar_jasa;


## view untuk tabel rekomendasi_ai
CREATE VIEW view_riwayat_rekomendasi AS
SELECT r.id_rekomendasi, r.id_pengguna AS id_klien, u.nama AS nama_klien,
       r.id_jasa, j.nama_jasa, j.harga, k.nama_kategori,
       f.nama AS nama_freelancer
FROM rekomendasi_ai r
JOIN pengguna u ON u.id_pengguna = r.id_pengguna
JOIN jasa j ON j.id_jasa = r.id_jasa
JOIN kategori k ON k.id_kategori = j.id_kategori
JOIN pengguna f ON f.id_pengguna = j.id_pengguna;

SELECT * FROM view_riwayat_rekomendasi;

## view untuk tabel pesanan
CREATE VIEW view_status_pesanan AS
SELECT ps.id_pesanan, ps.id_pengguna AS id_klien, u.nama AS nama_klien,
       ps.id_jasa, j.nama_jasa, ps.tanggal_pesan, ps.batas_waktu,
       ps.total_harga, ps.skor_rating, ps.status
FROM pesanan ps
JOIN pengguna u ON u.id_pengguna = ps.id_pengguna
JOIN jasa j ON j.id_jasa = ps.id_jasa;	

SELECT * FROM view_status_pesanan;

#View untuk login
CREATE VIEW view_login_pengguna AS
SELECT id_pengguna, email, kata_sandi
FROM pengguna;

SELECT * FROM view_login_pengguna;

## Membuat index
CREATE INDEX idx_jasa_kategori_harga ON jasa(id_kategori, harga);
EXPLAIN SELECT id_jasa FROM jasa WHERE harga <= 250000;


CREATE INDEX idx_jasa_harga ON jasa(harga);
CREATE FULLTEXT INDEX idx_jasa_fulltext ON jasa(nama_jasa, deskripsi);
EXPLAIN SELECT id_jasa FROM jasa IGNORE INDEX (idx_jasa_kategori_harga, idx_jasa_harga) WHERE id_kategori = 1 ORDER BY harga;

