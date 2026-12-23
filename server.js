require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');

const authRoutes = require('./src/routes/auth.routes');
const authController = require('./src/controllers/auth.controller');
const { authenticateToken } = require('./src/middlewares/auth.middleware');
const penggunaRoutes = require('./src/routes/pengguna.routes');
const kategoriRoutes = require('./src/routes/kategori.routes');
const jasaRoutes = require('./src/routes/jasa.routes');
const pesananRoutes = require('./src/routes/pesanan.routes');
const rekomendasiRoutes = require('./src/routes/rekomendasi.routes');
const { notFoundHandler, errorHandler } = require('./src/middlewares/error.middleware');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors());
app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false
}));
app.use(express.json());

app.get('/', (req, res) => {
    return res.status(200).json({
        status: 'success',
        message: 'RESTful API FreelanceHub aktif',
        endpoints: {
            auth: 'POST /login | POST /logout',
            pengguna: 'GET /pengguna/me | POST /pengguna | PUT /pengguna/:id_pengguna | DELETE /pengguna/:id_pengguna',
            kategori: 'GET /kategori | POST /kategori | PUT /kategori/:id_kategori | DELETE /kategori/:id_kategori',
            jasa: 'GET /jasa | GET /jasa/saya | GET /jasa/:id_jasa | POST /jasa | PUT /jasa/:id_jasa | DELETE /jasa/:id_jasa',
            rekomendasi: 'GET /rekomendasi | POST /rekomendasi | DELETE /rekomendasi/:id_rekomendasi',
            pesanan: 'GET /pesanan | GET /pesanan/masuk | POST /pesanan | PATCH /pesanan/:id_pesanan | DELETE /pesanan/:id_pesanan'
        }
    });
});

app.use('/login', authRoutes);
app.post('/logout', authenticateToken, (req, res, next) => authController.logout(req, res, next));
app.use('/pengguna', penggunaRoutes);
app.use('/kategori', kategoriRoutes);
app.use('/jasa', jasaRoutes);
app.use('/rekomendasi', rekomendasiRoutes);
app.use('/pesanan', pesananRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server berjalan di http://localhost:${PORT}`);
    });
}

module.exports = app;
