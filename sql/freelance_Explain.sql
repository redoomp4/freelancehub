USE freelancehub;

-- =====================================================================
-- ANALISIS QUERY OPTIMIZATION & EXPLAIN (B+Tree Index vs Full Table Scan)
-- Jalankan file ini secara terpisah untuk demo optimasi query ke dosen.
-- =====================================================================

-- 1. Filter berdasarkan kategori (Index Lookup: type = ref)
EXPLAIN SELECT id_jasa, nama_jasa, harga
FROM jasa
WHERE id_kategori = 1;

-- 2. Range query harga menggunakan B+Tree Index (type = range / index)
EXPLAIN SELECT id_jasa, nama_jasa, harga
FROM jasa
WHERE harga <= 500000
ORDER BY harga;

-- 3. Perbandingan TANPA Index (Full Table Scan: type = ALL + Using filesort)
EXPLAIN SELECT id_jasa, nama_jasa, harga
FROM jasa IGNORE INDEX (idx_jasa_kategori_harga, idx_jasa_harga)
WHERE id_kategori = 1
ORDER BY harga;

-- 4. Optimasi pada VIEW (view_daftar_jasa memanfaatkan index tabel asal via View Merge)
EXPLAIN SELECT id_jasa, nama_jasa, harga, nama_kategori, nama_freelancer
FROM view_daftar_jasa
WHERE id_kategori = 1 AND harga <= 1000000
ORDER BY harga;
