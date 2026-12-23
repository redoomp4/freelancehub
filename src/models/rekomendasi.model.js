const pool = require('../config/db');

function badRequest(message) {
    const err = new Error(message);
    err.statusCode = 400;
    return err;
}

class RekomendasiModel {
    async findByClient(idKlien) {
        const [results] = await pool.query('CALL daftar_rekomendasi(?)', [idKlien]);
        if (!Array.isArray(results) || !Array.isArray(results[0])) {
            throw badRequest('Klien tidak ditemukan.');
        }
        return results[0];
    }

    async previewByCategory(idKategori) {
        const [results] = await pool.query('CALL rekomendasi_jasa_by_kategori(?)', [idKategori]);
        if (!Array.isArray(results) || !Array.isArray(results[0])) {
            throw badRequest('Kategori tidak ditemukan.');
        }
        return results[0];
    }

    async create(idKlien, idKategori) {
        const [results] = await pool.query('CALL mendapatkan_rekomendasi(?, ?)', [
            idKlien,
            idKategori
        ]);
        if (!Array.isArray(results) || !Array.isArray(results[0]) || !results[0][0]) {
            throw badRequest('Klien atau jasa pada kategori tersebut tidak ditemukan.');
        }
        return results[0][0];
    }

    async remove(idRekomendasi, idKlien) {
        const [results] = await pool.query('CALL menghapus_rekomendasi(?, ?)', [idRekomendasi, idKlien]);
        if (!Array.isArray(results) || !Array.isArray(results[0]) || !results[0][0]) {
            throw badRequest('Rekomendasi tidak ditemukan atau bukan milik klien.');
        }
        return { id_rekomendasi_dihapus: idRekomendasi, pesan: 'Rekomendasi berhasil dihapus.' };
    }
}

module.exports = new RekomendasiModel();
