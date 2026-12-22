USE freelancehub;

EXPLAIN SELECT id_jasa, nama_jasa, harga
FROM jasa
WHERE id_kategori = 1;

EXPLAIN SELECT id_jasa, nama_jasa, harga
FROM jasa
WHERE harga <= 500000
ORDER BY harga;

EXPLAIN SELECT id_jasa, nama_jasa, harga
FROM jasa IGNORE INDEX (idx_jasa_kategori_harga, idx_jasa_harga)
WHERE id_kategori = 1
ORDER BY harga;

EXPLAIN SELECT id_jasa, nama_jasa, harga, nama_kategori, nama_freelancer
FROM view_daftar_jasa
WHERE id_kategori = 1 AND harga <= 1000000
ORDER BY harga;
