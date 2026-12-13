const pool = require('../config/db');

class PesananModel {
    async findByClient(idKlien, kataKunci, statusPesanan) {
        const [results] = await pool.query('CALL mencari_pesanan(?, ?, ?)', [
            idKlien,
            kataKunci,
            statusPesanan
        ]);
        return results[0] || [];
    }

    async create(idKlien, idJasa, batasWaktu) {
        const [results] = await pool.query('CALL membuat_pesanan(?, ?, ?)', [
            idKlien,
            idJasa,
            batasWaktu
        ]);
        return results[0][0];
    }

    async confirmComplete(idPesanan, idKlien) {
        const [results] = await pool.query('CALL mengkonfirmasi_pesanan(?, ?)', [
            idPesanan,
            idKlien
        ]);
        return results[0][0];
    }

    async giveRating(idPesanan, idKlien, skorRating) {
        const [results] = await pool.query('CALL memberikan_rating(?, ?, ?)', [
            idPesanan,
            idKlien,
            skorRating
        ]);
        return results[0][0];
    }
}

module.exports = new PesananModel();
