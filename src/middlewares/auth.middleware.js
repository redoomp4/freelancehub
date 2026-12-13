const jwt = require('jsonwebtoken');

function getJwtSecret() {
    return process.env.JWT_SECRET || 'freelancehub_jwt_secret_key_2026';
}

function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            status: 'fail',
            message: 'Token otentikasi (Bearer) diperlukan.'
        });
    }

    const token = authHeader.slice(7).trim();
    try {
        const decoded = jwt.verify(token, getJwtSecret());
        req.user = decoded;
        return next();
    } catch {
        return res.status(401).json({
            status: 'fail',
            message: 'Token tidak valid atau sudah kedaluwarsa.'
        });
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
