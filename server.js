require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');

const authRoutes = require('./src/routes/auth.routes');
const penggunaRoutes = require('./src/routes/pengguna.routes');
const jasaRoutes = require('./src/routes/jasa.routes');
const pesananRoutes = require('./src/routes/pesanan.routes');
const rekomendasiRoutes = require('./src/routes/rekomendasi.routes');
const { notFoundHandler, errorHandler } = require('./src/middlewares/error.middleware');

const app = express();
const PORT = process.env.PORT || 3000;

// Security & Rate Limiting Middlewares
app.use(helmet());
app.use(cors());
app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false
}));
app.use(express.json());

// Health / Info Root
app.get('/', (req, res) => {
    return res.status(200).json({
        status: 'success',
        message: 'RESTful API FreelanceHub aktif (Selaras Use Case & ERD)',
        endpoints: {
            auth: 'POST /api/auth/login',
            membuat_akun_dan_hapus: 'POST /api/pengguna | DELETE /api/pengguna/:id',
            mencari_jasa: 'GET /api/jasa',
            rekomendasi_ai: 'POST /api/rekomendasi',
            membuat_dan_cek_pesanan: 'GET /api/pesanan | POST /api/pesanan',
            konfirmasi_dan_rating: 'PATCH /api/pesanan/:id'
        }
    });
});

// Resource-based RESTful Routes (Selaras UseCase.drawio.png + Auth/Cascade)
app.use('/api/auth', authRoutes);
app.use('/api/pengguna', penggunaRoutes);
app.use('/api/jasa', jasaRoutes);
app.use('/api/pesanan', pesananRoutes);
app.use('/api/rekomendasi', rekomendasiRoutes);

// 404 & Error Handlers
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
    console.log(`Server Express JS berjalan di http://localhost:${PORT}`);
    console.log(`Terkoneksi ke database: ${process.env.DB_NAME || 'freelancehub'} (user: ${process.env.DB_USER || 'api_freelancer'})`);
});
