const pool = require('../config/db');

function badRequest(message) {
    const err = new Error(message);
    err.statusCode = 400;
    return err;
}

class AuthModel {
    async revokeToken(jti, idPengguna, expiredAt) {
        const [results] = await pool.query('CALL logout_token(?, ?, ?)', [
            jti,
            idPengguna,
            expiredAt
        ]);
        if (!Array.isArray(results) || !Array.isArray(results[0]) || !results[0][0]) {
            throw badRequest('Data token logout tidak valid.');
        }
        return results[0][0];
    }

    async isTokenRevoked(jti) {
        const [results] = await pool.query('CALL cek_token_revoked(?)', [jti]);
        return Boolean(Array.isArray(results) && Array.isArray(results[0]) && results[0][0] && results[0][0].is_revoked > 0);
    }
}

module.exports = new AuthModel();
