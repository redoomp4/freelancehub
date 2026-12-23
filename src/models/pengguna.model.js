const pool = require('../config/db');

function badRequest(message) {
    const err = new Error(message);
    err.statusCode = 400;
    return err;
}

class PenggunaModel {
    async findByEmail(email) {
        const [results] = await pool.query('CALL mengambil_pengguna_by_email(?)', [email]);
        return Array.isArray(results) && Array.isArray(results[0]) && results[0][0] ? results[0][0] : null;
    }

    async findById(id) {
        const [results] = await pool.query('CALL mengambil_pengguna_by_id(?)', [id]);
        return Array.isArray(results) && Array.isArray(results[0]) && results[0][0] ? results[0][0] : null;
    }

    async create(nama, email, hashedPassword, peran) {
        const [results] = await pool.query('CALL membuat_akun(?, ?, ?, ?)', [
            nama,
            email,
            hashedPassword,
            peran
        ]);
        if (!Array.isArray(results) || !Array.isArray(results[0]) || !results[0][0]) {
            throw badRequest('Data akun tidak valid atau email sudah digunakan.');
        }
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
        if (!Array.isArray(results) || !Array.isArray(results[0]) || !results[0][0]) {
            throw badRequest('Data profil tidak valid atau kata sandi lama salah.');
        }
        return results[0][0];
    }

    async deleteById(id) {
        const [results] = await pool.query('CALL menghapus_pengguna(?)', [id]);
        if (!Array.isArray(results) || !Array.isArray(results[0]) || !results[0][0]) {
            throw badRequest('Pengguna tidak ditemukan.');
        }
        return results[0][0];
    }
}

module.exports = new PenggunaModel();
