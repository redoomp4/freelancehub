const pool = require('../config/db');

function badRequest(message) {
    const err = new Error(message);
    err.statusCode = 400;
    return err;
}

class JasaModel {
    async searchPaginated(kataKunci, batasHarga, limit, offset) {
        const [results] = await pool.query('CALL mencari_jasa_paginated(?, ?, ?, ?)', [
            kataKunci,
            batasHarga,
            limit,
            offset
        ]);
        return Array.isArray(results) && Array.isArray(results[0]) ? results[0] : [];
    }

    async findByFreelancer(idFreelancer) {
        const [results] = await pool.query('CALL daftar_jasa_freelancer(?)', [idFreelancer]);
        if (!Array.isArray(results) || !Array.isArray(results[0])) {
            throw badRequest('Freelancer tidak ditemukan.');
        }
        return results[0];
    }

    async findById(idJasa) {
        const [results] = await pool.query('CALL detail_jasa(?)', [idJasa]);
        if (!Array.isArray(results) || !Array.isArray(results[0]) || !results[0][0]) {
            throw badRequest('Jasa tidak ditemukan.');
        }
        return results[0][0];
    }

    async create(idFreelancer, idKategori, namaJasa, deskripsi, harga) {
        const [results] = await pool.query('CALL membuat_jasa(?, ?, ?, ?, ?)', [
            idFreelancer,
            idKategori,
            namaJasa,
            deskripsi,
            harga
        ]);
        if (!Array.isArray(results) || !Array.isArray(results[0]) || !results[0][0]) {
            throw badRequest('Data jasa tidak valid.');
        }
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
        if (!Array.isArray(results) || !Array.isArray(results[0]) || !results[0][0]) {
            throw badRequest('Data jasa tidak valid atau bukan milik freelancer.');
        }
        return results[0][0];
    }

    async remove(idJasa, idFreelancer) {
        const [results] = await pool.query('CALL menghapus_jasa(?, ?)', [idJasa, idFreelancer]);
        if (!Array.isArray(results) || !Array.isArray(results[0]) || !results[0][0]) {
            throw badRequest('Jasa tidak ditemukan atau bukan milik freelancer.');
        }
        return results[0][0];
    }
}

module.exports = new JasaModel();
