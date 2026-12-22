const pool = require('../config/db');

class AuthModel {
    async revokeToken(jti, idPengguna, expiredAt) {
        const [results] = await pool.query('CALL logout_token(?, ?, ?)', [
            jti,
            idPengguna,
            expiredAt
        ]);
        return results[0] && results[0][0] ? results[0][0] : null;
    }

    async isTokenRevoked(jti) {
        const [results] = await pool.query('CALL cek_token_revoked(?)', [jti]);
        return Boolean(results[0] && results[0][0] && results[0][0].is_revoked > 0);
    }
}

module.exports = new AuthModel();
