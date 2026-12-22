CREATE DATABASE IF NOT EXISTS freelancehub;
USE freelancehub;

CREATE TABLE pengguna (
 id_pengguna INT AUTO_INCREMENT PRIMARY KEY,
 nama VARCHAR(100) NOT NULL,
 email VARCHAR(150) NOT NULL UNIQUE,
 kata_sandi VARCHAR(255) NOT NULL,
 peran ENUM('Klien','Freelancer') NOT NULL
);

CREATE TABLE kategori (
 id_kategori INT AUTO_INCREMENT PRIMARY KEY,
 nama_kategori VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE jasa (
 id_jasa INT AUTO_INCREMENT PRIMARY KEY,
 id_pengguna INT NOT NULL,
 id_kategori INT NOT NULL,
 nama_jasa VARCHAR(150) NOT NULL,
 deskripsi TEXT,
 harga DECIMAL(15,2) NOT NULL,
 CONSTRAINT chk_jasa_harga CHECK (harga > 0),
 FOREIGN KEY (id_pengguna) REFERENCES pengguna(id_pengguna),
 FOREIGN KEY (id_kategori) REFERENCES kategori(id_kategori)
);

CREATE TABLE rekomendasi_ai (
 id_rekomendasi INT AUTO_INCREMENT PRIMARY KEY,
 id_pengguna INT NOT NULL,
 id_jasa INT NOT NULL,
 FOREIGN KEY (id_pengguna) REFERENCES pengguna(id_pengguna),
 FOREIGN KEY (id_jasa) REFERENCES jasa(id_jasa)
);

CREATE TABLE pesanan (
 id_pesanan INT AUTO_INCREMENT PRIMARY KEY,
 id_pengguna INT NOT NULL,
 id_jasa INT NOT NULL,
 tanggal_pesan DATE NOT NULL,
 batas_waktu DATE NOT NULL,
 total_harga DECIMAL(15,2) NOT NULL,
 skor_rating DECIMAL(2,1) NULL,
 status ENUM('Diproses','Selesai','Dibatalkan') NOT NULL DEFAULT 'Diproses',
 CONSTRAINT chk_pesanan_rating CHECK (skor_rating IS NULL OR skor_rating BETWEEN 1 AND 5),
 CONSTRAINT chk_pesanan_batas_waktu CHECK (batas_waktu >= tanggal_pesan),
 FOREIGN KEY (id_pengguna) REFERENCES pengguna(id_pengguna),
 FOREIGN KEY (id_jasa) REFERENCES jasa(id_jasa)
);

CREATE TABLE log_aktivitas (
 id_log INT AUTO_INCREMENT PRIMARY KEY,
 tabel_terkait VARCHAR(50) NOT NULL,
 id_referensi INT NOT NULL,
 aksi ENUM('INSERT','UPDATE','DELETE') NOT NULL,
 keterangan TEXT NOT NULL,
 waktu_kejadian TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE revoked_token (
 id_revoked INT AUTO_INCREMENT PRIMARY KEY,
 jti VARCHAR(64) NOT NULL UNIQUE,
 id_pengguna INT NOT NULL,
 revoked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 expired_at DATETIME NOT NULL,
 FOREIGN KEY (id_pengguna) REFERENCES pengguna(id_pengguna)
);

INSERT INTO pengguna (nama,email,kata_sandi,peran) VALUES
('Muhammad Ridho','ridho@gmail.com',SHA2('123456',256),'Freelancer'),
('Andi Saputra','andi@gmail.com',SHA2('123456',256),'Freelancer'),
('Budi Pratama','budi@gmail.com',SHA2('123456',256),'Freelancer'),
('Siti Aminah','siti@gmail.com',SHA2('123456',256),'Klien'),
('Doni Setiawan','doni@gmail.com',SHA2('123456',256),'Klien');

INSERT INTO kategori (nama_kategori) VALUES
('Web Development'),('UI/UX Design'),('Graphic Design'),('Mobile Development'),('Digital Marketing');

INSERT INTO jasa (id_pengguna,id_kategori,nama_jasa,deskripsi,harga) VALUES
(1,1,'Pembuatan Website Laravel','Membuat website menggunakan Laravel sesuai kebutuhan klien',750000),
(2,1,'Pembuatan Website Company Profile','Membuat website company profile modern dan responsif',500000),
(3,2,'Desain UI UX Website','Membuat desain UI UX website menggunakan Figma',300000),
(1,3,'Desain Logo Profesional','Membuat logo profesional untuk bisnis dan startup',200000),
(2,4,'Pembuatan Aplikasi Android','Membuat aplikasi Android sesuai kebutuhan bisnis',1500000),
(3,5,'Jasa Digital Marketing','Membantu meningkatkan pemasaran bisnis melalui media digital',600000);
