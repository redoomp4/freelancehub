const pool = require('../config/db');

function badRequest(message) {
    const err = new Error(message);
    err.statusCode = 400;
    return err;
}

class KategoriModel {
    async list() {
        const [results] = await pool.query('CALL daftar_kategori()');
        return Array.isArray(results) && Array.isArray(results[0]) ? results[0] : [];
    }

    async create(namaKategori) {
        const [results] = await pool.query('CALL membuat_kategori(?)', [namaKategori]);
        if (!Array.isArray(results) || !Array.isArray(results[0]) || !results[0][0]) {
            throw badRequest('Nama kategori kosong atau sudah ada.');
        }
        return results[0][0];
    }

    async update(idKategori, namaKategori) {
        const [results] = await pool.query('CALL mengubah_kategori(?, ?)', [idKategori, namaKategori]);
        if (!Array.isArray(results) || !Array.isArray(results[0]) || !results[0][0]) {
            throw badRequest('Data kategori tidak valid atau sudah ada.');
        }
        return results[0][0];
    }

    async remove(idKategori) {
        const [results] = await pool.query('CALL menghapus_kategori(?)', [idKategori]);
        if (!Array.isArray(results) || !Array.isArray(results[0]) || !results[0][0]) {
            throw badRequest('Kategori tidak ditemukan.');
        }
        return results[0][0];
    }
}

module.exports = new KategoriModel();
