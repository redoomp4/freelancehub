const pool = require('../config/db');

class JasaModel {
    async searchPaginated(kataKunci, batasHarga, limit, offset) {
        const [results] = await pool.query('CALL mencari_jasa_paginated(?, ?, ?, ?)', [
            kataKunci,
            batasHarga,
            limit,
            offset
        ]);
        return results[0] || [];
    }

    async findByFreelancer(idFreelancer) {
        const [results] = await pool.query('CALL daftar_jasa_freelancer(?)', [idFreelancer]);
        return results[0] || [];
    }

    async findById(idJasa) {
        const [results] = await pool.query('CALL detail_jasa(?)', [idJasa]);
        return results[0] && results[0][0] ? results[0][0] : null;
    }

    async create(idFreelancer, idKategori, namaJasa, deskripsi, harga) {
        const [results] = await pool.query('CALL membuat_jasa(?, ?, ?, ?, ?)', [
            idFreelancer,
            idKategori,
            namaJasa,
            deskripsi,
            harga
        ]);
        return results[0][0];
    }

    async update(idJasa, idFreelancer, idKategori, namaJasa, deskripsi, harga) {
        const [results] = await pool.query('CALL mengubah_jasa(?, ?, ?, ?, ?, ?)', [
            idJasa,
            idFreelancer,
            idKategori,
            namaJasa,
            deskripsi,
            harga
        ]);
        return results[0][0];
    }

    async remove(idJasa, idFreelancer) {
        const [results] = await pool.query('CALL menghapus_jasa(?, ?)', [idJasa, idFreelancer]);
        return results[0][0];
    }
}

module.exports = new JasaModel();
