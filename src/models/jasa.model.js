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
}

module.exports = new JasaModel();
