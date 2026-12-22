const pool = require('../config/db');

class KategoriModel {
    async list() {
        const [results] = await pool.query('CALL daftar_kategori()');
        return results[0] || [];
    }

    async create(namaKategori) {
        const [results] = await pool.query('CALL membuat_kategori(?)', [namaKategori]);
        return results[0][0];
    }

    async update(idKategori, namaKategori) {
        const [results] = await pool.query('CALL mengubah_kategori(?, ?)', [idKategori, namaKategori]);
        return results[0][0];
    }

    async remove(idKategori) {
        await pool.query('CALL menghapus_kategori(?)', [idKategori]);
        return { id_kategori_dihapus: idKategori, pesan: 'Kategori berhasil dihapus.' };
    }
}

module.exports = new KategoriModel();
