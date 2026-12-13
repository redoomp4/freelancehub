const pool = require('../config/db');

class RekomendasiModel {
    async create(idKlien, idKategori) {
        const [results] = await pool.query('CALL mendapatkan_rekomendasi(?, ?)', [
            idKlien,
            idKategori
        ]);
        return results[0][0];
    }
}

module.exports = new RekomendasiModel();
