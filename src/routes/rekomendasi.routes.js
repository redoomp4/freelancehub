const express = require('express');
const rekomendasiController = require('../controllers/rekomendasi.controller');
const { authenticateToken, authorizeRole } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/', authenticateToken, authorizeRole('Klien'), (req, res, next) => rekomendasiController.list(req, res, next));
router.post('/', authenticateToken, authorizeRole('Klien'), (req, res, next) => rekomendasiController.create(req, res, next));
router.delete('/:id_rekomendasi', authenticateToken, authorizeRole('Klien'), (req, res, next) => rekomendasiController.remove(req, res, next));

module.exports = router;
