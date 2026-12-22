const pool = require('../config/db');

class PenggunaModel {
    async findByEmail(email) {
        const [results] = await pool.query('CALL mengambil_pengguna_by_email(?)', [email]);
        return results[0] && results[0][0] ? results[0][0] : null;
    }

    async findById(id) {
        const [results] = await pool.query('CALL mengambil_pengguna_by_id(?)', [id]);
        return results[0] && results[0][0] ? results[0][0] : null;
    }

    async create(nama, email, hashedPassword, peran) {
        const [results] = await pool.query('CALL membuat_akun(?, ?, ?, ?)', [
            nama,
            email,
            hashedPassword,
            peran
        ]);
        return results[0][0];
    }

    async update(id, nama, email, sandiLama, sandiBaru) {
        const [results] = await pool.query('CALL mengubah_pengguna(?, ?, ?, ?, ?)', [
            id,
            nama,
            email,
            sandiLama,
            sandiBaru
        ]);
        return results[0][0];
    }

    async deleteById(id) {
        const [results] = await pool.query('CALL menghapus_pengguna(?)', [id]);
        return results[0][0];
    }
}

module.exports = new PenggunaModel();
