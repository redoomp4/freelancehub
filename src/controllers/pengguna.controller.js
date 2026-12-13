const bcrypt = require('bcryptjs');
const penggunaModel = require('../models/pengguna.model');

class PenggunaController {
    async register(req, res, next) {
        const { nama, email, kata_sandi, peran } = req.body;

        if (!nama || typeof nama !== 'string' || nama.trim() === '') {
            return res.status(400).json({ status: 'fail', message: 'Nama wajib diisi.' });
        }
        if (!email || typeof email !== 'string' || !email.includes('@')) {
            return res.status(400).json({ status: 'fail', message: 'Format email tidak valid.' });
        }
        if (!kata_sandi || String(kata_sandi).length < 6) {
            return res.status(400).json({ status: 'fail', message: 'Kata sandi minimal 6 karakter.' });
        }
        if (!['Klien', 'Freelancer'].includes(peran)) {
            return res.status(400).json({ status: 'fail', message: 'Peran harus Klien atau Freelancer.' });
        }

        try {
            const hashedPassword = await bcrypt.hash(String(kata_sandi), 10);
            const data = await penggunaModel.create(nama.trim(), email.trim(), hashedPassword, peran);

            return res.status(201).json({
                status: 'success',
                message: 'Akun berhasil dibuat.',
                data
            });
        } catch (err) {
            return next(err);
        }
    }

    async remove(req, res, next) {
        const targetId = Number(req.params.id_pengguna);
        if (isNaN(targetId) || targetId <= 0) {
            return res.status(400).json({ status: 'fail', message: 'ID pengguna tidak valid.' });
        }
        if (req.user.id_pengguna !== targetId) {
            return res.status(403).json({ status: 'fail', message: 'Anda hanya dapat menghapus akun Anda sendiri.' });
        }

        try {
            const data = await penggunaModel.deleteById(targetId);
            return res.status(200).json({
                status: 'success',
                data
            });
        } catch (err) {
            return next(err);
        }
    }
}

module.exports = new PenggunaController();
