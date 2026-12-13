const express = require('express');
const pesananController = require('../controllers/pesanan.controller');
const { authenticateToken, authorizeRole } = require('../middlewares/auth.middleware');

const router = express.Router();

// GET /api/pesanan - Melihat daftar/status pesanan milik Klien yang login
router.get('/', authenticateToken, authorizeRole('Klien'), (req, res, next) => pesananController.list(req, res, next));

// POST /api/pesanan - Use Case: Membuat Pesanan Jasa Freelancer
router.post('/', authenticateToken, authorizeRole('Klien'), (req, res, next) => pesananController.create(req, res, next));

// PATCH /api/pesanan/:id - Use Case: Mengkonfirmasi Penyelesaian Pesanan & Memberikan Rating Skor
router.patch('/:id', authenticateToken, authorizeRole('Klien'), (req, res, next) => pesananController.update(req, res, next));

module.exports = router;
