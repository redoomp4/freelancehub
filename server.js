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
            login: 'POST /login',
            pengguna: 'POST /pengguna | DELETE /pengguna/:id_pengguna',
            jasa: 'GET /jasa',
            rekomendasi: 'POST /rekomendasi',
            pesanan: 'GET /pesanan | POST /pesanan | PATCH /pesanan/:id_pesanan'
        }
    });
});

app.use('/login', authRoutes);
app.use('/pengguna', penggunaRoutes);
app.use('/jasa', jasaRoutes);
app.use('/rekomendasi', rekomendasiRoutes);
app.use('/pesanan', pesananRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
});
