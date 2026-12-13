const express = require('express');
const rekomendasiController = require('../controllers/rekomendasi.controller');
const { authenticateToken, authorizeRole } = require('../middlewares/auth.middleware');

const router = express.Router();

// POST /api/rekomendasi - Use Case: Mendapatkan Rekomendasi Jasa Freelancer
router.post('/', authenticateToken, authorizeRole('Klien'), (req, res, next) => rekomendasiController.create(req, res, next));

module.exports = router;
