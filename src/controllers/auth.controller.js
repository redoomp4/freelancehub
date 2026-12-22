const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const authModel = require('../models/auth.model');
const penggunaModel = require('../models/pengguna.model');
const { getJwtSecret } = require('../middlewares/auth.middleware');

class AuthController {
    async login(req, res, next) {
        const { email, kata_sandi } = req.body;
        if (!email || !kata_sandi) {
            return res.status(400).json({
                status: 'fail',
                message: 'Email dan kata_sandi wajib diisi.'
            });
        }

        try {
            const user = await penggunaModel.findByEmail(String(email).trim());
            if (!user) {
                return res.status(401).json({
                    status: 'fail',
                    message: 'Email atau kata sandi salah.'
                });
            }

            let passwordValid = false;
            if (user.kata_sandi.startsWith('$2a$') || user.kata_sandi.startsWith('$2b$')) {
                passwordValid = await bcrypt.compare(String(kata_sandi), user.kata_sandi);
            } else {
                const sha256Hash = crypto.createHash('sha256').update(String(kata_sandi)).digest('hex');
                passwordValid = user.kata_sandi === sha256Hash;
            }

            if (!passwordValid) {
                return res.status(401).json({
                    status: 'fail',
                    message: 'Email atau kata sandi salah.'
                });
            }

            const payload = {
                id_pengguna: user.id_pengguna,
                email: user.email,
                peran: user.peran,
                jti: crypto.randomUUID()
            };
            const token = jwt.sign(payload, getJwtSecret(), {
                expiresIn: process.env.JWT_EXPIRES_IN || '24h'
            });

            return res.status(200).json({
                status: 'success',
                message: 'Login berhasil.',
                token,
                user: {
                    id_pengguna: user.id_pengguna,
                    nama: user.nama,
                    email: user.email,
                    peran: user.peran
                }
            });
        } catch (err) {
            return next(err);
        }
    }

    async logout(req, res, next) {
        try {
            const expMs = req.user.exp ? req.user.exp * 1000 : Date.now() + 24 * 60 * 60 * 1000;
            const d = new Date(expMs);
            const pad = (n) => String(n).padStart(2, '0');
            const expiredAt = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

            await authModel.revokeToken(req.user.jti, req.user.id_pengguna, expiredAt);
            return res.status(200).json({
                status: 'success',
                message: 'Logout berhasil. Token telah dicabut di database.'
            });
        } catch (err) {
            return next(err);
        }
    }
}

module.exports = new AuthController();
