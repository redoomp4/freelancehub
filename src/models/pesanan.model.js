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

    async findByFreelancer(idFreelancer, kataKunci, statusPesanan) {
        const [results] = await pool.query('CALL mencari_pesanan_freelancer(?, ?, ?)', [
            idFreelancer,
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

    async cancel(idPesanan, idPelaku) {
        const [results] = await pool.query('CALL membatalkan_pesanan(?, ?)', [
            idPesanan,
            idPelaku
        ]);
        return results[0][0];
    }

    async remove(idPesanan, idKlien) {
        await pool.query('CALL menghapus_pesanan(?, ?)', [idPesanan, idKlien]);
        return { id_pesanan_dihapus: idPesanan, pesan: 'Pesanan berhasil dihapus.' };
    }
}

module.exports = new PesananModel();
