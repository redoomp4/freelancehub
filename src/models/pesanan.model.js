const pool = require('../config/db');

function badRequest(message) {
    const err = new Error(message);
    err.statusCode = 400;
    return err;
}

class PesananModel {
    async findByClient(idKlien, kataKunci, statusPesanan) {
        const [results] = await pool.query('CALL mencari_pesanan(?, ?, ?)', [
            idKlien,
            kataKunci,
            statusPesanan
        ]);
        if (!Array.isArray(results) || !Array.isArray(results[0])) {
            throw badRequest('Parameter pencarian pesanan tidak valid.');
        }
        return results[0];
    }

    async findByFreelancer(idFreelancer, kataKunci, statusPesanan) {
        const [results] = await pool.query('CALL mencari_pesanan_freelancer(?, ?, ?)', [
            idFreelancer,
            kataKunci,
            statusPesanan
        ]);
        if (!Array.isArray(results) || !Array.isArray(results[0])) {
            throw badRequest('Parameter pesanan freelancer tidak valid.');
        }
        return results[0];
    }

    async create(idKlien, idJasa, batasWaktu) {
        const [results] = await pool.query('CALL membuat_pesanan(?, ?, ?)', [
            idKlien,
            idJasa,
            batasWaktu
        ]);
        if (!Array.isArray(results) || !Array.isArray(results[0]) || !results[0][0]) {
            throw badRequest('Data pesanan atau batas waktu tidak valid.');
        }
        return results[0][0];
    }

    async confirmComplete(idPesanan, idKlien) {
        const [results] = await pool.query('CALL mengkonfirmasi_pesanan(?, ?)', [
            idPesanan,
            idKlien
        ]);
        if (!Array.isArray(results) || !Array.isArray(results[0]) || !results[0][0]) {
            throw badRequest('Pesanan tidak ditemukan atau tidak berstatus Diproses.');
        }
        return results[0][0];
    }

    async giveRating(idPesanan, idKlien, skorRating) {
        const [results] = await pool.query('CALL memberikan_rating(?, ?, ?)', [
            idPesanan,
            idKlien,
            skorRating
        ]);
        if (!Array.isArray(results) || !Array.isArray(results[0]) || !results[0][0]) {
            throw badRequest('Pesanan belum Selesai, sudah diberi rating, atau skor tidak valid.');
        }
        return results[0][0];
    }

    async cancel(idPesanan, idPelaku) {
        const [results] = await pool.query('CALL membatalkan_pesanan(?, ?)', [
            idPesanan,
            idPelaku
        ]);
        if (!Array.isArray(results) || !Array.isArray(results[0]) || !results[0][0]) {
            throw badRequest('Pesanan tidak dapat dibatalkan atau pengguna tidak terkait.');
        }
        return results[0][0];
    }

    async remove(idPesanan, idKlien) {
        const [results] = await pool.query('CALL menghapus_pesanan(?, ?)', [idPesanan, idKlien]);
        if (!Array.isArray(results) || !Array.isArray(results[0]) || !results[0][0]) {
            throw badRequest('Pesanan tidak ditemukan atau bukan milik klien.');
        }
        return results[0][0];
    }
}

module.exports = new PesananModel();
