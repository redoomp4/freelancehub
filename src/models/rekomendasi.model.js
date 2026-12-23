const pool = require('../config/db');

class RekomendasiModel {
    async findByClient(idKlien) {
        const [results] = await pool.query('CALL daftar_rekomendasi(?)', [idKlien]);
        return results[0] || [];
    }

    async previewByCategory(idKategori) {
        const [results] = await pool.query('CALL rekomendasi_jasa_by_kategori(?)', [idKategori]);
        return results[0] || [];
    }

    async create(idKlien, idKategori) {
        const [results] = await pool.query('CALL mendapatkan_rekomendasi(?, ?)', [
            idKlien,
            idKategori
        ]);
        return results[0][0];
    }

    async remove(idRekomendasi, idKlien) {
        await pool.query('CALL menghapus_rekomendasi(?, ?)', [idRekomendasi, idKlien]);
        return { id_rekomendasi_dihapus: idRekomendasi, pesan: 'Rekomendasi berhasil dihapus.' };
    }
}

module.exports = new RekomendasiModel();
