const crypto = require('crypto');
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

    async me(req, res, next) {
        try {
            const data = await penggunaModel.findById(req.user.id_pengguna);
            return res.status(200).json({
                status: 'success',
                data
            });
        } catch (err) {
            return next(err);
        }
    }

    async update(req, res, next) {
        const targetId = Number(req.params.id_pengguna);
        if (isNaN(targetId) || targetId <= 0) {
            return res.status(400).json({ status: 'fail', message: 'ID pengguna tidak valid.' });
        }
        if (req.user.id_pengguna !== targetId) {
            return res.status(403).json({ status: 'fail', message: 'Anda hanya dapat mengubah akun Anda sendiri.' });
        }

        const { nama, email, kata_sandi_lama, kata_sandi_baru } = req.body;
        if (!nama || typeof nama !== 'string' || nama.trim() === '') {
            return res.status(400).json({ status: 'fail', message: 'Nama wajib diisi.' });
        }
        if (!email || typeof email !== 'string' || !email.includes('@')) {
            return res.status(400).json({ status: 'fail', message: 'Format email tidak valid.' });
        }

        try {
            let sandiBaruHash = null;
            if (kata_sandi_baru !== undefined && kata_sandi_baru !== null && kata_sandi_baru !== '') {
                const sandiBaruStr = String(kata_sandi_baru);
                if (!kata_sandi_lama) {
                    return res.status(400).json({ status: 'fail', message: 'Kata sandi lama wajib diisi.' });
                }
                if (sandiBaruStr.trim() === '' || sandiBaruStr.length < 6) {
                    return res.status(400).json({ status: 'fail', message: 'Kata sandi baru minimal 6 karakter.' });
                }
                if (sandiBaruStr === String(kata_sandi_lama)) {
                    return res.status(400).json({ status: 'fail', message: 'Kata sandi baru tidak boleh sama dengan kata sandi lama.' });
                }

                const currentUser = await penggunaModel.findByEmail(req.user.email);
                if (!currentUser) {
                    return res.status(400).json({ status: 'fail', message: 'Pengguna tidak ditemukan.' });
                }

                let oldPassValid = false;
                if (currentUser.kata_sandi.startsWith('$2a$') || currentUser.kata_sandi.startsWith('$2b$')) {
                    oldPassValid = await bcrypt.compare(String(kata_sandi_lama), currentUser.kata_sandi);
                } else {
                    const sha256Hash = crypto.createHash('sha256').update(String(kata_sandi_lama)).digest('hex');
                    oldPassValid = currentUser.kata_sandi === sha256Hash;
                }

                if (!oldPassValid) {
                    return res.status(400).json({ status: 'fail', message: 'Kata sandi lama salah.' });
                }

                sandiBaruHash = await bcrypt.hash(sandiBaruStr, 10);
            }

            const data = await penggunaModel.update(
                targetId,
                nama.trim(),
                email.trim(),
                kata_sandi_lama || null,
                sandiBaruHash
            );
            return res.status(200).json({
                status: 'success',
                message: 'Profil berhasil diperbarui.',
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
