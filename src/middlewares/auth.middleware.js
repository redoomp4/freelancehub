const jwt = require('jsonwebtoken');
const authModel = require('../models/auth.model');
const penggunaModel = require('../models/pengguna.model');

function getJwtSecret() {
    return process.env.JWT_SECRET || 'freelancehub_jwt_secret_key_2026';
}

async function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            status: 'fail',
            message: 'Token otentikasi (Bearer) diperlukan.'
        });
    }

    const token = authHeader.slice(7).trim();
    let decoded;
    try {
        decoded = jwt.verify(token, getJwtSecret());
    } catch {
        return res.status(401).json({
            status: 'fail',
            message: 'Token tidak valid atau sudah kedaluwarsa.'
        });
    }

    try {
        if (decoded.jti) {
            const revoked = await authModel.isTokenRevoked(decoded.jti);
            if (revoked) {
                return res.status(401).json({
                    status: 'fail',
                    message: 'Token sudah logout. Silakan login kembali.'
                });
            }
        }

        let user;
        try {
            user = await penggunaModel.findById(decoded.id_pengguna);
        } catch (err) {
            if (err && err.sqlState === '45000') {
                return res.status(401).json({
                    status: 'fail',
                    message: 'Akun tidak ditemukan atau sudah dihapus.'
                });
            }
            throw err;
        }

        if (!user) {
            return res.status(401).json({
                status: 'fail',
                message: 'Akun tidak ditemukan atau sudah dihapus.'
            });
        }

        req.user = {
            id_pengguna: user.id_pengguna,
            email: user.email,
            peran: user.peran,
            jti: decoded.jti,
            exp: decoded.exp
        };
        req.token = token;
        return next();
    } catch (err) {
        return next(err);
    }
}

function authorizeRole(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.peran)) {
            return res.status(403).json({
                status: 'fail',
                message: `Akses ditolak. Fitur ini khusus peran: ${allowedRoles.join(', ')}.`
            });
        }
        return next();
    };
}

module.exports = {
    getJwtSecret,
    authenticateToken,
    authorizeRole
};
